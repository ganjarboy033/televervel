import { useEffect, useMemo, useRef, useState } from 'react'
import type { TelegramClient } from '@mtcute/web'
import { getTelegramClient, restoreTelegramSession, finishManualLogin, resetTelegramClient } from './telegram'
import {
  MessageCircle, Search, Plus, Send, Paperclip, Smile, MoreHorizontal,
  Settings2, Moon, Sun, LogOut, ShieldCheck, Sparkles, Users, Archive,
  Menu, X, LoaderCircle, ArrowLeft, CheckCheck, Image as ImageIcon,
  Link2, ExternalLink, RefreshCw
} from 'lucide-react'

type MessageItem = { id: string; text: string; mine: boolean; time: string }
type Chat = {
  id: string; peerId: string | number; title: string; subtitle: string;
  time: string; unread?: number; avatar: string; color: string;
  online?: boolean; messages: MessageItem[]; username?: string
}
type AuthStatus = 'idle' | 'code' | 'password' | 'ready'

const COLORS = ['violet', 'blue', 'pink', 'cyan', 'gold']
const pickColor = (seed: string) => COLORS[Math.abs([...seed].reduce((n, c) => n + c.charCodeAt(0), 0)) % COLORS.length]
const initials = (value: string) => value.trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || '?'
const formatTime = (dateLike: unknown) => {
  const date = dateLike instanceof Date ? dateLike : new Date(String(dateLike || Date.now()))
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}
const previewOf = (message: any) => {
  if (!message) return 'Belum ada pesan'
  if (message.text) return String(message.text).replace(/\s+/g, ' ').slice(0, 85)
  if (message.media) return 'Lampiran media'
  if (message.action) return 'Aktivitas layanan Telegram'
  return 'Pesan Telegram'
}
const messageText = (message: any) => message?.text || (message?.media ? 'Lampiran media' : message?.action ? 'Aktivitas layanan Telegram' : 'Pesan')
const errorText = (e: unknown) => e instanceof Error ? e.message : String(e)

function toChat(dialog: any): Chat {
  const peer = dialog.peer
  const title = peer?.displayName || peer?.title || (peer?.username ? `@${peer.username}` : `Telegram ${peer?.id ?? ''}`)
  const last = dialog.lastMessage
  const username = peer?.username || undefined
  return {
    id: String(peer?.id ?? username ?? Math.random()),
    peerId: peer?.id ?? username,
    username,
    title,
    subtitle: previewOf(last),
    time: last?.date ? formatTime(last.date) : '',
    unread: dialog.unreadCount || 0,
    avatar: initials(title),
    color: pickColor(String(peer?.id ?? title)),
    messages: [],
  }
}

function toMessage(message: any): MessageItem {
  return {
    id: String(message.id),
    text: messageText(message),
    mine: Boolean(message.isOutgoing),
    time: formatTime(message.date),
  }
}

function findTelegramUrl(value: string) {
  const match = value.match(/(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/[\w+\-/=?%&#.]+/i)
  return match?.[0]?.replace(/[),.!?]+$/, '') || ''
}

export default function App() {
  const [dark, setDark] = useState(true)
  const [selected, setSelected] = useState('')
  const [query, setQuery] = useState('')
  const [text, setText] = useState('')
  const [mobileChat, setMobileChat] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [client, setClient] = useState<TelegramClient | null>(null)
  const [status, setStatus] = useState<AuthStatus>('idle')
  const [booting, setBooting] = useState(true)
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [phoneHash, setPhoneHash] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [profile, setProfile] = useState('Telegram User')
  const [chats, setChats] = useState<Chat[]>([])
  const [linkInput, setLinkInput] = useState('')
  const [pendingLink, setPendingLink] = useState('')
  const [loadingChats, setLoadingChats] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const messageAreaRef = useRef<HTMLDivElement>(null)
  const chatsRef = useRef<Chat[]>([])
  const selectedRef = useRef('')

  useEffect(() => { chatsRef.current = chats; selectedRef.current = selected }, [chats, selected])

  const current = chats.find(c => c.id === selected) || null
  const filtered = useMemo(() => chats.filter(c => c.title.toLowerCase().includes(query.toLowerCase())), [chats, query])

  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light' }, [dark])

  // PWA share-target: WhatsApp → Share → Nexora passes url/text as query args.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const shared = findTelegramUrl(params.get('url') || '') || findTelegramUrl(params.get('text') || '') || findTelegramUrl(params.get('title') || '')
    if (shared) {
      localStorage.setItem('nexora.pendingTelegramLink', shared)
      setPendingLink(shared)
      setNotice(`Link Telegram diterima: ${shared}`)
    }
    if (params.has('url') || params.has('text') || params.has('title') || window.location.pathname === '/share') {
      window.history.replaceState({}, document.title, '/')
    }
  }, [])

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const { tg, self } = await restoreTelegramSession()
        if (!alive) return
        setClient(tg)
        setProfile(self.displayName || 'Telegram User')
        setStatus('ready')
        await loadDialogs(tg, alive)
        attachRealtime(tg)
      } catch (e) {
        if (!alive) return
        const message = errorText(e)
        // Empty IndexedDB authorization is normal on the first visit.
        if (/api.?id|api.?hash|environment|konfigurasi/i.test(message)) setNotice(message)
      } finally {
        if (alive) setBooting(false)
      }
    })()
    return () => { alive = false }
    // The client is intentionally restored once per app mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (status === 'ready' && pendingLink && client) {
      const link = pendingLink
      setPendingLink('')
      localStorage.removeItem('nexora.pendingTelegramLink')
      void openTelegramLink(link, client)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, pendingLink, client])

  useEffect(() => {
    const onStorage = () => {
      const saved = localStorage.getItem('nexora.pendingTelegramLink')
      if (saved) setPendingLink(saved)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  async function loadDialogs(tg: TelegramClient, alive = true) {
    setLoadingChats(true)
    try {
      const rows: Chat[] = []
      for await (const dialog of tg.iterDialogs({ limit: 100 })) {
        rows.push(toChat(dialog))
      }
      if (!alive) return
      setChats(rows)
      setSelected(previous => rows.some(c => c.id === previous) ? previous : (rows[0]?.id || ''))
      if (!rows.length) setNotice('Akun terhubung, tetapi daftar percakapan Telegram kosong atau belum dapat dimuat.')
      else setNotice('')
    } catch (e) {
      if (alive) setNotice(`Gagal memuat daftar chat Telegram: ${errorText(e)}`)
    } finally {
      if (alive) setLoadingChats(false)
    }
  }

  async function loadHistory(tg: TelegramClient, chat: Chat) {
    setLoadingMessages(true)
    try {
      const rows = await tg.getHistory(chat.peerId as any, { limit: 60 })
      const messages = [...rows].reverse().map(toMessage)
      setChats(prev => prev.map(c => c.id === chat.id ? { ...c, messages } : c))
      requestAnimationFrame(() => { if (messageAreaRef.current) messageAreaRef.current.scrollTop = messageAreaRef.current.scrollHeight })
    } catch (e) {
      setNotice(`Riwayat pesan tidak dapat dimuat: ${errorText(e)}`)
      setChats(prev => prev.map(c => c.id === chat.id ? { ...c, messages: [] } : c))
    } finally { setLoadingMessages(false) }
  }

  useEffect(() => {
    if (status === 'ready' && client && current) void loadHistory(client, current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, status, client])

  function attachRealtime(tg: TelegramClient) {
    tg.onNewMessage.add(async () => {
      const activeId = selectedRef.current
      const active = chatsRef.current.find(c => c.id === activeId)
      await loadDialogs(tg)
      if (active) await loadHistory(tg, active)
    })
    tg.onEditMessage.add(async () => {
      const active = chatsRef.current.find(c => c.id === selectedRef.current)
      if (active) await loadHistory(tg, active)
    })
  }

  async function afterLogin(tg: TelegramClient, user?: any) {
    const self = user || await finishManualLogin(tg)
    setClient(tg)
    setProfile(self.displayName || 'Telegram User')
    setStatus('ready')
    setNotice('Terhubung ke Telegram. Chat dimuat dari akun asli.')
    await loadDialogs(tg)
    attachRealtime(tg)
  }

  async function requestCode() {
    setBusy(true); setNotice('')
    try {
      const tg = getTelegramClient(); setClient(tg)
      const result: any = await tg.sendCode({ phone: phone.replace(/[\s()-]/g, '') })
      if (!('phoneCodeHash' in result)) { await afterLogin(tg, result); return }
      setPhoneHash(result.phoneCodeHash)
      setStatus('code')
      setNotice('Kode Telegram diminta. Periksa chat resmi Telegram atau SMS sesuai metode yang dikirim Telegram.')
    } catch (e) { setNotice(errorText(e)) }
    finally { setBusy(false) }
  }

  async function verifyCode() {
    if (!client) return
    setBusy(true); setNotice('')
    try {
      const user = await client.signIn({ phone: phone.replace(/[\s()-]/g, ''), phoneCodeHash: phoneHash, phoneCode: code.trim() })
      await afterLogin(client, user)
    } catch (e) {
      const msg = errorText(e)
      if (/SESSION_PASSWORD_NEEDED|password is needed|two.step/i.test(msg)) setStatus('password')
      setNotice(msg)
    } finally { setBusy(false) }
  }

  async function verifyPassword() {
    if (!client) return
    setBusy(true); setNotice('')
    try { const user = await client.checkPassword(password); await afterLogin(client, user) }
    catch (e) { setNotice(errorText(e)) }
    finally { setBusy(false) }
  }

  async function refreshAll() {
    if (!client) return
    await loadDialogs(client)
    const active = chats.find(c => c.id === selected)
    if (active) await loadHistory(client, active)
  }

  async function sendMessage() {
    if (!client || !current || !text.trim()) return
    const value = text.trim(); setText('')
    try {
      await client.sendText(current.peerId as any, value)
      await loadHistory(client, current)
      await loadDialogs(client)
    } catch (e) { setText(value); setNotice(`Pesan gagal dikirim: ${errorText(e)}`) }
  }

  async function openTelegramLink(raw: string, tg = client) {
    if (!tg) { setPendingLink(raw); return }
    const urlMatch = findTelegramUrl(raw) || raw.trim()
    let parsed: URL
    try { parsed = new URL(urlMatch.startsWith('http') ? urlMatch : `https://${urlMatch}`) }
    catch { setNotice('Format link Telegram tidak valid.'); return }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    if (host !== 't.me' && host !== 'telegram.me') { setNotice('Link harus berasal dari t.me atau telegram.me.'); return }
    setBusy(true); setNotice('Membuka tautan Telegram…')
    try {
      const parts = parsed.pathname.split('/').filter(Boolean)
      if (!parts.length) throw new Error('Link Telegram tidak menunjuk ke percakapan.')
      if (parts[0] === 'joinchat' || parts[0].startsWith('+')) {
        await tg.joinChat(urlMatch)
        await loadDialogs(tg)
        setNotice('Undangan diproses oleh Telegram. Jika grup memerlukan persetujuan admin, ikuti status yang diberikan Telegram.')
        return
      }
      const username = parts[0] === 's' ? parts[1] : parts[0]
      if (!username || ['addstickers', 'share', 'proxy', 'socks', 'login', 'iv'].includes(username)) {
        throw new Error('Jenis tautan ini bukan tautan percakapan publik yang didukung untuk dibuka di chat.')
      }
      const messageLink = parts.length >= 2 && /^\d+$/.test(parts[1])
      if (messageLink) {
        try { await tg.getMessageByLink(urlMatch) } catch { /* open peer below if direct message lookup is unavailable */ }
      }
      const peer: any = await tg.getPeer(username)
      const title = peer.displayName || peer.title || (peer.username ? `@${peer.username}` : `@${username}`)
      const chat: Chat = {
        id: String(peer.id ?? `username:${username}`), peerId: peer.id ?? username,
        username: peer.username || username, title, subtitle: 'Percakapan Telegram', time: '',
        avatar: initials(title), color: pickColor(String(peer.id ?? username)), messages: []
      }
      setChats(prev => [chat, ...prev.filter(c => c.id !== chat.id)])
      setSelected(chat.id); setMobileChat(true)
      await loadHistory(tg, chat)
      setNotice(`Membuka @${username} dari tautan Telegram.`)
    } catch (e) { setNotice(`Link Telegram tidak dapat dibuka: ${errorText(e)}`) }
    finally { setBusy(false) }
  }

  async function logout() {
    try { await client?.logOut() } catch { /* local UI still returns to sign-in */ }
    resetTelegramClient(); setClient(null); setStatus('idle'); setChats([]); setSelected('')
    setPhone(''); setCode(''); setPassword(''); setProfile('Telegram User'); setNotice('Kamu sudah keluar dari akun Telegram pada Nexora.')
  }

  const openSharedFromWhatsApp = () => {
    const link = findTelegramUrl(linkInput) || linkInput.trim()
    if (!link) { setNotice('Tempel link t.me atau telegram.me terlebih dahulu.'); return }
    setLinkInput('')
    void openTelegramLink(link)
  }

  return <main className="app-shell">
    <div className="cosmos cosmos-one"/><div className="cosmos cosmos-two"/><div className="stars"/>
    <header className="topbar">
      <button className="icon-btn mobile-only" onClick={() => setDrawer(!drawer)}><Menu size={19}/></button>
      <div className="brand-mark"><Sparkles size={20}/></div><div className="brand">NEXORA<span>MESSENGER</span></div>
      <div className="top-spacer"/><div className="secure-pill"><span/> {status === 'ready' ? 'TELEGRAM CONNECTED' : 'PRIVATE WEB CLIENT'}</div>
      <button className="icon-btn" onClick={() => setDark(!dark)} title="Ganti tema">{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>
      <button className="profile-chip"><span className="mini-avatar">{initials(profile)}</span><span>{profile}</span></button>
    </header>

    <section className={`workspace ${drawer ? 'drawer-open' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-head"><div><div className="eyebrow">YOUR UNIVERSE</div><h1>Messages <span className="count">{chats.length}</span></h1></div><button className="round-add" onClick={() => setNotice('Gunakan pencarian atau impor tautan Telegram untuk membuka percakapan baru.')}><Plus size={18}/></button></div>
        <div className="searchbox"><Search size={17}/><input placeholder="Cari percakapan..." value={query} onChange={e => setQuery(e.target.value)}/><kbd>⌘ K</kbd></div>
        <div className="filter-row"><button className="filter active">All chats</button><button className="filter">Personal</button><button className="filter">Groups</button></div>
        <div className="link-import"><Link2 size={15}/><input aria-label="Link Telegram" placeholder="Tempel link t.me dari WhatsApp" value={linkInput} onChange={e => setLinkInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && openSharedFromWhatsApp()}/><button onClick={openSharedFromWhatsApp} title="Buka link"><ExternalLink size={15}/></button></div>
        <div className="section-label">TELEGRAM CONVERSATIONS <span>{loadingChats ? 'SYNC…' : 'LIVE'}</span></div>
        <div className="chat-list">
          {filtered.map(c => <button key={c.id} className={`chat-row ${selected === c.id ? 'selected' : ''}`} onClick={() => { setSelected(c.id); setMobileChat(true); setDrawer(false) }}>
            <div className={`avatar ${c.color}`}>{c.avatar}</div><div className="chat-meta"><div className="chat-title">{c.title}</div><div className="chat-preview">{c.subtitle}</div></div>
            <div className="chat-trailing"><time>{c.time}</time>{c.unread ? <b>{c.unread}</b> : null}</div>
          </button>)}
          {!filtered.length && <div className="empty-list">{loadingChats ? <LoaderCircle className="spin" size={19}/> : <><MessageCircle size={22}/><b>{chats.length ? 'Tidak ditemukan' : 'Belum ada percakapan'}</b><span>{chats.length ? 'Coba kata pencarian lain.' : 'Chat asli akun Telegram akan tampil di sini setelah sinkronisasi.'}</span></>}</div>}
        </div>
        <div className="sidebar-bottom"><button onClick={() => setNotice('Folder Arsip mengikuti folder Telegram dan akan ditambahkan di modul navigasi berikutnya.')}><Archive size={17}/> Archived chats</button><button onClick={() => setNotice('Daftar kontak Telegram akan ditampilkan pada pembaruan berikutnya.')}><Users size={17}/> Contacts</button><button onClick={() => setDark(!dark)}><Settings2 size={17}/> Appearance</button></div>
        <div className="account-card"><div className="account-orb"><ShieldCheck size={17}/></div><div><b>Private space</b><small>Session tersimpan lokal di browser ini</small></div><span className="live-dot"/></div>
      </aside>

      <section className={`chat-panel ${mobileChat ? 'mobile-visible' : ''}`}>
        <div className="chat-header"><button className="icon-btn back-btn" onClick={() => setMobileChat(false)}><ArrowLeft size={19}/></button>
          {current ? <><div className={`avatar small ${current.color}`}>{current.avatar}</div><div className="chat-head-meta"><b>{current.title}</b><span>{current.username ? `@${current.username}` : 'Telegram conversation'}</span></div></> : <div className="chat-head-meta"><b>Nexora</b><span>Pilih percakapan untuk mulai</span></div>}
          <div className="top-spacer"/><button className="icon-btn" onClick={refreshAll} title="Sinkronkan chat"><RefreshCw size={17}/></button><button className="icon-btn"><MoreHorizontal size={20}/></button>
        </div>
        <div className="message-area" ref={messageAreaRef}>
          {current ? <>
            <div className="date-divider"><span>TELEGRAM HISTORY</span></div>
            {loadingMessages && !current.messages.length ? <div className="empty-messages"><LoaderCircle className="spin" size={20}/> Memuat riwayat Telegram…</div> : null}
            {current.messages.map(m => <div key={m.id} className={`message-line ${m.mine ? 'mine' : ''}`}><div className="bubble">{m.text}<div className="bubble-time">{m.time} {m.mine && <CheckCheck size={13}/>}</div></div></div>)}
            {!loadingMessages && !current.messages.length ? <div className="empty-messages"><MessageCircle size={27}/><b>Belum ada pesan yang dimuat</b><span>Pesan akan muncul di sini setelah Telegram mengembalikan riwayat chat.</span></div> : null}
          </> : <div className="welcome-empty"><div className="welcome-orb"><Sparkles size={26}/></div><h2>Conversations, connected.</h2><p>Pilih chat Telegram dari daftar atau buka tautan t.me yang dibagikan dari WhatsApp.</p></div>}
        </div>
        <div className="composer-wrap"><div className="composer"><button className="icon-btn attach" title="Lampiran (belum aktif)"><Paperclip size={19}/></button><input value={text} disabled={!current || status !== 'ready'} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage()} placeholder={current ? 'Tulis pesan Telegram…' : 'Pilih percakapan terlebih dahulu'}/><button className="icon-btn" title="Emoji (belum aktif)"><Smile size={19}/></button><button className="send-btn" onClick={sendMessage} disabled={!current || !text.trim()}><Send size={17}/></button></div><div className="composer-hint"><span>ENTER UNTUK MENGIRIM</span><span>{status === 'ready' ? 'Pesan dikirim melalui Telegram MTProto' : 'Belum terhubung'}</span></div></div>
      </section>

      <aside className="info-panel"><div className="info-top"><span>CHAT DETAILS</span><button className="icon-btn"><X size={17}/></button></div>
        {current ? <><div className={`big-avatar ${current.color}`}>{current.avatar}</div><h2>{current.title}</h2><p className="muted">{current.username ? `@${current.username}` : 'Telegram conversation'}</p></> : <div className="info-empty">Pilih percakapan</div>}
        <div className="info-stats"><div><b>—</b><small>Members</small></div><div><b>{current?.messages.length ?? '—'}</b><small>Loaded</small></div><div><b>—</b><small>Files</small></div></div><div className="info-divider"/><div className="info-label">SHARED MEDIA</div><div className="media-placeholder"><ImageIcon size={20}/><span>Media panel belum diaktifkan</span></div><div className="info-divider"/><div className="info-label">CONNECTION</div><div className="connection-row"><span className="live-dot"/><span>{status === 'ready' ? 'Telegram connected' : 'Preview / signed out'}</span><b>{status === 'ready' ? 'LIVE' : 'OFFLINE'}</b></div>
      </aside>
    </section>

    {notice && <div className="toast-notice" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Tutup pemberitahuan"><X size={14}/></button></div>}
    {status !== 'ready' && <div className="login-overlay"><div className="login-card">
      {booting ? <><div className="login-emblem"><LoaderCircle className="spin" size={25}/></div><div className="eyebrow">RESTORING YOUR SESSION</div><h2>Connecting to Telegram</h2><p>Memeriksa sesi yang tersimpan di browser ini…</p></> : <>
        <div className="login-emblem"><Sparkles size={26}/></div><div className="eyebrow">WELCOME TO YOUR UNIVERSE</div><h2>{status === 'idle' ? 'Connect your Telegram' : status === 'code' ? 'Verify your identity' : 'Two-step verification'}</h2>
        <p>{status === 'idle' ? 'Masuk dengan akun Telegram asli. Sesi autentikasi disimpan lokal di browser ini.' : status === 'code' ? 'Masukkan kode login yang dikirim Telegram.' : 'Masukkan password verifikasi dua langkah Telegram.'}</p>
        {status === 'idle' ? <><label>PHONE NUMBER · INTERNATIONAL FORMAT</label><input className="login-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+62 812 3456 7890" type="tel"/><button className="primary-btn" disabled={busy || !phone.trim()} onClick={requestCode}>{busy ? <LoaderCircle className="spin" size={17}/> : null} Continue <span>→</span></button></> : status === 'code' ? <><label>LOGIN CODE</label><input className="login-input" value={code} onChange={e => setCode(e.target.value)} placeholder="Enter code" inputMode="numeric"/><button className="primary-btn" disabled={busy || !code.trim()} onClick={verifyCode}>{busy ? <LoaderCircle className="spin" size={17}/> : null} Verify code <span>→</span></button><button className="text-btn" onClick={() => setStatus('idle')}>Use another number</button></> : <><label>2-STEP VERIFICATION PASSWORD</label><input className="login-input" value={password} onChange={e => setPassword(e.target.value)} placeholder="Your Telegram password" type="password"/><button className="primary-btn" disabled={busy || !password} onClick={verifyPassword}>{busy ? <LoaderCircle className="spin" size={17}/> : null} Unlock account <span>→</span></button></>}
        {notice && <div className="notice">{notice}</div>}
        <div className="login-foot"><ShieldCheck size={14}/> Session disimpan di IndexedDB browser, bukan server Nexora.</div><div className="login-disclaimer">Nexora adalah klien pihak ketiga dan tidak berafiliasi dengan Telegram.</div>
      </>}
    </div></div>}
    {status === 'ready' && <button className="logout-fab" onClick={logout}><LogOut size={15}/> Logout</button>}
    {drawer && <button className="scrim" onClick={() => setDrawer(false)} aria-label="Close menu"/>}
  </main>
}
