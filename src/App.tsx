import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive, ArrowLeft, CheckCheck, ChevronDown, Image as ImageIcon,
  Link2, LoaderCircle, LogOut, Menu, MessageCircle, MoreHorizontal, Paperclip,
  RefreshCw, Search, Send, Settings2, ShieldCheck, Smile, Sparkles, Sun, Moon,
  Users, X, ExternalLink, Download
} from 'lucide-react'
import {
  getTelegramClient, isAuthorizationError, logoutTelegramClient,
  restoreTelegramSession, startAuthorizedClient, type TelegramClient
} from './telegram'

type ViewMode = 'chats' | 'contacts' | 'archive'
type MessageRecord = {
  id: string
  text: string
  mine: boolean
  time: string
  media?: any
  raw: any
}
type ChatRecord = {
  key: string
  peer: any
  title: string
  username?: string
  subtitle: string
  time: string
  unread: number
  avatar: string
  color: string
  messages: MessageRecord[]
  historyOffset?: any
  hasOlderHistory?: boolean
  isArchived?: boolean
}
type AuthMode = 'loading' | 'signed-out' | 'code' | 'password' | 'ready' | 'error'

const PALETTE = ['violet', 'blue', 'pink', 'cyan', 'gold']
const colorFor = (seed: string) => PALETTE[Math.abs([...seed].reduce((s, c) => s + c.charCodeAt(0), 0)) % PALETTE.length]
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase() || '?'
const errorText = (error: unknown) => error instanceof Error ? error.message : String(error)
const asArray = (value: any): any[] => Array.isArray(value) ? value : Array.isArray(value?.items) ? value.items : Array.isArray(value?.messages) ? value.messages : []
const asDate = (value: any) => {
  const date = value instanceof Date ? value : new Date(value || Date.now())
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}
const mediaLabel = (media: any) => {
  if (!media) return ''
  const kind = String(media.type || 'file').toLowerCase()
  if (kind.includes('photo')) return '📷 Foto'
  if (kind.includes('video')) return '🎬 Video'
  if (kind.includes('audio') || kind.includes('voice')) return '🎧 Audio'
  if (kind.includes('sticker')) return '✨ Sticker'
  if (kind.includes('document')) return `📎 ${media.fileName || 'Dokumen'}`
  return '📎 Lampiran Telegram'
}
const textOf = (msg: any) => String(msg?.text || msg?.caption || mediaLabel(msg?.media) || (msg?.action ? 'Aktivitas Telegram' : 'Pesan'))
const titleOf = (peer: any) => String(peer?.displayName || peer?.title || peer?.username && `@${peer.username}` || peer?.phone || 'Telegram chat')

function toMessage(msg: any): MessageRecord {
  return {
    id: String(msg?.id ?? `${Date.now()}-${Math.random()}`),
    text: textOf(msg),
    mine: Boolean(msg?.isOutgoing),
    time: asDate(msg?.date),
    media: msg?.media,
    raw: msg,
  }
}
function toChat(dialog: any): ChatRecord | null {
  const peer = dialog?.peer || dialog?.chat
  if (!peer) return null
  const title = titleOf(peer)
  const last = dialog?.lastMessage
  return {
    key: String(peer.id ?? peer.username ?? title),
    peer, title, username: peer.username || undefined,
    subtitle: last ? textOf(last) : 'Belum ada pesan',
    time: last?.date ? asDate(last.date) : '',
    unread: Number(dialog?.unreadCount || 0),
    avatar: initials(title), color: colorFor(String(peer.id ?? title)), messages: [],
  }
}
function parseTelegramLink(text: string): string {
  const raw = String(text || '').trim()
  const tgScheme = raw.match(/tg:\/\/(?:resolve|join)\?[^\s]+/i)?.[0]
  if (tgScheme) return tgScheme
  const match = raw.match(/(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/[A-Za-z0-9_+\-/=?%&#.]+/i)
  return match?.[0]?.replace(/[),.!?]+$/, '') || ''
}
function normalisePhone(value: string) {
  const trimmed = value.trim().replace(/[\s()-]/g, '')
  return trimmed && !trimmed.startsWith('+') ? `+${trimmed}` : trimmed
}

export default function App() {
  const [dark, setDark] = useState(localStorage.getItem('nexora.theme') !== 'light')
  const [auth, setAuth] = useState<AuthMode>('loading')
  const [bootError, setBootError] = useState('')
  const [tg, setTg] = useState<TelegramClient | null>(null)
  const [self, setSelf] = useState<any>(null)
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [twoStepPassword, setTwoStepPassword] = useState('')
  const [phoneCodeHash, setPhoneCodeHash] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [chats, setChats] = useState<ChatRecord[]>([])
  const [contacts, setContacts] = useState<any[]>([])
  const [view, setView] = useState<ViewMode>('chats')
  const [selectedKey, setSelectedKey] = useState('')
  const [search, setSearch] = useState('')
  const [messageSearch, setMessageSearch] = useState(false)
  const [messageQuery, setMessageQuery] = useState('')
  const [globalResults, setGlobalResults] = useState<any[]>([])
  const [draft, setDraft] = useState('')
  const [linkInput, setLinkInput] = useState('')
  const [pendingLink, setPendingLink] = useState('')
  const [mobileChat, setMobileChat] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [loadingChats, setLoadingChats] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [loadingContacts, setLoadingContacts] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const messageAreaRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const chatsRef = useRef<ChatRecord[]>([])
  const selectedRef = useRef('')
  const viewRef = useRef<ViewMode>('chats')
  const eventAttached = useRef(false)
  const refreshTimer = useRef<number | undefined>(undefined)
  const current = chats.find(c => c.key === selectedKey) || null

  useEffect(() => { chatsRef.current = chats; selectedRef.current = selectedKey; viewRef.current = view }, [chats, selectedKey, view])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('nexora.theme', dark ? 'dark' : 'light')
  }, [dark])

  const visibleChats = useMemo(() => chats.filter(c => c.title.toLowerCase().includes(search.toLowerCase())), [chats, search])

  const loadDialogs = useCallback(async (client: TelegramClient, archived = false) => {
    setLoadingChats(true)
    try {
      const rows: ChatRecord[] = []
      for await (const dialog of client.iterDialogs({ limit: 200, archived: archived ? 'only' : 'exclude' })) {
        const item = toChat(dialog)
        if (item) rows.push(item)
      }
      // Keep already loaded history while refreshing dialog metadata. Otherwise a
      // normal sync after sending a message would blank the open conversation.
      setChats(previous => rows.map(row => {
        const old = previous.find(item => item.key === row.key)
        return old ? { ...row, messages: old.messages, historyOffset: old.historyOffset, hasOlderHistory: old.hasOlderHistory } : row
      }))
      setSelectedKey(previous => rows.some(row => row.key === previous) ? previous : (rows[0]?.key || ''))
      if (!rows.length) setNotice(archived ? 'Folder arsip Telegram kosong.' : 'Tidak ada percakapan yang dikembalikan oleh Telegram untuk akun ini.')
      else setNotice('')
    } catch (error) {
      setNotice(`Telegram gagal memuat daftar percakapan: ${errorText(error)}`)
    } finally { setLoadingChats(false) }
  }, [])

  const loadHistory = useCallback(async (client: TelegramClient, chat: ChatRecord) => {
    setLoadingMessages(true)
    try {
      const page = await client.getHistory(chat.peer, { limit: 80 })
      const messages = asArray(page).slice().reverse().map(toMessage)
      setChats(previous => previous.map(item => item.key === chat.key ? { ...item, messages, historyOffset: page?.next, hasOlderHistory: Boolean(page?.next) } : item))
      try { await client.readHistory(chat.peer) } catch { /* read receipt is best-effort */ }
      requestAnimationFrame(() => { const el = messageAreaRef.current; if (el) el.scrollTop = el.scrollHeight })
    } catch (error) {
      setNotice(`Riwayat pesan Telegram gagal dimuat: ${errorText(error)}`)
      setChats(previous => previous.map(item => item.key === chat.key ? { ...item, messages: [] } : item))
    } finally { setLoadingMessages(false) }
  }, [])

  const loadOlderHistory = useCallback(async (client: TelegramClient, chat: ChatRecord) => {
    if (!chat.historyOffset) return
    setLoadingMessages(true)
    try {
      const page = await client.getHistory(chat.peer, { limit: 50, offset: chat.historyOffset })
      const older = asArray(page).slice().reverse().map(toMessage)
      setChats(previous => previous.map(item => {
        if (item.key !== chat.key) return item
        const known = new Set(item.messages.map(message => message.id))
        const merged = [...older.filter(message => !known.has(message.id)), ...item.messages]
        return { ...item, messages: merged, historyOffset: page?.next, hasOlderHistory: Boolean(page?.next) }
      }))
    } catch (error) {
      setNotice(`Pesan yang lebih lama gagal dimuat: ${errorText(error)}`)
    } finally { setLoadingMessages(false) }
  }, [])

  const refreshActiveData = useCallback(async (client: TelegramClient) => {
    await loadDialogs(client, viewRef.current === 'archive')
    const active = chatsRef.current.find(item => item.key === selectedRef.current)
    if (active) await loadHistory(client, active)
  }, [loadDialogs, loadHistory])

  const attachUpdates = useCallback((client: TelegramClient) => {
    if (eventAttached.current) return
    eventAttached.current = true
    const scheduleRefresh = () => {
      if (refreshTimer.current) window.clearTimeout(refreshTimer.current)
      refreshTimer.current = window.setTimeout(() => { void refreshActiveData(client) }, 500)
    }
    client.onNewMessage.add(scheduleRefresh)
    client.onEditMessage.add(scheduleRefresh)
    client.onDeleteMessage.add(scheduleRefresh)
  }, [refreshActiveData])

  const finishLogin = useCallback(async (client: TelegramClient, user?: any) => {
    await startAuthorizedClient(client)
    const me = user || await client.getMe()
    setTg(client); setSelf(me); setAuth('ready'); setBootError('')
    await loadDialogs(client, false)
    attachUpdates(client)
    const shared = localStorage.getItem('nexora.pendingTelegramLink')
    if (shared) setPendingLink(shared)
  }, [attachUpdates, loadDialogs])

  const restore = useCallback(async () => {
    setAuth('loading'); setBootError('')
    try {
      const restored = await restoreTelegramSession()
      if (!restored) { setAuth('signed-out'); setTg(getTelegramClient()); return }
      setTg(restored.tg); setSelf(restored.self); setAuth('ready')
      await loadDialogs(restored.tg, false)
      attachUpdates(restored.tg)
      const shared = localStorage.getItem('nexora.pendingTelegramLink')
      if (shared) setPendingLink(shared)
    } catch (error) {
      const message = errorText(error)
      if (isAuthorizationError(error)) {
        setAuth('signed-out')
      } else {
        setBootError(message)
        setAuth('error')
      }
    }
  }, [attachUpdates, loadDialogs])

  useEffect(() => { void restore() }, [restore])

  async function requestLoginCode() {
    setBusy(true); setNotice('')
    try {
      const client = tg || getTelegramClient()
      setTg(client)
      await client.connect()
      const result = await client.sendCode({ phone: normalisePhone(phone) })
      if (!('phoneCodeHash' in result)) { await finishLogin(client, result); return }
      setPhoneCodeHash(result.phoneCodeHash)
      setAuth('code')
      setNotice('Kode autentikasi diminta dari Telegram. Periksa aplikasi Telegram resmi atau SMS sesuai instruksi Telegram.')
    } catch (error) { setNotice(`Login Telegram gagal dimulai: ${errorText(error)}`) }
    finally { setBusy(false) }
  }

  async function verifyLoginCode() {
    if (!tg) return
    setBusy(true); setNotice('')
    try {
      const user = await tg.signIn({ phone: normalisePhone(phone), phoneCodeHash, phoneCode: code.trim() })
      await finishLogin(tg, user)
    } catch (error) {
      const message = errorText(error)
      if (/SESSION_PASSWORD_NEEDED|password is needed|2fa|two.step/i.test(message)) setAuth('password')
      setNotice(`Verifikasi kode: ${message}`)
    } finally { setBusy(false) }
  }

  async function resendLoginCode() {
    if (!tg || !phoneCodeHash) return
    setBusy(true); setNotice('')
    try {
      const result = await tg.resendCode({ phone: normalisePhone(phone), phoneCodeHash })
      setPhoneCodeHash(result.phoneCodeHash)
      setNotice('Permintaan kode baru dikirim. Gunakan kode terbaru dari Telegram.')
    } catch (error) { setNotice(`Kode baru tidak dapat diminta: ${errorText(error)}`) }
    finally { setBusy(false) }
  }

  async function verifyTwoStepPassword() {
    if (!tg) return
    setBusy(true); setNotice('')
    try { const user = await tg.checkPassword(twoStepPassword); await finishLogin(tg, user) }
    catch (error) { setNotice(`Password 2FA tidak berhasil diverifikasi: ${errorText(error)}`) }
    finally { setBusy(false) }
  }

  useEffect(() => {
    if (auth === 'ready' && tg && current) void loadHistory(tg, current)
    // loadHistory reads selected peer directly from the current chat object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth, tg, selectedKey])

  useEffect(() => {
    if (auth === 'ready' && pendingLink && tg) {
      const value = pendingLink
      setPendingLink('')
      localStorage.removeItem('nexora.pendingTelegramLink')
      void openTelegramLink(value, tg)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth, pendingLink, tg])

  // Installed PWA share-target: Android share sheet -> Nexora.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const shared = parseTelegramLink([params.get('url'), params.get('text'), params.get('title')].filter(Boolean).join(' '))
    if (shared) {
      localStorage.setItem('nexora.pendingTelegramLink', shared)
      setPendingLink(shared)
      setNotice('Tautan Telegram diterima dari aplikasi lain.')
    }
    if (params.has('url') || params.has('text') || params.has('title') || window.location.pathname === '/share') {
      window.history.replaceState({}, document.title, '/')
    }
  }, [])

  async function openPeer(peer: any) {
    if (!tg || !peer) return
    try {
      const dialog = await tg.getPeerDialogs(peer)
      const item = toChat(asArray(dialog)[0] || { peer })
      if (!item) throw new Error('Telegram tidak mengembalikan data percakapan.')
      setChats(previous => [item, ...previous.filter(row => row.key !== item.key)])
      setSelectedKey(item.key); setMobileChat(true); setView('chats'); setDrawer(false)
      await tg.openChat(item.peer)
      await loadHistory(tg, item)
    } catch (error) { setNotice(`Tidak bisa membuka percakapan: ${errorText(error)}`) }
  }

  async function openTelegramLink(raw: string, client = tg) {
    if (!client) { localStorage.setItem('nexora.pendingTelegramLink', raw); setNotice('Link disimpan. Login Telegram terlebih dahulu untuk membukanya.'); return }
    const url = parseTelegramLink(raw) || raw.trim()
    setBusy(true); setNotice('Membuka tautan melalui Telegram…')
    try {
      if (url.startsWith('tg://')) {
        const parsed = new URL(url)
        const domain = parsed.searchParams.get('domain')
        const invite = parsed.searchParams.get('invite')
        if (domain) {
          const peer = await client.getPeer(domain)
          await openPeer(peer)
          return
        }
        if (invite) {
          await client.joinChat(`https://t.me/+${invite}`)
          await loadDialogs(client, false)
          setNotice('Undangan Telegram diproses. Chat akan muncul jika akun berhasil bergabung.')
          return
        }
        throw new Error('Tautan tg:// ini belum didukung.')
      }
      const parsed = new URL(url.startsWith('http') ? url : `https://${url}`)
      const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
      if (!['t.me', 'telegram.me'].includes(host)) throw new Error('Tautan harus berasal dari t.me atau telegram.me.')
      const parts = parsed.pathname.split('/').filter(Boolean)
      if (!parts.length) throw new Error('Tautan tidak menunjuk ke chat Telegram.')
      if (parts[0] === 'addlist' && parts[1]) {
        await client.joinChatlist(url)
        await loadDialogs(client, false)
        setNotice('Folder chat Telegram berhasil ditambahkan jika akun memenuhi syarat akses.')
        return
      }
      if (parts[0] === 'joinchat' || parts[0].startsWith('+')) {
        await client.joinChat(url)
        await loadDialogs(client, false)
        setNotice('Undangan diproses oleh Telegram. Jika perlu persetujuan admin, tunggu persetujuan grup.')
        return
      }
      const username = parts[0] === 's' ? parts[1] : parts[0]
      if (parts[0] === 'c') {
        const privateMessage = await client.getMessageByLink(url)
        const privatePeer = privateMessage?.chat || privateMessage?.peer
        if (!privatePeer) throw new Error('Chat privat tidak dapat diakses. Pastikan akun Telegram sudah menjadi anggota chat tersebut.')
        const privateChat = toChat({ peer: privatePeer })
        if (!privateChat) throw new Error('Chat privat tidak dapat diidentifikasi.')
        setChats(previous => [privateChat, ...previous.filter(row => row.key !== privateChat.key)])
        setSelectedKey(privateChat.key); setMobileChat(true); setView('chats'); setDrawer(false)
        const privateHistory = await client.getHistory(privatePeer, { limit: 80 })
        const privateMessages = asArray(privateHistory).slice().reverse().map(toMessage)
        if (privateMessage && !privateMessages.some((message: MessageRecord) => message.id === String(privateMessage.id))) privateMessages.push(toMessage(privateMessage))
        setChats(previous => previous.map(row => row.key === privateChat.key ? { ...row, messages: privateMessages } : row))
        setNotice(`Membuka pesan privat di ${privateChat.title}.`)
        return
      }
      if (!username || ['addstickers', 'share', 'proxy', 'socks', 'login', 'iv', 'boost'].includes(username)) {
        throw new Error('Jenis tautan ini bukan tautan percakapan yang didukung.')
      }
      let peer: any
      try { peer = await client.getPeer(username) } catch (peerError) {
        // A t.me/c/<id>/<msg> link may only be resolvable for chats the account already belongs to.
        const linkedMessage = await client.getMessageByLink(url)
        peer = linkedMessage?.chat || linkedMessage?.peer
        if (!peer) throw peerError
      }
      const item = toChat({ peer })
      if (!item) throw new Error('Profil/chat Telegram tidak dapat diidentifikasi.')
      setChats(previous => [item, ...previous.filter(row => row.key !== item.key)])
      setSelectedKey(item.key); setMobileChat(true); setView('chats'); setDrawer(false)
      await client.openChat(peer)
      const linkedMessage = parts.length > 1 && /^\d+$/.test(parts[1]) ? await client.getMessageByLink(url) : null
      const page = await client.getHistory(peer, { limit: 80 })
      let messages = asArray(page).slice().reverse().map(toMessage)
      if (linkedMessage && !messages.some(message => message.id === String(linkedMessage.id))) {
        messages = [...messages, toMessage(linkedMessage)].sort((a, b) => Number(a.id) - Number(b.id))
      }
      setChats(previous => previous.map(row => row.key === item.key ? { ...row, messages } : row))
      setNotice(`Berhasil membuka ${item.title} dari tautan Telegram.`)
    } catch (error) { setNotice(`Tautan Telegram gagal dibuka: ${errorText(error)}`) }
    finally { setBusy(false) }
  }

  async function refreshAll() {
    if (!tg) return
    await loadDialogs(tg, view === 'archive')
    const active = chatsRef.current.find(row => row.key === selectedRef.current)
    if (active) await loadHistory(tg, active)
  }

  async function sendMessage() {
    if (!tg || !current || !draft.trim()) return
    const value = draft.trim(); setDraft('')
    try {
      const sent = await tg.sendText(current.peer, value)
      const item = toMessage(sent)
      setChats(previous => previous.map(row => row.key === current.key ? { ...row, subtitle: item.text, time: item.time, messages: [...row.messages, item] } : row))
      requestAnimationFrame(() => { const el = messageAreaRef.current; if (el) el.scrollTop = el.scrollHeight })
      void loadDialogs(tg, view === 'archive')
    } catch (error) { setDraft(value); setNotice(`Pesan tidak terkirim ke Telegram: ${errorText(error)}`) }
  }

  async function sendAttachment(file?: File) {
    if (!tg || !current || !file) return
    if (file.size > 2 * 1024 * 1024 * 1024) { setNotice('Ukuran file melebihi batas aman aplikasi (2 GB).'); return }
    setUploadProgress(0)
    try {
      const mod: any = await import('@mtcute/web')
      const media = mod.InputMedia.auto(file, { caption: draft.trim() || undefined })
      const sent = await tg.sendMedia(current.peer, media, {
        progressCallback: (uploaded: number, total: number) => setUploadProgress(total ? Math.round(uploaded / total * 100) : 0),
      })
      const item = toMessage(sent)
      setChats(previous => previous.map(row => row.key === current.key ? { ...row, subtitle: item.text, time: item.time, messages: [...row.messages, item] } : row))
      setDraft('')
      void loadDialogs(tg, view === 'archive')
      setNotice(`File ${file.name} berhasil dikirim ke Telegram.`)
    } catch (error) { setNotice(`Upload ke Telegram gagal: ${errorText(error)}`) }
    finally { setUploadProgress(null); if (fileInputRef.current) fileInputRef.current.value = '' }
  }

  async function loadContacts() {
    if (!tg) return
    setLoadingContacts(true)
    try { setContacts(await tg.getContacts()) }
    catch (error) { setNotice(`Kontak Telegram gagal dimuat: ${errorText(error)}`) }
    finally { setLoadingContacts(false) }
  }

  async function loadGlobalSearch() {
    if (!tg || !messageQuery.trim()) return
    setBusy(true)
    try { const result = await tg.searchGlobal({ query: messageQuery.trim(), limit: 40 }); setGlobalResults(asArray(result)) }
    catch (error) { setNotice(`Pencarian pesan Telegram gagal: ${errorText(error)}`) }
    finally { setBusy(false) }
  }

  async function doLogout() {
    try { await logoutTelegramClient() } catch (error) { setNotice(errorText(error)) }
    setTg(null); setSelf(null); setChats([]); setContacts([]); setSelectedKey(''); setAuth('signed-out'); setView('chats'); setNotice('Sesi Nexora pada browser ini sudah dikeluarkan dari Telegram.')
    eventAttached.current = false
  }

  function changeView(next: ViewMode) {
    setView(next); setDrawer(false); setSearch('')
    if (!tg) return
    if (next === 'contacts') { setSelectedKey(''); setMobileChat(false); void loadContacts() }
    else void loadDialogs(tg, next === 'archive')
  }

  const displayedName = self?.displayName || self?.username || 'Telegram User'

  return <main className="app-shell">
    <div className="cosmos cosmos-one"/><div className="cosmos cosmos-two"/><div className="stars"/>
    <header className="topbar">
      <button className="icon-btn mobile-only" onClick={() => setDrawer(v => !v)} aria-label="Buka menu"><Menu size={19}/></button>
      <div className="brand-mark"><Sparkles size={20}/></div><div className="brand">NEXORA<span>TELEGRAM CLIENT</span></div>
      <div className="top-spacer"/><div className="secure-pill"><span/> {auth === 'ready' ? 'MTProto CONNECTED' : auth === 'loading' ? 'RESTORING SESSION' : 'PRIVATE WEB CLIENT'}</div>
      <button className="icon-btn" onClick={() => setDark(v => !v)} title="Ganti tema">{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>
      <button className="profile-chip"><span className="mini-avatar">{initials(displayedName)}</span><span>{displayedName}</span><ChevronDown size={13}/></button>
    </header>

    <section className={`workspace ${drawer ? 'drawer-open' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-head"><div><div className="eyebrow">YOUR TELEGRAM ACCOUNT</div><h1>{view === 'contacts' ? 'Contacts' : view === 'archive' ? 'Archived' : 'Messages'} <span className="count">{view === 'contacts' ? contacts.length : chats.length}</span></h1></div><button className="round-add" onClick={() => changeView('contacts')} title="Kontak"><Users size={17}/></button></div>
        <div className="searchbox"><Search size={17}/><input placeholder={view === 'contacts' ? 'Cari kontak…' : 'Cari percakapan…'} value={search} onChange={e => setSearch(e.target.value)}/><kbd>⌕</kbd></div>
        <div className="nav-tabs"><button className={view === 'chats' ? 'active' : ''} onClick={() => changeView('chats')}><MessageCircle size={14}/> Chats</button><button className={view === 'contacts' ? 'active' : ''} onClick={() => changeView('contacts')}><Users size={14}/> Contacts</button><button className={view === 'archive' ? 'active' : ''} onClick={() => changeView('archive')}><Archive size={14}/> Archive</button></div>
        <div className="link-import"><Link2 size={15}/><input aria-label="Link Telegram" placeholder="Tempel link t.me dari WhatsApp" value={linkInput} onChange={e => setLinkInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && void openTelegramLink(linkInput)}/><button onClick={() => void openTelegramLink(linkInput)} title="Buka tautan"><ExternalLink size={15}/></button></div>
        {view === 'contacts' ? <>
          <div className="section-label">TELEGRAM CONTACTS <span>{loadingContacts ? 'SYNC…' : 'ACCOUNT'}</span></div>
          <div className="chat-list">{contacts.filter(person => titleOf(person).toLowerCase().includes(search.toLowerCase())).map(person => <button className="chat-row" key={String(person.id)} onClick={() => void openPeer(person)}><div className={`avatar ${colorFor(String(person.id))}`}>{initials(titleOf(person))}</div><div className="chat-meta"><div className="chat-title">{titleOf(person)}</div><div className="chat-preview">{person.username ? `@${person.username}` : person.phone || 'Telegram contact'}</div></div></button>)}{!loadingContacts && !contacts.length ? <div className="empty-list"><Users size={22}/><b>Kontak kosong</b><span>Telegram tidak mengembalikan kontak.</span></div> : null}</div>
        </> : <>
          <div className="section-label">{view === 'archive' ? 'ARCHIVED TELEGRAM CHATS' : 'TELEGRAM CONVERSATIONS'} <span>{loadingChats ? 'SYNC…' : 'REAL DATA'}</span></div>
          <div className="chat-list">{visibleChats.map(chat => <button key={chat.key} className={`chat-row ${selectedKey === chat.key ? 'selected' : ''}`} onClick={() => { setSelectedKey(chat.key); setMobileChat(true); setDrawer(false) }}><div className={`avatar ${chat.color}`}>{chat.avatar}</div><div className="chat-meta"><div className="chat-title">{chat.title}</div><div className="chat-preview">{chat.subtitle}</div></div><div className="chat-trailing"><time>{chat.time}</time>{chat.unread ? <b>{chat.unread}</b> : null}</div></button>)}{!loadingChats && !visibleChats.length ? <div className="empty-list"><MessageCircle size={22}/><b>{chats.length ? 'Tidak ditemukan' : 'Belum ada chat Telegram'}</b><span>{chats.length ? 'Coba kata pencarian lain.' : 'Belum ada percakapan yang dikembalikan Telegram. Ini bukan data contoh.'}</span></div> : null}</div>
        </>}
        <div className="sidebar-bottom"><button onClick={() => { setMessageSearch(v => !v); setGlobalResults([]) }}><Search size={16}/> Cari pesan</button><button onClick={() => void refreshAll()}><RefreshCw size={16}/> Sinkronkan</button><button onClick={() => void doLogout()}><LogOut size={16}/> Keluar</button><button onClick={() => setDark(v => !v)}><Settings2 size={16}/> Tema</button></div>
        <div className="account-card"><div className="account-orb"><ShieldCheck size={17}/></div><div><b>{auth === 'ready' ? displayedName : 'Private session'}</b><small>Session tersimpan lokal di browser ini</small></div><span className="live-dot"/></div>
      </aside>

      <section className={`chat-panel ${mobileChat ? 'mobile-visible' : ''}`}>
        <div className="chat-header"><button className="icon-btn back-btn" onClick={() => setMobileChat(false)}><ArrowLeft size={19}/></button>
          {current ? <><div className={`avatar small ${current.color}`}>{current.avatar}</div><div className="chat-head-meta"><b>{current.title}</b><span>{current.username ? `@${current.username}` : 'Telegram conversation'}</span></div></> : <div className="chat-head-meta"><b>Nexora</b><span>{auth === 'ready' ? 'Pilih percakapan Telegram' : 'Tidak terhubung'}</span></div>}
          <div className="top-spacer"/><button className="icon-btn" onClick={() => setMessageSearch(v => !v)} title="Cari pesan"><Search size={18}/></button><button className="icon-btn" onClick={() => void refreshAll()} title="Muat ulang"><RefreshCw size={17}/></button><button className="icon-btn"><MoreHorizontal size={20}/></button>
        </div>
        {messageSearch && <div className="message-search"><input value={messageQuery} onChange={e => setMessageQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && void loadGlobalSearch()} placeholder="Cari pesan di seluruh akun Telegram…"/><button onClick={() => void loadGlobalSearch()} disabled={busy}><Search size={15}/></button></div>}
        {globalResults.length > 0 && <div className="global-results">{globalResults.map((message: any) => <button key={`${message.chat?.id || message.peer?.id}-${message.id}`} onClick={() => { setMessageSearch(false); const peer = message.chat || message.peer; if (peer) void openPeer(peer) }}><b>{titleOf(message.chat || message.peer)}</b><span>{textOf(message)}</span></button>)}</div>}
        <div className="message-area" ref={messageAreaRef}>
          {current ? <>
            {current.hasOlderHistory ? <button className="load-older" onClick={() => void loadOlderHistory(tg!, current)} disabled={loadingMessages}>{loadingMessages ? 'Memuat…' : 'Muat pesan yang lebih lama'}</button> : null}
            <div className="date-divider"><span>LIVE TELEGRAM HISTORY</span></div>
            {loadingMessages && !current.messages.length ? <div className="empty-messages"><LoaderCircle className="spin" size={20}/> Memuat riwayat asli dari Telegram…</div> : null}
            {current.messages.map(message => <div key={`${current.key}:${message.id}`} className={`message-line ${message.mine ? 'mine' : ''}`}><div className="bubble">{message.text}{message.media ? <MediaDownload client={tg} media={message.media}/> : null}<div className="bubble-time">{message.time} {message.mine && <CheckCheck size={13}/>}</div></div></div>)}
            {!loadingMessages && !current.messages.length ? <div className="empty-messages"><MessageCircle size={27}/><b>Belum ada pesan yang dapat ditampilkan</b><span>Riwayat diambil langsung dari Telegram. Coba sinkronkan kembali.</span></div> : null}
          </> : <div className="welcome-empty"><div className="welcome-orb"><Sparkles size={26}/></div><h2>Conversations, connected.</h2><p>Pilih percakapan Telegram asli dari daftar atau buka link t.me yang dibagikan dari WhatsApp.</p></div>}
        </div>
        {uploadProgress !== null && <div className="upload-progress"><span>Uploading to Telegram… {uploadProgress}%</span><div><i style={{ width: `${uploadProgress}%` }}/></div></div>}
        <div className="composer-wrap"><div className="composer"><button className="icon-btn attach" title="Kirim foto atau file" onClick={() => fileInputRef.current?.click()} disabled={!current}><Paperclip size={19}/></button><input ref={fileInputRef} type="file" hidden onChange={e => void sendAttachment(e.target.files?.[0])}/><input value={draft} disabled={!current || auth !== 'ready'} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void sendMessage() } }} placeholder={current ? 'Tulis pesan Telegram…' : 'Pilih percakapan terlebih dahulu'}/><button className="icon-btn" title="Emoji (keyboard emoji perangkat)"><Smile size={19}/></button><button className="send-btn" onClick={() => void sendMessage()} disabled={!current || !draft.trim()}><Send size={17}/></button></div><div className="composer-hint"><span>ENTER UNTUK MENGIRIM · SHIFT+ENTER BARIS BARU</span><span>{auth === 'ready' ? 'Dikirim ke Telegram MTProto' : 'Belum terhubung'}</span></div></div>
      </section>

      <aside className="info-panel"><div className="info-top"><span>ACCOUNT & CHAT</span><button className="icon-btn"><X size={17}/></button></div>
        {current ? <><div className={`big-avatar ${current.color}`}>{current.avatar}</div><h2>{current.title}</h2><p className="muted">{current.username ? `@${current.username}` : 'Telegram conversation'}</p></> : <div className="info-empty">Pilih percakapan</div>}
        <div className="info-stats"><div><b>{current?.unread ?? '—'}</b><small>Unread</small></div><div><b>{current?.messages.length ?? '—'}</b><small>Loaded</small></div><div><b>{contacts.length || '—'}</b><small>Contacts</small></div></div><div className="info-divider"/><div className="info-label">SESSION SECURITY</div><div className="media-placeholder"><ShieldCheck size={20}/><span>MTProto authorization stays in browser IndexedDB</span></div><div className="info-divider"/><div className="info-label">CONNECTION</div><div className="connection-row"><span className="live-dot"/><span>{auth === 'ready' ? 'Telegram account connected' : auth === 'loading' ? 'Restoring session' : 'Not connected'}</span><b>{auth === 'ready' ? 'LIVE' : 'OFFLINE'}</b></div>
      </aside>
    </section>

    {notice && <div className="toast-notice" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Tutup"><X size={14}/></button></div>}
    {auth !== 'ready' && <div className="login-overlay"><div className="login-card">
      {auth === 'loading' ? <><div className="login-emblem"><LoaderCircle className="spin" size={25}/></div><div className="eyebrow">RESTORING YOUR SESSION</div><h2>Connecting to Telegram</h2><p>Memeriksa otorisasi yang tersimpan di IndexedDB browser ini. Koneksi sementara tidak akan langsung menghapus sesi.</p></> : auth === 'error' ? <><div className="login-emblem"><ShieldCheck size={26}/></div><div className="eyebrow">CONNECTION ISSUE</div><h2>Session check failed</h2><p>Ini belum tentu berarti kamu logout. Periksa jaringan atau konfigurasi API, lalu coba lagi.</p><div className="notice">{bootError}</div><button className="primary-btn" onClick={() => void restore()}>Try again <span>→</span></button><button className="text-btn" onClick={() => setAuth('signed-out')}>Login dengan nomor HP</button></> : <>
        <div className="login-emblem"><Sparkles size={26}/></div><div className="eyebrow">WELCOME TO YOUR UNIVERSE</div><h2>{auth === 'signed-out' ? 'Connect your Telegram' : auth === 'code' ? 'Verify your identity' : 'Two-step verification'}</h2>
        <p>{auth === 'signed-out' ? 'Login ke akun Telegram asli. Nexora tidak membuat akun chat sendiri dan tidak menampilkan pesan contoh.' : auth === 'code' ? 'Masukkan kode autentikasi yang dikirim oleh Telegram.' : 'Masukkan password verifikasi dua langkah akun Telegram.'}</p>
        {auth === 'signed-out' ? <><label>PHONE NUMBER · INTERNATIONAL FORMAT</label><input className="login-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+62 812 3456 7890" type="tel" autoComplete="tel"/><button className="primary-btn" disabled={busy || !phone.trim()} onClick={() => void requestLoginCode()}>{busy ? <LoaderCircle className="spin" size={17}/> : null} Continue <span>→</span></button></> : auth === 'code' ? <><label>TELEGRAM LOGIN CODE</label><input className="login-input" value={code} onChange={e => setCode(e.target.value)} placeholder="Enter code" inputMode="numeric" autoComplete="one-time-code"/><button className="primary-btn" disabled={busy || !code.trim()} onClick={() => void verifyLoginCode()}>{busy ? <LoaderCircle className="spin" size={17}/> : null} Verify code <span>→</span></button><button className="text-btn" disabled={busy} onClick={() => void resendLoginCode()}>Kirim ulang kode</button><button className="text-btn" onClick={() => setAuth('signed-out')}>Use another phone number</button></> : <><label>2-STEP VERIFICATION PASSWORD</label><input className="login-input" value={twoStepPassword} onChange={e => setTwoStepPassword(e.target.value)} placeholder="Your Telegram password" type="password" autoComplete="current-password"/><button className="primary-btn" disabled={busy || !twoStepPassword} onClick={() => void verifyTwoStepPassword()}>{busy ? <LoaderCircle className="spin" size={17}/> : null} Unlock account <span>→</span></button></>}
        {notice && <div className="notice">{notice}</div>}
        <div className="login-foot"><ShieldCheck size={14}/> Sesi lokal di IndexedDB · tidak dikirim ke server Nexora</div><div className="login-disclaimer">Nexora adalah klien pihak ketiga dan tidak berafiliasi dengan Telegram.</div>
      </>}
    </div></div>}
    {auth === 'ready' && <button className="logout-fab" onClick={() => void doLogout()}><LogOut size={15}/> Logout</button>}
    {drawer && <button className="scrim" onClick={() => setDrawer(false)} aria-label="Tutup menu"/>}
  </main>
}

function MediaDownload({ client, media }: { client: TelegramClient | null; media: any }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  async function fetchMedia() {
    if (!client || !media) return
    setLoading(true); setError('')
    try {
      const data = await client.downloadAsBuffer(media)
      const mime = media.mimeType || (media.type === 'photo' ? 'image/jpeg' : 'application/octet-stream')
      const copy = data instanceof Uint8Array ? data : new Uint8Array(data)
      const buffer = copy.buffer.slice(copy.byteOffset, copy.byteOffset + copy.byteLength) as ArrayBuffer
      const blob = new Blob([buffer], { type: mime })
      const objectUrl = URL.createObjectURL(blob)
      setUrl(old => { if (old) URL.revokeObjectURL(old); return objectUrl })
    } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
    finally { setLoading(false) }
  }
  if (url && String(media.type).includes('photo')) return <div className="media-view"><img src={url} alt="Telegram media"/><a href={url} download={media.fileName || 'telegram-photo.jpg'}><Download size={13}/> Simpan</a></div>
  return <div className="media-card"><span>{mediaLabel(media)}</span>{url ? <a href={url} download={media.fileName || 'telegram-file'}><Download size={13}/> Download</a> : <button onClick={() => void fetchMedia()} disabled={loading}>{loading ? <LoaderCircle className="spin" size={13}/> : <Download size={13}/>} {loading ? 'Mengunduh…' : 'Unduh media'}</button>}{error && <small>{error}</small>}</div>
}
