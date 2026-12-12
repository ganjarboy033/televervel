import { Settings, Search, MessageCircle } from 'lucide-react'

interface Props {
  self: any
  dialogs: any[]
  loading: boolean
  activePeer: any
  onSelect: (peer: any) => void
  onOpenTheme: () => void
}

function getTitle(d: any): string {
  if (d.title) return d.title
  if (d.name) return d.name
  if (d.firstName) return [d.firstName, d.lastName].filter(Boolean).join(' ')
  if (d.peer?.title) return d.peer.title
  return 'Unknown'
}

function getLastMessage(d: any): string {
  const msg = d.lastMessage || d.message
  if (!msg) return ''
  if (typeof msg === 'string') return msg
  if (msg.text) return msg.text
  if (msg.message) return msg.message
  return 'Media'
}

export function Sidebar({ self, dialogs, loading, activePeer, onSelect, onOpenTheme }: Props) {
  return (
    <div className="flex h-full flex-col nx-glass-strong">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-[var(--nx-border)]">
        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-cosmic-500 to-blue-500 flex items-center justify-center text-sm font-bold shrink-0">
          {(self?.firstName || self?.displayName || 'N')[0]}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium truncate">{self?.displayName || self?.firstName || 'User'}</p>
          <p className="text-xs text-[var(--nx-text-muted)] truncate">@{self?.username || 'me'}</p>
        </div>
        <button onClick={onOpenTheme} className="nx-btn-ghost p-2" title="Theme">
          <Settings size={18} />
        </button>
      </div>

      {/* Search placeholder */}
      <div className="p-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--nx-text-muted)]" />
          <input
            className="nx-input pl-9 py-2 text-sm"
            placeholder="Search chats…"
            disabled
            title="Search not yet implemented"
          />
        </div>
      </div>

      {/* Dialog list */}
      <div className="flex-1 overflow-y-auto nx-scrollbar">
        {loading && (
          <div className="p-4 text-center text-sm text-[var(--nx-text-muted)]">
            Loading real chats from Telegram…
          </div>
        )}
        {!loading && dialogs.length === 0 && (
          <div className="p-6 text-center text-sm text-[var(--nx-text-muted)] space-y-2">
            <MessageCircle className="mx-auto opacity-40" size={32} />
            <p>No chats yet</p>
            <p className="text-xs">All data comes from your Telegram account</p>
          </div>
        )}
        {dialogs.map((d, i) => {
          const title = getTitle(d)
          const last = getLastMessage(d)
          const isActive = activePeer && (activePeer === d || activePeer?.id === d?.id)
          return (
            <button
              key={d.id ?? i}
              onClick={() => onSelect(d.peer ?? d)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors
                ${isActive ? 'bg-cosmic-600/20 border-l-2 border-cosmic-500' : 'hover:bg-white/5'}`}
            >
              <div className="h-11 w-11 rounded-full bg-space-700 flex items-center justify-center text-sm font-medium shrink-0">
                {title[0]?.toUpperCase() || '?'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium truncate text-sm">{title}</p>
                <p className="text-xs text-[var(--nx-text-muted)] truncate">{last}</p>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
