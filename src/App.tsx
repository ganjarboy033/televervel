import { useEffect, useMemo, useState } from 'react'
import { TelegramClient } from '@mtcute/web'
import { getTelegramClient, resetTelegramClient } from './telegram'
import { MessageCircle, Search, Plus, Send, Paperclip, Smile, MoreHorizontal, Settings2, Moon, Sun, LogOut, ShieldCheck, Sparkles, Users, Radio, Archive, Menu, X, LoaderCircle, ArrowLeft, CheckCheck, Image, Mic, Hash, CircleHelp } from 'lucide-react'

type Chat = { id: string; title: string; subtitle: string; time: string; unread?: number; avatar: string; color: string; online?: boolean; messages: {id:string;text:string;mine:boolean;time:string}[] }
const demoChats: Chat[] = [
 {id:'1',title:'Nexora Community',subtitle:'Selamat datang di ruang kosmik ✨',time:'10:42',unread:3,avatar:'N',color:'violet',messages:[{id:'m1',text:'Selamat datang di Nexora!',mine:false,time:'10:40'},{id:'m2',text:'Tampilan baru ini keren banget 🚀',mine:true,time:'10:41'},{id:'m3',text:'Jelajahi ruang obrolanmu.',mine:false,time:'10:42'}]},
 {id:'2',title:'Alex Morgan',subtitle:'Sedang mengetik...',time:'09:18',avatar:'A',color:'blue',online:true,messages:[{id:'m1',text:'Hey! Apa kabar?',mine:false,time:'09:18'}]},
 {id:'3',title:'Design Explorers',subtitle:'Mira: konsep visualnya sudah siap',time:'Kemarin',avatar:'D',color:'pink',messages:[{id:'m1',text:'Konsep visualnya sudah siap.',mine:false,time:'Kemarin'}]},
 {id:'4',title:'Space & Science',subtitle:'Foto luar angkasa terbaru',time:'Kemarin',avatar:'S',color:'cyan',messages:[{id:'m1',text:'Foto luar angkasa terbaru 🌌',mine:false,time:'Kemarin'}]},
 {id:'5',title:'Saved Messages',subtitle:'Catatan pribadi kamu',time:'Sen',avatar:'✦',color:'gold',messages:[{id:'m1',text:'Simpan pesan penting di sini.',mine:false,time:'Sen'}]}
]
export default function App(){
 const [dark,setDark]=useState(true),[selected,setSelected]=useState('1'),[query,setQuery]=useState(''),[text,setText]=useState(''),[mobileChat,setMobileChat]=useState(false),[drawer,setDrawer]=useState(false)
 const [client,setClient]=useState<TelegramClient|null>(null),[status,setStatus]=useState<'idle'|'code'|'password'|'ready'>('idle'),[phone,setPhone]=useState(''),[code,setCode]=useState(''),[password,setPassword]=useState(''),[phoneHash,setPhoneHash]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[profile,setProfile]=useState('Guest Explorer')
 const [chats,setChats]=useState(demoChats)
 const current=chats.find(c=>c.id===selected) || chats[0]
 const filtered=useMemo(()=>chats.filter(c=>c.title.toLowerCase().includes(query.toLowerCase())),[chats,query])
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light'},[dark])
 async function requestCode(){
  setBusy(true);setNotice('')
  try {const tg=getTelegramClient();setClient(tg);const result=await tg.sendCode({phone});if('id' in result && !('phoneCodeHash' in result)){setProfile(result.displayName);setStatus('ready');return}setPhoneHash((result as any).phoneCodeHash);setStatus('code');setNotice('Kode Telegram berhasil diminta. Periksa Telegram di perangkat lain atau SMS.')}
  catch(e){setNotice(errorText(e))}finally{setBusy(false)}
 }
 async function verifyCode(){
  if(!client)return;setBusy(true);setNotice('')
  try{const user=await client.signIn({phone,phoneCodeHash:phoneHash,phoneCode:code});setProfile(user.displayName);setStatus('ready');client.startUpdatesLoop();setNotice('Berhasil terhubung ke Telegram.')}
  catch(e){const msg=errorText(e);if(msg.includes('SESSION_PASSWORD_NEEDED')||msg.toLowerCase().includes('password'))setStatus('password');setNotice(msg)}finally{setBusy(false)}
 }
 async function verifyPassword(){
  if(!client)return;setBusy(true);try{const user=await client.checkPassword(password);setProfile(user.displayName);setStatus('ready');client.startUpdatesLoop();setNotice('Berhasil masuk.')}catch(e){setNotice(errorText(e))}finally{setBusy(false)}
 }
 async function logout(){try{await client?.logOut()}catch{}resetTelegramClient();setClient(null);setStatus('idle');setPhone('');setCode('');setPassword('');setProfile('Guest Explorer');setNotice('')}
 async function sendMessage(){if(!text.trim())return;const value=text.trim();setText('');setChats(prev=>prev.map(c=>c.id===selected?{...c,subtitle:value,time:'Sekarang',messages:[...c.messages,{id:crypto.randomUUID(),text:value,mine:true,time:new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}]}:c))}
 function errorText(e:unknown){return e instanceof Error?e.message:String(e)}
 return <main className="app-shell">
  <div className="cosmos cosmos-one"/><div className="cosmos cosmos-two"/><div className="stars"/>
  <header className="topbar"><button className="icon-btn mobile-only" onClick={()=>setDrawer(!drawer)}><Menu size={19}/></button><div className="brand-mark"><Sparkles size={20}/></div><div className="brand">NEXORA<span>MESSENGER</span></div><div className="top-spacer"/><div className="secure-pill"><span/> ENCRYPTED CONNECTION</div><button className="icon-btn" onClick={()=>setDark(!dark)} title="Ganti tema">{dark?<Sun size={18}/>:<Moon size={18}/>}</button><button className="profile-chip"><span className="mini-avatar">{profile.slice(0,1).toUpperCase()}</span><span>{profile}</span></button></header>
  <section className={`workspace ${drawer?'drawer-open':''}`}>
   <aside className="sidebar">
    <div className="sidebar-head"><div><div className="eyebrow">YOUR UNIVERSE</div><h1>Messages <span className="count">{chats.length}</span></h1></div><button className="round-add"><Plus size={18}/></button></div>
    <div className="searchbox"><Search size={17}/><input placeholder="Cari percakapan..." value={query} onChange={e=>setQuery(e.target.value)}/><kbd>⌘ K</kbd></div>
    <div className="filter-row"><button className="filter active">All chats</button><button className="filter">Personal</button><button className="filter">Groups</button></div>
    <div className="section-label">RECENT CONVERSATIONS <span>•••</span></div>
    <div className="chat-list">{filtered.map(c=><button key={c.id} className={`chat-row ${selected===c.id?'selected':''}`} onClick={()=>{setSelected(c.id);setMobileChat(true)}}><div className={`avatar ${c.color}`}>{c.avatar}{c.online&&<i/>}</div><div className="chat-meta"><div className="chat-title">{c.title}</div><div className="chat-preview">{c.subtitle}</div></div><div className="chat-trailing"><time>{c.time}</time>{c.unread&&<b>{c.unread}</b>}</div></button>)}</div>
    <div className="sidebar-bottom"><button><Archive size={17}/> Archived chats</button><button><Users size={17}/> Contacts</button><button><Settings2 size={17}/> Settings</button></div>
    <div className="account-card"><div className="account-orb"><ShieldCheck size={17}/></div><div><b>Private space</b><small>Your session stays on this device</small></div><span className="live-dot"/></div>
   </aside>
   <section className={`chat-panel ${mobileChat?'mobile-visible':''}`}>
    <div className="chat-header"><button className="icon-btn back-btn" onClick={()=>setMobileChat(false)}><ArrowLeft size={19}/></button><div className={`avatar small ${current.color}`}>{current.avatar}</div><div className="chat-head-meta"><b>{current.title}</b><span>{current.online?'● online':'last active recently'}</span></div><div className="top-spacer"/><button className="icon-btn"><Search size={18}/></button><button className="icon-btn"><MoreHorizontal size={20}/></button></div>
    <div className="message-area"><div className="date-divider"><span>TODAY</span></div>{current.messages.map(m=><div key={m.id} className={`message-line ${m.mine?'mine':''}`}><div className="bubble">{m.text}<div className="bubble-time">{m.time} {m.mine&&<CheckCheck size={13}/>}</div></div></div>)}<div className="cosmic-note"><span>✦</span><p>You're all caught up.<br/><small>Let the conversation flow.</small></p></div></div>
    <div className="composer-wrap"><div className="composer"><button className="icon-btn attach"><Paperclip size={19}/></button><input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendMessage()} placeholder="Tulis pesan..." /><button className="icon-btn"><Smile size={19}/></button><button className="send-btn" onClick={sendMessage}><Send size={17}/></button></div><div className="composer-hint"><span>ENTER untuk mengirim</span><span>Pesan demo · koneksi Telegram perlu diaktifkan</span></div></div>
   </section>
   <aside className="info-panel"><div className="info-top"><span>CHAT DETAILS</span><button className="icon-btn"><X size={17}/></button></div><div className={`big-avatar ${current.color}`}>{current.avatar}</div><h2>{current.title}</h2><p className="muted">{current.online?'online':'Telegram conversation'}</p><div className="info-stats"><div><b>—</b><small>Members</small></div><div><b>—</b><small>Media</small></div><div><b>—</b><small>Files</small></div></div><div className="info-divider"/><div className="info-label">SHARED MEDIA</div><div className="media-placeholder"><Image size={20}/><span>No shared media yet</span></div><div className="info-divider"/><div className="info-label">CONNECTION</div><div className="connection-row"><span className="live-dot"/><span>{status==='ready'?'Telegram connected':'Preview mode'}</span><b>{status==='ready'?'LIVE':'DEMO'}</b></div></aside>
  </section>
  {status!=='ready'&&<div className="login-overlay"><div className="login-card"><div className="login-emblem"><Sparkles size={26}/></div><div className="eyebrow">WELCOME TO YOUR UNIVERSE</div><h2>{status==='idle'?'Connect your Telegram':status==='code'?'Verify your identity':'Two-step verification'}</h2><p>{status==='idle'?'Masuk dengan akun Telegram asli. Autentikasi berlangsung langsung di browser ini.':status==='code'?'Masukkan kode login yang dikirim Telegram.':'Masukkan password verifikasi dua langkah Telegram.'}</p>
   {status==='idle'?<><label>PHONE NUMBER</label><input className="login-input" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+62 812 3456 7890" type="tel"/><button className="primary-btn" disabled={busy||!phone.trim()} onClick={requestCode}>{busy?<LoaderCircle className="spin" size={17}/>:null} Continue <span>→</span></button></>:status==='code'?<><label>LOGIN CODE</label><input className="login-input" value={code} onChange={e=>setCode(e.target.value)} placeholder="Enter code" inputMode="numeric"/><button className="primary-btn" disabled={busy||!code.trim()} onClick={verifyCode}>Verify code <span>→</span></button><button className="text-btn" onClick={()=>setStatus('idle')}>Use another number</button></>:<><label>2-STEP VERIFICATION PASSWORD</label><input className="login-input" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your Telegram password" type="password"/><button className="primary-btn" disabled={busy||!password} onClick={verifyPassword}>Unlock account <span>→</span></button></>}
   {notice&&<div className="notice">{notice}</div>}<div className="login-foot"><ShieldCheck size={14}/> Session disimpan lokal oleh mtcute di IndexedDB browser.</div><div className="login-disclaimer">Nexora adalah klien pihak ketiga dan tidak berafiliasi dengan Telegram.</div></div></div>}
  {status==='ready'&&<button className="logout-fab" onClick={logout}><LogOut size={15}/> Logout</button>}
  {drawer&&<button className="scrim" onClick={()=>setDrawer(false)} aria-label="Close menu"/>}
 </main>
}