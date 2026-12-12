import { X } from 'lucide-react'

interface Props {
  peer: any
  onClose: () => void
}

export function ContactInfo({ peer, onClose }: Props) {
  const title = peer.title || [peer.firstName, peer.lastName].filter(Boolean).join(' ') || peer.username || 'Contact'
  const username = peer.username ? `@${peer.username}` : null
  const about = peer.about || peer.bio || null

  return (
    <div className="flex h-full flex-col nx-glass-strong">
      <div className="flex items-center justify-between p-4 border-b border-[var(--nx-border)]">
        <h2 className="font-medium">Info</h2>
        <button onClick={onClose} className="nx-btn-ghost p-1.5">
          <X size={18} />
        </button>
      </div>
      <div className="p-6 space-y-4 text-center">
        <div className="mx-auto h-20 w-20 rounded-full bg-gradient-to-br from-cosmic-500 to-blue-500 flex items-center justify-center text-2xl font-bold">
          {title[0]?.toUpperCase()}
        </div>
        <div>
          <p className="text-lg font-semibold">{title}</p>
          {username && <p className="text-sm text-cosmic-300">{username}</p>}
        </div>
        {about && (
          <p className="text-sm text-[var(--nx-text-muted)] text-left bg-white/5 rounded-xl p-3">
            {about}
          </p>
        )}
        <div className="text-xs text-[var(--nx-text-muted)] pt-4">
          <p>ID: {peer.id ?? '—'}</p>
          <p className="mt-1">Data from Telegram via MTProto</p>
        </div>
      </div>
    </div>
  )
}
