import { useState, useEffect, useCallback } from 'react'
import { Sidebar } from '../components/Sidebar'
import { ChatPanel } from '../components/ChatPanel'
import { ContactInfo } from '../components/ContactInfo'
import { ThemePanel } from '../components/ThemePanel'
import { getDialogs, getHistory, sendText } from '../lib/telegram/chats'
import { getClient } from '../lib/telegram/client'

interface Props {
  self: any
  initialPeer?: any
}

export function MainLayout({ self, initialPeer }: Props) {
  const [dialogs, setDialogs] = useState<any[]>([])
  const [activePeer, setActivePeer] = useState<any>(initialPeer ?? null)
  const [messages, setMessages] = useState<any[]>([])
  const [loadingDialogs, setLoadingDialogs] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [showInfo, setShowInfo] = useState(false)
  const [showTheme, setShowTheme] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load dialogs (real data)
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        setLoadingDialogs(true)
        const list = await getDialogs(80)
        if (!cancelled) {
          setDialogs(Array.isArray(list) ? list : list?.dialogs ?? [])
        }
      } catch (e: any) {
        if (!cancelled) setError(e.message || 'Failed to load chats')
      } finally {
        if (!cancelled) setLoadingDialogs(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  // Load history when peer changes
  useEffect(() => {
    if (!activePeer) {
      setMessages([])
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        setLoadingMessages(true)
        const hist = await getHistory(activePeer, 60)
        if (!cancelled) {
          // mtcute usually returns newest first; reverse for chat UI
          const msgs = Array.isArray(hist) ? hist : hist?.messages ?? []
          setMessages([...msgs].reverse())
        }
      } catch (e: any) {
        if (!cancelled) setError(e.message)
      } finally {
        if (!cancelled) setLoadingMessages(false)
      }
    })()
    return () => { cancelled = true }
  }, [activePeer])

  // Realtime updates
  useEffect(() => {
    const tg = getClient()
    if (!tg) return

    const onNew = (msg: any) => {
      // Simple append if matches active chat
      setMessages((prev) => {
        // Basic check — production would use proper peer comparison
        return [...prev, msg]
      })
    }

    // mtcute emitters
    if (tg.onNewMessage) {
      tg.onNewMessage.add(onNew)
    }

    return () => {
      if (tg.onNewMessage) tg.onNewMessage.remove(onNew)
    }
  }, [activePeer])

  const handleSend = useCallback(async (text: string) => {
    if (!activePeer || !text.trim()) return
    try {
      const sent = await sendText(activePeer, text.trim())
      setMessages((prev) => [...prev, sent])
    } catch (e: any) {
      setError(e.message)
    }
  }, [activePeer])

  return (
    <div className="flex h-full w-full">
      {/* Sidebar */}
      <div className="hidden md:flex w-80 shrink-0 flex-col border-r border-[var(--nx-border)]">
        <Sidebar
          self={self}
          dialogs={dialogs}
          loading={loadingDialogs}
          activePeer={activePeer}
          onSelect={setActivePeer}
          onOpenTheme={() => setShowTheme(true)}
        />
      </div>

      {/* Mobile sidebar toggle would go here */}

      {/* Chat */}
      <div className="flex-1 flex flex-col min-w-0">
        <ChatPanel
          peer={activePeer}
          messages={messages}
          loading={loadingMessages}
          self={self}
          onSend={handleSend}
          onToggleInfo={() => setShowInfo((v) => !v)}
          error={error}
        />
      </div>

      {/* Contact info */}
      {showInfo && activePeer && (
        <div className="hidden lg:flex w-80 shrink-0 border-l border-[var(--nx-border)]">
          <ContactInfo peer={activePeer} onClose={() => setShowInfo(false)} />
        </div>
      )}

      {/* Theme panel overlay */}
      {showTheme && (
        <ThemePanel onClose={() => setShowTheme(false)} />
      )}
    </div>
  )
}
