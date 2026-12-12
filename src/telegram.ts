import { TelegramClient as MtcuteTelegramClient, TelegramWorkerPort } from '@mtcute/web'

/**
 * Nexora is a direct browser MTProto client. The protocol engine is hosted in
 * a dedicated worker so cryptography/network processing does not block React.
 * Authorization material stays in mtcute's IndexedDB storage and is never
 * copied to a Nexora API/database. Keep this storage key stable across builds.
 */
const STORAGE_NAME = 'nexora-telegram-account'
let client: any = null
let worker: Worker | null = null
let workerPort: any = null
let restorePromise: Promise<any | null> | null = null

export type TelegramClient = any

export function getTelegramClient(): TelegramClient {
  if (client) return client

  const apiId = Number(import.meta.env.VITE_TELEGRAM_API_ID)
  const apiHash = String(import.meta.env.VITE_TELEGRAM_API_HASH || '').trim()
  if (!Number.isInteger(apiId) || apiId <= 0 || !apiHash || apiHash === 'replace_with_your_api_hash') {
    throw new Error('Konfigurasi API Telegram belum diisi. Tambahkan VITE_TELEGRAM_API_ID dan VITE_TELEGRAM_API_HASH di Vercel → Settings → Environment Variables, lalu redeploy.')
  }

  worker = new Worker(new URL('./telegram.worker.ts', import.meta.url), { type: 'module', name: 'nexora-mtproto' })
  workerPort = new TelegramWorkerPort({ worker })
  client = new MtcuteTelegramClient({ client: workerPort }) as any
  return client
}

export function isAuthorizationError(error: unknown): boolean {
  const value = error instanceof Error ? `${error.name} ${error.message}` : String(error)
  return /AUTH_KEY_UNREGISTERED|AUTH_KEY_EMPTY|AUTH_KEY_INVALID|SESSION_REVOKED|SESSION_EXPIRED|USER_DEACTIVATED|AUTH_KEY_DUPLICATED|SESSION_PASSWORD_NEEDED/i.test(value)
}

/** Restores only an existing IndexedDB authorization; it never generates demo data. */
export async function restoreTelegramSession(): Promise<{ tg: TelegramClient; self: any } | null> {
  if (restorePromise) {
    const result = await restorePromise
    return result ? { tg: getTelegramClient(), self: result } : null
  }
  restorePromise = (async () => {
    const tg = getTelegramClient()
    await tg.connect()
    try {
      const self = await tg.getMe()
      await tg.startUpdatesLoop()
      return self
    } catch (error) {
      if (isAuthorizationError(error)) return null
      throw error
    }
  })()
  try {
    const self = await restorePromise
    return self ? { tg: getTelegramClient(), self } : null
  } finally {
    restorePromise = null
  }
}

export async function startAuthorizedClient(tg: TelegramClient): Promise<any> {
  await tg.startUpdatesLoop()
  return await tg.getMe()
}

export async function destroyTelegramClient() {
  const current = client
  client = null
  try { await current?.destroy() } catch { /* ignore teardown errors */ }
  try { workerPort?.destroy() } catch { /* ignore teardown errors */ }
  workerPort = null
  worker?.terminate()
  worker = null
}

export async function logoutTelegramClient() {
  const current = client
  try { await current?.logOut() }
  finally { await destroyTelegramClient() }
}
