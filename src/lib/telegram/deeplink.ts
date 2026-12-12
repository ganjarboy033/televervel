/**
 * Telegram Deep Link Resolver
 * Supports:
 *  - t.me/username
 *  - t.me/channel/123
 *  - t.me/+invitehash
 *  - telegram.me/username
 *  - PWA Share Target
 */

export interface ParsedDeepLink {
  type: 'username' | 'invite' | 'message' | 'unknown'
  username?: string
  inviteHash?: string
  channelId?: string
  messageId?: string
  raw: string
}

const TME_REGEX = /(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/(?:joinchat\/|\+)?([a-zA-Z0-9_\-+]+)/i
const MSG_REGEX = /(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/([a-zA-Z0-9_]+)\/(\d+)/i

export function parseTelegramLink(url: string): ParsedDeepLink {
  const trimmed = url.trim()

  // Message link: t.me/channel/123
  const msgMatch = trimmed.match(MSG_REGEX)
  if (msgMatch) {
    return {
      type: 'message',
      username: msgMatch[1],
      messageId: msgMatch[2],
      raw: trimmed,
    }
  }

  // Invite or username
  const match = trimmed.match(TME_REGEX)
  if (match) {
    const part = match[1]
    if (part.startsWith('+') || trimmed.includes('joinchat') || trimmed.includes('/+')) {
      return {
        type: 'invite',
        inviteHash: part.replace(/^\+/, ''),
        raw: trimmed,
      }
    }
    return {
      type: 'username',
      username: part,
      raw: trimmed,
    }
  }

  return { type: 'unknown', raw: trimmed }
}

/**
 * Resolve a deep link using the live client.
 * Returns a peer that can be used with getHistory / sendText.
 */
export async function resolveDeepLink(link: string): Promise<any | null> {
  const { getClient } = await import('./client')
  const tg = getClient()
  if (!tg) return null

  const parsed = parseTelegramLink(link)

  try {
    if (parsed.type === 'username' && parsed.username) {
      const peer = await tg.resolvePeer(parsed.username)
      return peer
    }
    if (parsed.type === 'invite' && parsed.inviteHash) {
      // checkChatInvite / importChatInvite depending on state
      const invite = await tg.call({
        _: 'messages.checkChatInvite',
        hash: parsed.inviteHash,
      })
      return invite
    }
    if (parsed.type === 'message' && parsed.username) {
      const peer = await tg.resolvePeer(parsed.username)
      return { peer, messageId: parsed.messageId }
    }
  } catch (e) {
    console.warn('[Nexora] Deep link resolve failed:', e)
  }
  return null
}

/** Handle PWA Share Target /share?url=... */
export function handleShareTarget(): string | null {
  const params = new URLSearchParams(window.location.search)
  const url = params.get('url') || params.get('text')
  if (url && (url.includes('t.me') || url.includes('telegram.me'))) {
    return url
  }
  return null
}
