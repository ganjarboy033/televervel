/**
 * Chat list & dialog helpers — real data only from MTProto
 */

import { getClient } from './client'

export async function getDialogs(limit = 50) {
  const tg = getClient()
  if (!tg) throw new Error('Client not ready')

  // mtcute high-level: use getDialogs or iterative
  // Official pattern from docs:
  const dialogs = await tg.getDialogs({ limit })
  return dialogs
}

export async function getHistory(peer: any, limit = 50, offsetId?: number) {
  const tg = getClient()
  if (!tg) throw new Error('Client not ready')

  const messages = await tg.getHistory(peer, {
    limit,
    offsetId,
  })
  return messages
}

export async function sendText(peer: any, text: string, replyTo?: number) {
  const tg = getClient()
  if (!tg) throw new Error('Client not ready')

  return tg.sendText(peer, text, {
    replyTo,
  })
}

export async function editMessage(peer: any, messageId: number, text: string) {
  const tg = getClient()
  if (!tg) throw new Error('Client not ready')

  return tg.editMessage({
    chatId: peer,
    message: messageId,
    text,
  })
}

export async function deleteMessages(peer: any, messageIds: number[], revoke = true) {
  const tg = getClient()
  if (!tg) throw new Error('Client not ready')

  return tg.deleteMessages(peer, messageIds, { revoke })
}

export async function forwardMessages(
  fromPeer: any,
  toPeer: any,
  messageIds: number[]
) {
  const tg = getClient()
  if (!tg) throw new Error('Client not ready')

  return tg.forwardMessages({
    fromChatId: fromPeer,
    toChatId: toPeer,
    messages: messageIds,
  })
}
