import { BaseTelegramClient, TelegramWorker } from '@mtcute/web'

const apiId = Number(import.meta.env.VITE_TELEGRAM_API_ID)
const apiHash = String(import.meta.env.VITE_TELEGRAM_API_HASH || '').trim()

// Run MTProto, crypto and update processing away from the UI thread.
// The IndexedDB key intentionally remains stable across Nexora releases.
const client = new BaseTelegramClient({
  apiId,
  apiHash,
  storage: 'nexora-telegram-account',
  updates: { catchUp: true },
})

new TelegramWorker({ client }).mount()
