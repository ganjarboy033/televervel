import { TelegramClient } from '@mtcute/web'

let client: TelegramClient | null = null
export function getTelegramClient() {
  if (client) return client
  const apiId = Number(import.meta.env.VITE_TELEGRAM_API_ID)
  const apiHash = import.meta.env.VITE_TELEGRAM_API_HASH
  if (!apiId || !apiHash || apiHash.startsWith('replace_')) {
    throw new Error('Isi VITE_TELEGRAM_API_ID dan VITE_TELEGRAM_API_HASH di file .env terlebih dahulu.')
  }
  client = new TelegramClient({ apiId, apiHash, storage: 'nexora-telegram-account' })
  return client
}
export function resetTelegramClient() { client = null }