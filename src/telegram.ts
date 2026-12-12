import { TelegramClient } from '@mtcute/web'

// Keep this ID stable between releases: mtcute stores the authorization key
// and peer cache in IndexedDB under this database name.
const STORAGE_NAME = 'nexora-telegram-account'
let client: TelegramClient | null = null

export function getTelegramClient(): TelegramClient {
  if (client) return client

  const apiId = Number(import.meta.env.VITE_TELEGRAM_API_ID)
  const apiHash = import.meta.env.VITE_TELEGRAM_API_HASH
  if (!Number.isFinite(apiId) || apiId <= 0 || !apiHash || apiHash === 'replace_with_your_api_hash') {
    throw new Error('Konfigurasi Telegram belum diisi. Tambahkan VITE_TELEGRAM_API_ID dan VITE_TELEGRAM_API_HASH di Vercel → Settings → Environment Variables, lalu redeploy.')
  }

  client = new TelegramClient({
    apiId,
    apiHash,
    storage: STORAGE_NAME,
    updates: { catchUp: true },
  })
  return client
}

export async function restoreTelegramSession() {
  const tg = getTelegramClient()
  // start() first checks the saved IndexedDB authorization. If it exists,
  // it restores the account and starts the updates loop. Empty params do not
  // create a new login or request credentials.
  const self = await tg.start({})
  return { tg, self }
}

export async function finishManualLogin(tg: TelegramClient) {
  await tg.startUpdatesLoop()
  return tg.getMe()
}

export function resetTelegramClient() {
  client = null
}
