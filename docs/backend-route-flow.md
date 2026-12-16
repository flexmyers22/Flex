# Engineering chat backend flow

This note documents how Engineering chat retrieves evidence, validates citations, and moves conversation data between the chat page, the `/v1` API, private account history, and the admin-only Chat Library. It describes the current implementation; it does not add file movement or external automation.

## Route map

The catch-all route in `app/v1/[[...slug]]/route.ts` resolves `/v1` paths and dispatches each HTTP method to its handler in `lib/routes/v1/`.

| Endpoint | Method | Authentication | Purpose |
| --- | --- | --- | --- |
| `/v1/chat` | `POST` | Signed profile cookie | Retrieve engineering evidence, generate an answer, and persist the full conversation. |
| `/v1/conversations` | `GET` | Signed profile cookie | List the signed-in profile's conversations, or load one with `conversation_id`. |
| `/v1/admin/conversations` | `GET` | Signed admin cookie | List the Chat Library archive, or load one with both `profile_id` and `conversation_id`. |

The browser client in `lib/engineering-api.ts` sends same-origin requests with cookies included. A configured `NEXT_PUBLIC_API_BASE_URL` changes the API origin; an empty value uses this Next.js app's `/v1` routes.

## Chat request and retrieval

`POST /v1/chat` accepts this JSON shape:

```json
{
  "project_id": "flexvision-pilot",
  "conversation_id": "optional UUID",
  "text": "Question for Engineering chat",
  "source_revision_ids": ["optional revision ID"],
  "model": "optional enabled model ID"
}
```

The client also sends an `Idempotency-Key` header. The route validates the signed `fv_profile_access` cookie, normalizes the request, and calls `answerEngineeringChat` in `lib/server/engineering-chat.ts`.

The service then:

1. Validates the project and message, checks message length and conversation UUID, and rejects a conversation belonging to a different project.
2. Loads the existing conversation and includes up to the latest 12 messages as model context.
3. Calls `searchLibrary(text, source_revision_ids)` in `lib/server/evidence-library.ts`. When revision IDs are supplied, retrieval is restricted to those revisions; otherwise it searches the indexed library. The current lexical search returns up to six matching chunks.
4. Sends the question, selected evidence text, and engineering instructions to the configured model path. The model returns an answer plus `assumptions`, `unresolved`, and the `cited_chunk_ids` it used.
5. Resolves cited chunk IDs against only the chunks supplied to the model. The server builds citation metadata from those matched chunks; model-supplied IDs that were not in the supplied evidence do not become citations.
6. Appends the user and assistant messages to the conversation and attempts to save both the private account copy and the admin archive before returning the response.

`POST /v1/chat` returns:

```json
{
  "answer": "Engineering response",
  "citations": [],
  "assumptions": [],
  "unresolved": [],
  "trace_id": "request trace UUID",
  "conversation_id": "conversation UUID"
}
```

Errors use `{ "error": { "code", "message", "trace_id", "retryable" } }`. Authentication, invalid inputs, unavailable models, and storage failures are returned as explicit non-success responses.

## Evidence metadata and citation structure

The library index in `lib/server/evidence-library.ts` derives document and revision identities from the normalized source path and source hash. Search chunks retain those identifiers and add a chunk ID and section:

```text
LibraryDocument
  document_id
  revision_id
  title
  path
  source_hash
  searchable

LibraryChunk = LibraryDocument
  chunk_id
  section
  text
```

The chat response and saved messages use this citation shape:

```json
{
  "document_id": "document ID",
  "revision_id": "revision ID",
  "chunk_id": "revision ID plus chunk ordinal",
  "locator": {
    "page": null,
    "section": "source path · section heading",
    "sheet": null,
    "range": null
  },
  "source_hash": "SHA-256 of the indexed source"
}
```

`source_revision_ids` therefore selects indexed revisions; it is not a filesystem path or a request to move a file. Citation locators currently identify the source path and section. Page, sheet, and range are nullable metadata fields, not extracted physical coordinates.

The index reads supported text and office files from `ENGINEERING_LIBRARY_DIR` (default `Engineering Docs - Copy`) and `Sites/`. It also reads text entries from site ZIP packages. The current indexer supports Markdown, text, CSV, JSON, DOCX, and XLSX files, plus HTML entries inside site ZIPs. It skips credential/secret paths and `.env` files. The index is cached in process memory for 60 seconds and rebuilt after the cache expires.

## Conversation record

Each stored conversation is validated before reading or writing:

```text
SavedConversation
  id                 UUID
  project_id         string
  title              1–160 characters
  created_at         ISO datetime
  updated_at         ISO datetime
  messages[]:
    id               UUID
    role             "user" | "assistant"
    text             string
    citations[]      optional citation records
    assumptions[]    optional strings
    unresolved[]     optional strings
    trace_id         optional string
```

The title is initialized from the first user message, truncated to 160 characters. Each completed turn updates `updated_at`. User history summaries expose only `id`, `project_id`, `title`, `created_at`, and `updated_at`; the full transcript is returned only when a specific conversation is requested.

## Storage and account isolation

`lib/server/chat-conversations.ts` uses separate private objects for the user's history and the admin archive:

| Environment | Account history | Admin archive |
| --- | --- | --- |
| Local development | `.data/chat-conversations/<profileId>/<conversationId>.json` | `.data/chat-conversations/admin/<profileId>/<conversationId>.json` |
| Vercel | Private Blob object `engineering-chat/<profileId>/<conversationId>.json` | Private Blob object `engineering-chat-admin/<profileId>/<conversationId>.json` |

The profile ID comes from the signed-in profile cookie, not from the chat request body. User list/read operations always use that authenticated profile ID, so a client cannot choose another profile's history by changing a query parameter. The admin archive requires the separate signed admin cookie. Both APIs set `Cache-Control: private, no-store`.

Lists are ordered by `updated_at` newest first and paged in batches of 30. The page cursor is a Blob cursor on Vercel and an offset in local development.

The chat service writes the account copy and archive in parallel. These are separate writes, not a transaction: if one succeeds and the other fails, the request returns a storage error but the successful copy may already exist. The in-memory idempotency cache is process-local and is not a cross-instance persistence guarantee.

## Authentication and configuration

- `fv_profile_access` is an HTTP-only, signed profile cookie. Profile sessions last 12 hours and are validated server-side with `PROFILE_SESSION_SECRET`.
- `fv_admin_access` is a separate HTTP-only, signed admin cookie. Admin sessions last 12 hours and use `ADMIN_SESSION_SECRET`.
- Production must configure both signing secrets with random values of at least 32 characters. Rotating either secret invalidates cookies signed with the previous value.
- Vercel conversation storage requires private Blob configuration (`BLOB_READ_WRITE_TOKEN` or `BLOB_STORE_ID`). Local development uses `.data` files instead.
- Model credentials stay server-side. The model path is selected by the server configuration; no model key is sent by the browser.

See `.env.example` for the variable names. Do not put secret values in this document or in `NEXT_PUBLIC_*` variables.

## Conversation history flows

1. On page load, `app/ai-chat/page.tsx` calls `GET /v1/conversations` and displays the returned summary records.
2. Selecting a summary calls `GET /v1/conversations?conversation_id=<UUID>`; the API returns that profile's validated transcript.
3. Sending a turn calls `POST /v1/chat`. The service loads prior messages, retrieves evidence, generates the answer, and persists both copies.
4. The Admin Portal Chat Library calls `GET /v1/admin/conversations`. It can open an archived transcript by supplying both `profile_id` and `conversation_id`.

Neither conversation endpoint exposes a delete or file-move operation. The engineering evidence library remains read-only in this chat flow; user requests to move or organize files are answered as plans, not executed.

## Implementation references

| File | Responsibility |
| --- | --- |
| `app/v1/[[...slug]]/route.ts` | `/v1` path and HTTP-method dispatch |
| `lib/routes/v1/chat.ts` | Profile-authenticated chat request and error response |
| `lib/routes/v1/conversations.ts` | Profile-scoped history list and transcript read |
| `lib/routes/v1/admin/conversations.ts` | Admin-only archive list and transcript read |
| `lib/server/engineering-chat.ts` | Evidence/model orchestration and transcript writes |
| `lib/server/evidence-library.ts` | Source indexing, revision filtering, chunk search, and citation metadata |
| `lib/server/chat-conversations.ts` | Schema validation, local/Blob persistence, pagination, and archive |
| `lib/server/session-gate.ts` | Signed profile-cookie validation |
| `lib/server/admin-access.ts` | Signed admin-cookie validation |
| `lib/engineering-api.ts` | Browser request helpers and public TypeScript contracts |
