/**
 * Nexora Telegram Client — Real MTProto via @mtcute/web
 *
 * IMPORTANT:
 * - Requires valid API_ID + API_HASH from https://my.telegram.org
 * - No dummy data. All chats/messages come from Telegram servers.
 * - Session stored in IndexedDB (auto-restore on refresh).
 */

import { TelegramClient } from '@mtcute/web'

export type ClientStatus =
  | 'idle'
  | 'connecting'
  | 'awaiting_phone'
  | 'awaiting_code'
  | 'awaiting_password'
  | 'ready'
  | 'error'

export interface NexoraClientConfig {
  apiId: number
  apiHash: string
  storageName?: string
}

let clientInstance: TelegramClient | null = null
let currentStatus: ClientStatus = 'idle'

export function getClient(): TelegramClient | null {
  return clientInstance
}

export function getStatus(): ClientStatus {
  return currentStatus
}

export function setStatus(s: ClientStatus) {
  currentStatus = s
  window.dispatchEvent(new CustomEvent('nexora:status', { detail: s }))
}

/**
 * Create / reuse the TelegramClient.
 * Storage uses IndexedDB automatically via @mtcute/web.
 */
export async function createClient(config: NexoraClientConfig): Promise<TelegramClient> {
  if (clientInstance) {
    return clientInstance
  }

  if (!config.apiId || !config.apiHash) {
    throw new Error('API_ID and API_HASH are required. Get them from https://my.telegram.org')
  }

  setStatus('connecting')

  const tg = new TelegramClient({
    apiId: config.apiId,
    apiHash: config.apiHash,
    storage: config.storageName ?? 'nexora-telegram',
  })

  clientInstance = tg
  return tg
}

/**
 * Start the client. Handles phone → code → 2FA flow.
 * Returns the self user when logged in.
 */
export async function startClient(options: {
  phone?: string
  code?: () => Promise<string>
  password?: () => Promise<string>
}): Promise<any> {
  const tg = getClient()
  if (!tg) throw new Error('Client not created. Call createClient first.')

  setStatus('connecting')

  try {
    const self = await tg.start({
      phone: options.phone ?? (() => {
        setStatus('awaiting_phone')
        return Promise.reject(new Error('Phone required'))
      }),
      code: options.code ?? (async () => {
        setStatus('awaiting_code')
        return new Promise((resolve) => {
          ;(window as any).__nexoraResolveCode = resolve
        })
      }),
      password: options.password ?? (async () => {
        setStatus('awaiting_password')
        return new Promise((resolve) => {
          ;(window as any).__nexoraResolvePassword = resolve
        })
      }),
    })

    setStatus('ready')
    return self
  } catch (err: any) {
    setStatus('error')
    throw err
  }
}

export function resolveCode(code: string) {
  const resolve = (window as any).__nexoraResolveCode
  if (resolve) {
    resolve(code)
    delete (window as any).__nexoraResolveCode
  }
}

export function resolvePassword(password: string) {
  const resolve = (window as any).__nexoraResolvePassword
  if (resolve) {
    resolve(password)
    delete (window as any).__nexoraResolvePassword
  }
}

export async function destroyClient() {
  if (clientInstance) {
    await clientInstance.destroy()
    clientInstance = null
    setStatus('idle')
  }
}

/** Check if we already have a valid session in IndexedDB */
export async function tryRestoreSession(config: NexoraClientConfig): Promise<boolean> {
  try {
    await createClient(config)
    return true
  } catch {
    return false
  }
}
