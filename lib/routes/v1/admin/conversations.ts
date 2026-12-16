import { cookies } from 'next/headers'
import {
  ConversationStorageError,
  getArchivedConversation,
  listArchivedConversations,
} from '@/lib/server/chat-conversations'
import { ADMIN_ACCESS_COOKIE, hasAdminAccessCookie } from '@/lib/server/admin-access'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const traceId = crypto.randomUUID()
  try {
    const admin = hasAdminAccessCookie((await cookies()).get(ADMIN_ACCESS_COOKIE)?.value)
    if (!admin) return errorResponse(401, 'admin_required', 'Admin sign-in is required to access the Chat Library.', traceId)

    const url = new URL(request.url)
    const conversationId = url.searchParams.get('conversation_id')
    const profileId = url.searchParams.get('profile_id')
    if (conversationId || profileId) {
      if (!conversationId || !profileId
        || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId)
        || !/^[A-Za-z0-9]{7}$/.test(profileId)) {
        return errorResponse(400, 'conversation_invalid', 'A valid account and conversation id are required.', traceId)
      }
      const conversation = await getArchivedConversation(profileId, conversationId)
      if (!conversation) return errorResponse(404, 'conversation_not_found', 'That archived conversation was not found.', traceId)
      return Response.json({ profile_id: profileId, conversation }, { headers: { 'Cache-Control': 'private, no-store' } })
    }

    const cursor = url.searchParams.get('cursor') ?? undefined
    if (cursor && cursor.length > 2048) {
      return errorResponse(400, 'cursor_invalid', 'The Admin Library page cursor is invalid.', traceId)
    }
    return Response.json(await listArchivedConversations(cursor), {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    if (error instanceof ConversationStorageError) {
      return errorResponse(503, 'conversation_archive_unavailable', error.message, traceId)
    }
    console.error('[chat-history] Admin Library request failed:', error instanceof Error ? error.message : error)
    return errorResponse(500, 'conversation_archive_failed', 'The Admin Library could not load archived conversations.', traceId)
  }
}

function errorResponse(status: number, code: string, message: string, traceId: string) {
  return Response.json(
    { error: { code, message, trace_id: traceId } },
    { status, headers: { 'Cache-Control': 'private, no-store' } },
  )
}
