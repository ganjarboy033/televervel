import { useState, useCallback } from 'react'
import type { ClientStatus } from '../lib/telegram/client'
import { resolveCode, resolvePassword } from '../lib/telegram/client'

interface Props {
  status: ClientStatus
  error: string | null
  onLogin: (phone: string, code: () => Promise<string>, password: () => Promise<string>) => Promise<void>
  hasCredentials: boolean
}

export function LoginScreen({ status, error, onLogin, hasCredentials }: Props) {
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [step, setStep] = useState<'phone' | 'code' | 'password'>('phone')
  const [loading, setLoading] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!phone.trim()) return
    setLoading(true)
    setLocalError(null)

    const codePromise = () =>
      new Promise<string>((resolve) => {
        setStep('code')
        setLoading(false)
        ;(window as any).__nexoraCodeResolve = resolve
      })

    const passPromise = () =>
      new Promise<string>((resolve) => {
        setStep('password')
        setLoading(false)
        ;(window as any).__nexoraPassResolve = resolve
      })

    try {
      await onLogin(phone.trim(), codePromise, passPromise)
    } catch (err: any) {
      setLocalError(err.message)
      setLoading(false)
    }
  }

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) return
    resolveCode(code.trim())
    const r = (window as any).__nexoraCodeResolve
    if (r) {
      r(code.trim())
      delete (window as any).__nexoraCodeResolve
    }
    setLoading(true)
  }

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!password) return
    resolvePassword(password)
    const r = (window as any).__nexoraPassResolve
    if (r) {
      r(password)
      delete (window as any).__nexoraPassResolve
    }
    setLoading(true)
  }

  return (
    <div className="flex h-full w-full items-center justify-center p-4">
      <div className="nx-panel w-full max-w-md p-8 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="font-display text-3xl font-bold bg-gradient-to-r from-cosmic-400 to-blue-400 bg-clip-text text-transparent">
            NEXORA
          </h1>
          <p className="text-sm text-[var(--nx-text-muted)]">
            Premium Cosmic Telegram Client · MTProto
          </p>
        </div>

        {!hasCredentials && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 text-sm text-amber-200">
            <p className="font-medium mb-1">API Credentials Required</p>
            <p className="opacity-90">
              Create a <code className="text-xs bg-black/30 px-1 rounded">.env</code> file with:
            </p>
            <pre className="mt-2 text-xs bg-black/40 p-2 rounded overflow-x-auto">
{`VITE_TELEGRAM_API_ID=your_api_id
VITE_TELEGRAM_API_HASH=your_api_hash`}
            </pre>
            <p className="mt-2 opacity-80">
              Get them free at{' '}
              <a
                href="https://my.telegram.org"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-cosmic-300"
              >
                my.telegram.org
              </a>
            </p>
          </div>
        )}

        {(error || localError) && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-sm text-red-200">
            {error || localError}
          </div>
        )}

        {step === 'phone' && (
          <form onSubmit={handlePhoneSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-[var(--nx-text-muted)] mb-1.5">
                Phone number (international format)
              </label>
              <input
                type="tel"
                className="nx-input"
                placeholder="+6281234567890"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={!hasCredentials || loading}
                autoFocus
              />
            </div>
            <button type="submit" className="nx-btn w-full" disabled={!hasCredentials || loading || !phone.trim()}>
              {loading ? 'Connecting…' : 'Continue'}
            </button>
          </form>
        )}

        {step === 'code' && (
          <form onSubmit={handleCodeSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-[var(--nx-text-muted)] mb-1.5">
                Verification code
              </label>
              <input
                type="text"
                inputMode="numeric"
                className="nx-input text-center tracking-widest text-lg"
                placeholder="12345"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={loading}
                autoFocus
              />
            </div>
            <button type="submit" className="nx-btn w-full" disabled={loading || !code.trim()}>
              {loading ? 'Verifying…' : 'Verify'}
            </button>
          </form>
        )}

        {step === 'password' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-[var(--nx-text-muted)] mb-1.5">
                Two-Step Verification password
              </label>
              <input
                type="password"
                className="nx-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                autoFocus
              />
            </div>
            <button type="submit" className="nx-btn w-full" disabled={loading || !password}>
              {loading ? 'Unlocking…' : 'Unlock'}
            </button>
          </form>
        )}

        <div className="pt-2 text-center text-xs text-[var(--nx-text-muted)] space-y-1">
          <p>Status: <span className="text-cosmic-300">{status}</span></p>
          <p>Session will be stored securely in IndexedDB</p>
        </div>
      </div>
    </div>
  )
}
