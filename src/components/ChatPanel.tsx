import { useState, useRef, useEffect } from 'react'
import { Send, Info, Paperclip, Mic } from 'lucide-react'

interface Props {
  peer: any
  messages: any[]
  loading: boolean
  self: any
  onSend: (text: string) => Promise<void>
  onToggleInfo: () => void
  error: string | null
}

function getMessageText(m: any): string {
  if (typeof m === 'string') return m
  if (m.text) return m.text
  if (m.message) return m.message
  if (m.media) return '[Media]'
  return ''
}

function isOutgoing(m: any, self: any): boolean {
  if (m.out !== undefined) return m.out
  if (m.isOutgoing !== undefined) return m.isOutgoing
  if (self && m.senderId && self.id) return String(m.senderId) === String(self.id)
  return false
}

export function ChatPanel({ peer, messages, loading, self, onSend, onToggleInfo, error }: Props) {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || sending) return
    setSending(true)
    try {
      await onSend(text)
      setText('')
    } finally {
      setSending(false)
    }
  }

  if (!peer) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-[var(--nx-text-muted)]">
        <div className="nx-panel p-8 text-center space-y-3 max-w-sm">
          <p className="text-lg font-medium text-white">Select a chat</p>
          <p className="text-sm">
            All conversations are loaded live from your Telegram account via MTProto.
          </p>
          <p className="text-xs opacity-70">
            No simulated messages. Ever.
          </p>
        </div>
      </div>
    )
  }

  const title = peer.title || peer.firstName || peer.username || 'Chat'

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--nx-border)] nx-glass-strong shrink-0">
        <div className="h-9 w-9 rounded-full bg-space-700 flex items-center justify-center text-sm font-medium">
          {title[0]?.toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium truncate">{title}</p>
          <p className="text-xs text-[var(--nx-text-muted)]">
            {loading ? 'Loading…' : `${messages.length} messages`}
          </p>
        </div>
        <button onClick={onToggleInfo} className="nx-btn-ghost p-2" title="Info">
          <Info size={18} />
        </button>
      </div>

      {/* Messages */}
      <div ref={listRef} className="flex-1 overflow-y-auto nx-scrollbar p-4 space-y-2">
        {loading && messages.length === 0 && (
          <p className="text-center text-sm text-[var(--nx-text-muted)] py-8">
            Fetching real message history…
          </p>
        )}
        {messages.map((m, i) => {
          const out = isOutgoing(m, self)
          const content = getMessageText(m)
          return (
            <div
              key={m.id ?? i}
              className={`flex ${out ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm
                  ${out
                    ? 'bg-gradient-to-br from-cosmic-600 to-blue-600 text-white rounded-br-md'
                    : 'nx-glass text-[var(--nx-text)] rounded-bl-md'
                  }`}
              >
                {content || <span className="opacity-60 italic">[unsupported]</span>}
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="px-4 py-2 text-xs text-red-300 bg-red-500/10 border-t border-red-500/20">
          {error}
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 p-3 border-t border-[var(--nx-border)] nx-glass-strong shrink-0">
        <button type="button" className="nx-btn-ghost p-2 opacity-50" title="Media upload — coming soon" disabled>
          <Paperclip size={18} />
        </button>
        <input
          className="nx-input flex-1 py-2.5"
          placeholder="Message…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={sending}
        />
        <button type="button" className="nx-btn-ghost p-2 opacity-50" title="Voice message — coming soon" disabled>
          <Mic size={18} />
        </button>
        <button type="submit" className="nx-btn p-2.5" disabled={!text.trim() || sending}>
          <Send size={18} />
        </button>
      </form>
    </div>
  )
}
