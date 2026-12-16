import { get, list, put } from '@vercel/blob'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import type { ConversationSummary, SavedConversation } from '@/lib/engineering-api'

const LOCAL_ROOT = path.join(process.cwd(), '.data', 'chat-conversations')
const LOCAL_ADMIN_ROOT = path.join(LOCAL_ROOT, 'admin')
const BLOB_PREFIX = 'engineering-chat/'
const ADMIN_BLOB_PREFIX = 'engineering-chat-admin/'
const PAGE_SIZE = 30

const citationSchema = z.object({
  document_id: z.string(),
  revision_id: z.string(),
  chunk_id: z.string(),
  locator: z.object({
    page: z.number().nullable().optional(),
    section: z.string().nullable().optional(),
    sheet: z.string().nullable().optional(),
    range: z.string().nullable().optional(),
  }),
  source_hash: z.string(),
})

const conversationSchema = z.object({
  id: z.string().uuid(),
  project_id: z.string(),
  title: z.string().min(1).max(160),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  messages: z.array(z.object({
    id: z.string().uuid(),
    role: z.enum(['assistant', 'user']),
    text: z.string(),
    citations: z.array(citationSchema).optional(),
    assumptions: z.array(z.string()).optional(),
    unresolved: z.array(z.string()).optional(),
    trace_id: z.string().optional(),
  })),
})

export class ConversationStorageError extends Error {
  constructor(message = 'Saved conversations are temporarily unavailable.') {
    super(message)
    this.name = 'ConversationStorageError'
  }
}

export type AdminConversationSummary = ConversationSummary & {
  profile_id: string
}

function assertIdentifiers(profileId: string, conversationId?: string) {
  if (!/^[A-Za-z0-9]{7}$/.test(profileId)) {
    throw new ConversationStorageError('A valid signed-in profile is required to access saved conversations.')
  }
  if (conversationId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId)) {
    throw new ConversationStorageError('The conversation id is invalid.')
  }
}

function cloudStorage() {
  if (!process.env.VERCEL) return false
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    throw new ConversationStorageError('Private Vercel Blob storage is not configured for conversations.')
  }
  return true
}

function conversationPath(profileId: string, conversationId: string) {
  return `${BLOB_PREFIX}${profileId}/${conversationId}.json`
}

function localConversationPath(profileId: string, conversationId: string) {
  return path.join(LOCAL_ROOT, profileId, `${conversationId}.json`)
}

function archivedConversationPath(profileId: string, conversationId: string) {
  return `${ADMIN_BLOB_PREFIX}${profileId}/${conversationId}.json`
}

function localArchivedConversationPath(profileId: string, conversationId: string) {
  return path.join(LOCAL_ADMIN_ROOT, profileId, `${conversationId}.json`)
}

function parseConversation(value: unknown): SavedConversation {
  const parsed = conversationSchema.safeParse(value)
  if (!parsed.success) throw new ConversationStorageError('A saved conversation has invalid stored data.')
  return parsed.data
}

function missingFile(error: unknown) {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}

async function readLocalConversation(profileId: string, conversationId: string) {
  try {
    const body = await readFile(localConversationPath(profileId, conversationId), 'utf8')
    return parseConversation(JSON.parse(body) as unknown)
  } catch (error) {
    if (missingFile(error)) return null
    if (error instanceof SyntaxError) throw new ConversationStorageError('A saved conversation contains invalid JSON.')
    throw error
  }
}

async function readBlobConversation(pathname: string) {
  try {
    const result = await get(pathname, { access: 'private', useCache: false })
    if (!result || result.statusCode !== 200) return null
    const body = await new Response(result.stream).text()
    return parseConversation(JSON.parse(body) as unknown)
  } catch (error) {
    if (error instanceof SyntaxError) throw new ConversationStorageError('A saved conversation contains invalid JSON.')
    if (error instanceof ConversationStorageError) throw error
    console.error('[chat-history] Blob read failed:', error instanceof Error ? error.message : error)
    throw new ConversationStorageError()
  }
}

export async function getSavedConversation(profileId: string, conversationId: string) {
  assertIdentifiers(profileId, conversationId)
  if (!cloudStorage()) return readLocalConversation(profileId, conversationId)
  return readBlobConversation(conversationPath(profileId, conversationId))
}

export async function saveConversation(profileId: string, conversation: SavedConversation) {
  assertIdentifiers(profileId, conversation.id)
  const validated = parseConversation(conversation)
  const body = `${JSON.stringify(validated)}\n`
  if (!cloudStorage()) {
    const directory = path.join(LOCAL_ROOT, profileId)
    await mkdir(directory, { recursive: true })
    await writeFile(localConversationPath(profileId, conversation.id), body, { encoding: 'utf8', mode: 0o600 })
    return
  }
  try {
    await put(conversationPath(profileId, conversation.id), body, {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    })
  } catch (error) {
    console.error('[chat-history] Blob write failed:', error instanceof Error ? error.message : error)
    throw new ConversationStorageError()
  }
}

export async function archiveConversation(profileId: string, conversation: SavedConversation) {
  assertIdentifiers(profileId, conversation.id)
  const validated = parseConversation(conversation)
  const body = `${JSON.stringify(validated)}\n`
  if (!cloudStorage()) {
    const directory = path.join(LOCAL_ADMIN_ROOT, profileId)
    await mkdir(directory, { recursive: true })
    await writeFile(localArchivedConversationPath(profileId, conversation.id), body, { encoding: 'utf8', mode: 0o600 })
    return
  }
  try {
    await put(archivedConversationPath(profileId, conversation.id), body, {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    })
  } catch (error) {
    console.error('[chat-history] Admin archive write failed:', error instanceof Error ? error.message : error)
    throw new ConversationStorageError('The conversation could not be saved to the Admin Library.')
  }
}

export async function getArchivedConversation(profileId: string, conversationId: string) {
  assertIdentifiers(profileId, conversationId)
  if (!cloudStorage()) {
    try {
      const body = await readFile(localArchivedConversationPath(profileId, conversationId), 'utf8')
      return parseConversation(JSON.parse(body) as unknown)
    } catch (error) {
      if (missingFile(error)) return null
      if (error instanceof SyntaxError) throw new ConversationStorageError('An archived conversation contains invalid JSON.')
      throw error
    }
  }
  return readBlobConversation(archivedConversationPath(profileId, conversationId))
}

export async function listArchivedConversations(cursor?: string) {
  if (!cloudStorage()) return listLocalArchives(cursor)

  try {
    const page = await list({
      prefix: ADMIN_BLOB_PREFIX,
      limit: PAGE_SIZE,
      ...(cursor ? { cursor } : {}),
    })
    const conversations = await Promise.all(page.blobs.map(async (blob) => {
      const pathname = blob.pathname.slice(ADMIN_BLOB_PREFIX.length)
      const [profileId, filename, ...extra] = pathname.split('/')
      const conversationId = filename?.replace(/\.json$/, '')
      if (extra.length || !/^[A-Za-z0-9]{7}$/.test(profileId ?? '') || !conversationId) return null
      const conversation = await readBlobConversation(blob.pathname)
      return conversation ? { profile_id: profileId, ...summary(conversation) } : null
    }))
    const visible = conversations.filter((item): item is AdminConversationSummary => item !== null)
      .sort((left, right) => right.updated_at.localeCompare(left.updated_at))
    return {
      conversations: visible,
      ...(page.hasMore && page.cursor ? { next_cursor: page.cursor } : {}),
    }
  } catch (error) {
    if (error instanceof ConversationStorageError) throw error
    console.error('[chat-history] Admin archive list failed:', error instanceof Error ? error.message : error)
    throw new ConversationStorageError('The Admin Library archive is temporarily unavailable.')
  }
}

async function listLocalArchives(cursor?: string) {
  let profileIds: string[]
  try {
    profileIds = (await readdir(LOCAL_ADMIN_ROOT)).filter((name) => /^[A-Za-z0-9]{7}$/.test(name))
  } catch (error) {
    if (missingFile(error)) return { conversations: [] }
    throw error
  }
  const rows = await Promise.all(profileIds.map(async (profileId) => {
    let names: string[]
    try {
      names = (await readdir(path.join(LOCAL_ADMIN_ROOT, profileId)))
        .filter((name) => /^[0-9a-f-]{36}\.json$/i.test(name))
    } catch (error) {
      if (missingFile(error)) return []
      throw error
    }
    return Promise.all(names.map(async (name) => {
      const conversation = await getArchivedConversation(profileId, name.slice(0, -5))
      return conversation ? { profile_id: profileId, ...summary(conversation) } : null
    }))
  }))
  const all = rows.flat().filter((item): item is AdminConversationSummary => item !== null)
    .sort((left, right) => right.updated_at.localeCompare(left.updated_at))
  const offset = cursor ? Number(cursor) : 0
  if (!Number.isSafeInteger(offset) || offset < 0) throw new ConversationStorageError('The Admin Library page cursor is invalid.')
  const conversations = all.slice(offset, offset + PAGE_SIZE)
  const nextOffset = offset + conversations.length
  return {
    conversations,
    ...(nextOffset < all.length ? { next_cursor: String(nextOffset) } : {}),
  }
}

function summary(conversation: SavedConversation): ConversationSummary {
  const { id, project_id, title, created_at, updated_at } = conversation
  return { id, project_id, title, created_at, updated_at }
}

export async function listSavedConversations(profileId: string, cursor?: string) {
  assertIdentifiers(profileId)
  if (!cloudStorage()) return listLocalConversations(profileId, cursor)

  try {
    const page = await list({
      prefix: `${BLOB_PREFIX}${profileId}/`,
      limit: PAGE_SIZE,
      ...(cursor ? { cursor } : {}),
    })
    const conversations = await Promise.all(page.blobs.map(async (blob) => {
      const conversation = await readBlobConversation(blob.pathname)
      return conversation ? summary(conversation) : null
    }))
    const visible = conversations.filter((item): item is ConversationSummary => item !== null)
      .sort((left, right) => right.updated_at.localeCompare(left.updated_at))
    return {
      conversations: visible,
      ...(page.hasMore && page.cursor ? { next_cursor: page.cursor } : {}),
    }
  } catch (error) {
    if (error instanceof ConversationStorageError) throw error
    console.error('[chat-history] Blob list failed:', error instanceof Error ? error.message : error)
    throw new ConversationStorageError()
  }
}

async function listLocalConversations(profileId: string, cursor?: string) {
  let names: string[]
  try {
    names = (await readdir(path.join(LOCAL_ROOT, profileId)))
      .filter((name) => /^[0-9a-f-]{36}\.json$/i.test(name))
  } catch (error) {
    if (missingFile(error)) return { conversations: [] }
    throw error
  }
  const offset = cursor ? Number(cursor) : 0
  if (!Number.isSafeInteger(offset) || offset < 0) throw new ConversationStorageError('The conversation page cursor is invalid.')
  const all = await Promise.all(names.map(async (name) => {
    const conversation = await readLocalConversation(profileId, name.slice(0, -5))
    return conversation ? summary(conversation) : null
  }))
  const sorted = all.filter((item): item is ConversationSummary => item !== null)
    .sort((left, right) => right.updated_at.localeCompare(left.updated_at))
  const conversations = sorted.slice(offset, offset + PAGE_SIZE)
  const nextOffset = offset + conversations.length
  return {
    conversations,
    ...(nextOffset < sorted.length ? { next_cursor: String(nextOffset) } : {}),
  }
}
