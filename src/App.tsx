import { useEffect, useState } from 'react'
import { initTheme } from './themes/engine'
import { Particles } from './components/Particles'
import { LoginScreen } from './pages/LoginScreen'
import { MainLayout } from './pages/MainLayout'
import { getStatus, createClient, startClient, setStatus } from './lib/telegram/client'
import type { ClientStatus } from './lib/telegram/client'
import { handleShareTarget, resolveDeepLink } from './lib/telegram/deeplink'

// User must provide their own API credentials from my.telegram.org
// Never hardcode real secrets in source.
const API_ID = Number(import.meta.env.VITE_TELEGRAM_API_ID || 0)
const API_HASH = import.meta.env.VITE_TELEGRAM_API_HASH || ''

export default function App() {
  const [status, setLocalStatus] = useState<ClientStatus>('idle')
  const [self, setSelf] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [deepLinkPeer, setDeepLinkPeer] = useState<any>(null)

  useEffect(() => {
    initTheme()

    const onStatus = (e: Event) => {
      setLocalStatus((e as CustomEvent).detail)
    }
    window.addEventListener('nexora:status', onStatus)

    // PWA Share Target
    const shared = handleShareTarget()
    if (shared) {
      // Will resolve after login
      ;(window as any).__nexoraPendingLink = shared
    }

    return () => window.removeEventListener('nexora:status', onStatus)
  }, [])

  // Attempt session restore on mount if credentials exist
  useEffect(() => {
    if (!API_ID || !API_HASH) {
      setError('VITE_TELEGRAM_API_ID and VITE_TELEGRAM_API_HASH must be set in .env')
      setStatus('error')
      return
    }

    ;(async () => {
      try {
        await createClient({ apiId: API_ID, apiHash: API_HASH })
        // Try silent start if session exists
        // mtcute will use stored session if available
        setStatus('awaiting_phone') // UI will show login; if session valid, user can skip
      } catch (e: any) {
        setError(e.message)
        setStatus('error')
      }
    })()
  }, [])

  const handleLogin = async (phone: string, codeCb: () => Promise<string>, passCb: () => Promise<string>) => {
    setError(null)
    try {
      await createClient({ apiId: API_ID, apiHash: API_HASH })
      const user = await startClient({
        phone,
        code: codeCb,
        password: passCb,
      })
      setSelf(user)

      // Resolve pending deep link
      const pending = (window as any).__nexoraPendingLink
      if (pending) {
        const peer = await resolveDeepLink(pending)
        if (peer) setDeepLinkPeer(peer)
        delete (window as any).__nexoraPendingLink
      }
    } catch (e: any) {
      setError(e.message || 'Login failed')
      setStatus('error')
    }
  }

  const isReady = status === 'ready' && self

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: 'var(--nx-bg)' }}>
      <Particles />
      <div className="relative z-10 h-full w-full">
        {!isReady ? (
          <LoginScreen
            status={status}
            error={error}
            onLogin={handleLogin}
            hasCredentials={Boolean(API_ID && API_HASH)}
          />
        ) : (
          <MainLayout self={self} initialPeer={deepLinkPeer} />
        )}
      </div>
    </div>
  )
}
