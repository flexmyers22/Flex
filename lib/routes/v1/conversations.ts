import { cookies } from 'next/headers'
import { ConversationStorageError, getSavedConversation, listSavedConversations } from '@/lib/server/chat-conversations'
import { PROFILE_ACCESS_COOKIE, profileIdFromAccessCookie, SessionConfigurationError } from '@/lib/server/session-gate'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const traceId = crypto.randomUUID()
  try {
    const profileId = profileIdFromAccessCookie((await cookies()).get(PROFILE_ACCESS_COOKIE)?.value)
    if (!profileId) return errorResponse(401, 'profile_required', 'Sign in to access saved conversations.', traceId)

    const url = new URL(request.url)
    const conversationId = url.searchParams.get('conversation_id')
    if (conversationId) {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId)) {
        return errorResponse(400, 'conversation_invalid', 'The conversation id is invalid.', traceId)
      }
      const conversation = await getSavedConversation(profileId, conversationId)
      if (!conversation) return errorResponse(404, 'conversation_not_found', 'That saved conversation was not found.', traceId)
      return Response.json({ conversation }, { headers: { 'Cache-Control': 'private, no-store' } })
    }

    const cursor = url.searchParams.get('cursor') ?? undefined
    if (cursor && cursor.length > 2048) {
      return errorResponse(400, 'cursor_invalid', 'The conversation page cursor is invalid.', traceId)
    }
    return Response.json(await listSavedConversations(profileId, cursor), {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    if (error instanceof SessionConfigurationError) {
      return errorResponse(503, 'session_not_configured', error.message, traceId)
    }
    if (error instanceof ConversationStorageError) {
      return errorResponse(503, 'conversation_storage_unavailable', error.message, traceId)
    }
    console.error('[chat-history] request failed:', error instanceof Error ? error.message : error)
    return errorResponse(500, 'conversation_history_failed', 'Saved conversations could not be loaded.', traceId)
  }
}

function errorResponse(status: number, code: string, message: string, traceId: string) {
  return Response.json(
    { error: { code, message, trace_id: traceId } },
    { status, headers: { 'Cache-Control': 'private, no-store' } },
  )
}
