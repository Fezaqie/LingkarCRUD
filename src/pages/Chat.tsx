import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type TouchEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import {
  DELETED_TEXT, MAX_LEN, blockUser, clearChat, clock, dayLabel, deleteForAll, errText, fetchMessages, fetchThread, hideMessage,
  markRead, mergeMsgs, sendMessage, unblockUser, type Message, type ThreadInfo,
} from '../lib/chat'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import Loader from '../components/Loader'
import { ChatIcon } from '../components/ChatBell'
import '../Chat.css'

// centang: 1 = terkirim, 2 = sudah dibaca (biru)
function Tick({ read }: { read: boolean }) {
  return (
    <svg
      className={`tick${read ? ' read' : ''}`}
      width={read ? 17 : 12}
      height="11"
      viewBox={read ? '0 0 17 11' : '0 0 12 11'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label={read ? 'Dibaca' : 'Terkirim'}
    >
      <path d="M1 6l3 3 6.5-7.5" />
      {read && <path d="M6 6l3 3 6.5-7.5" />}
    </svg>
  )
}

const MENU_W = 210
type MsgMenu = { m: Message; x: number; y: number }

// pesan error database kalau SQL fitur hapus belum dijalankan
const friendly = (e: unknown) => {
  const t = errText(e)
  return /hide_message|delete_message_for_all|hidden_by|deleted_at/i.test(t) ? 'Fitur hapus pesan belum aktif di database. Jalankan supabase/chat-delete.sql dulu.' : t
}

// Ruang obrolan satu orang: gelembung + jam + centang, pesan baru langsung muncul (Realtime), hapus pesan (klik kanan / tekan lama), bersihkan chat, blokir.
export default function Chat() {
  const { id } = useParams()
  const cid = Number(id)
  const { user } = useAuth()
  const me = user?.id ?? ''

  const [info, setInfo] = useState<ThreadInfo | null | undefined>(undefined) // undefined = memuat, null = tidak ada
  const [msgs, setMsgs] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [menu, setMenu] = useState(false)
  const [msgMenu, setMsgMenu] = useState<MsgMenu | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const taRef = useRef<HTMLTextAreaElement>(null)
  const pressTimer = useRef<number | undefined>(undefined)

  // muat info percakapan + pesan, lalu tandai dibaca
  useEffect(() => {
    let alive = true
    setInfo(undefined)
    setMsgs([])
    setErr('')
    if (!Number.isInteger(cid) || !me) return
    ;(async () => {
      try {
        const t = await fetchThread(cid, me)
        if (!alive) return
        setInfo(t)
        if (!t) return
        const m = await fetchMessages(cid, t.clearedAt, me)
        if (!alive) return
        setMsgs(m)
        markRead(cid, me)
      } catch (e) {
        if (alive) {
          setErr(errText(e, 'Gagal memuat percakapan'))
          setInfo(null)
        }
      }
    })()
    return () => {
      alive = false
    }
  }, [cid, me])

  const threadId = info?.id
  const clearedAt = info?.clearedAt ?? null

  // pesan baru: Realtime (langsung), dengan cadangan tanya server tiap 8 detik saat tab terlihat
  useEffect(() => {
    if (!threadId || !me) return
    const channel = supabase
      .channel(`chat-${threadId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${threadId}` }, (p) => {
        const m = p.new as Message
        setMsgs((cur) => mergeMsgs(cur, [m]))
        if (m.sender_id !== me && document.visibilityState === 'visible') markRead(threadId, me)
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `conversation_id=eq.${threadId}` }, (p) => {
        const m = p.new as Message
        // dihapus "untuk saya" dari perangkat lain -> buang; selain itu perbarui status baca / hapus untuk semua
        if (m.hidden_by?.includes(me)) {
          setMsgs((cur) => cur.filter((x) => x.id !== m.id))
          return
        }
        setMsgs((cur) => cur.map((x) => (x.id === m.id ? { ...x, read_at: m.read_at, content: m.content, deleted_at: m.deleted_at } : x)))
      })
      .subscribe()
    const sync = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const fresh = await fetchMessages(threadId, clearedAt, me, 50)
        setMsgs((cur) => mergeMsgs(cur, fresh))
        if (fresh.some((m) => m.sender_id !== me && !m.read_at)) markRead(threadId, me)
      } catch {
        /* jaringan putus sebentar: coba lagi di putaran berikutnya */
      }
    }
    const timer = setInterval(sync, 8000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      supabase.removeChannel(channel)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [threadId, clearedAt, me])

  // selalu gulir ke pesan terbawah saat ada pesan baru
  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [msgs.length, info])

  // menu pesan: tutup dengan Esc atau saat daftar digulir
  useEffect(() => {
    if (!msgMenu) return
    const close = () => setMsgMenu(null)
    const onEsc = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('keydown', onEsc)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('keydown', onEsc)
      window.removeEventListener('resize', close)
    }
  }, [msgMenu])

  const reloadInfo = useCallback(async () => {
    const t = await fetchThread(cid, me)
    setInfo(t)
    return t
  }, [cid, me])

  async function send(e?: FormEvent) {
    e?.preventDefault()
    const t = text.trim()
    if (!t || busy || !info) return
    setBusy(true)
    setErr('')
    try {
      const m = await sendMessage(info.id, t)
      setMsgs((cur) => mergeMsgs(cur, [m]))
      setText('')
      if (taRef.current) taRef.current.style.height = ''
    } catch (e2) {
      const msg = errText(e2)
      if (/row-level security|permission denied/i.test(msg)) {
        setErr('Pesan tidak terkirim: kamu atau lawan bicara memblokir percakapan ini.')
        setInfo((i) => (i ? { ...i, blocked: true } : i))
      } else setErr(msg)
    }
    setBusy(false)
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter = kirim, Shift+Enter = baris baru (pengetikan huruf Jepang/Mandarin tidak ikut terkirim)
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send()
    }
  }

  async function doClear() {
    setMenu(false)
    if (!info || !window.confirm('Bersihkan semua pesan di percakapan ini? Pesan hanya hilang dari layarmu, lawan bicara tetap menyimpannya.')) return
    try {
      await clearChat(info.id)
      await reloadInfo() // ambil jam pembersihan dari server
      setMsgs([])
    } catch (e) {
      setErr(errText(e))
    }
  }
  async function doBlock() {
    setMenu(false)
    if (!info || !window.confirm(`Blokir @${info.other.username}? Kalian tidak bisa saling kirim pesan sampai kamu membuka blokir.`)) return
    try {
      await blockUser(info.other.id)
      await reloadInfo()
    } catch (e) {
      setErr(errText(e))
    }
  }
  async function doUnblock() {
    setMenu(false)
    if (!info) return
    try {
      await unblockUser(me, info.other.id)
      await reloadInfo()
    } catch (e) {
      setErr(errText(e))
    }
  }

  // ---------- menu satu pesan ----------
  function openMsgMenu(m: Message, x: number, y: number) {
    const h = m.sender_id === me && !m.deleted_at ? 150 : 110
    setMsgMenu({ m, x: Math.max(8, Math.min(x, window.innerWidth - MENU_W - 8)), y: Math.max(8, Math.min(y, window.innerHeight - h - 8)) })
  }
  const onCtx = (e: MouseEvent, m: Message) => {
    e.preventDefault() // ganti menu bawaan browser dengan menu pesan
    openMsgMenu(m, e.clientX, e.clientY)
  }
  const startPress = (e: TouchEvent, m: Message) => {
    const t = e.touches[0]
    window.clearTimeout(pressTimer.current)
    pressTimer.current = window.setTimeout(() => openMsgMenu(m, t.clientX, t.clientY), 450) // tekan lama di HP
  }
  const cancelPress = () => window.clearTimeout(pressTimer.current)

  async function doCopy(m: Message) {
    setMsgMenu(null)
    try {
      await navigator.clipboard.writeText(m.content)
    } catch {
      setErr('Gagal menyalin pesan')
    }
  }
  async function doHide(m: Message) {
    setMsgMenu(null)
    setMsgs((cur) => cur.filter((x) => x.id !== m.id)) // langsung hilang dari layar, dikembalikan kalau gagal
    try {
      await hideMessage(m.id)
    } catch (e) {
      setMsgs((cur) => mergeMsgs(cur, [m]))
      setErr(friendly(e))
    }
  }
  async function doDeleteAll(m: Message) {
    setMsgMenu(null)
    if (!window.confirm('Hapus pesan ini untuk semua orang? Isinya akan diganti keterangan "Pesan ini telah dihapus".')) return
    try {
      await deleteForAll(m.id)
      setMsgs((cur) => cur.map((x) => (x.id === m.id ? { ...x, content: DELETED_TEXT, deleted_at: new Date().toISOString() } : x)))
    } catch (e) {
      setErr(friendly(e))
    }
  }

  if (info === undefined) return <Loader label="Memuat percakapan..." />
  if (info === null)
    return (
      <>
        {err && <p className="err">{err}</p>}
        <p className="center muted">Percakapan tidak ditemukan.</p>
        <p className="center"><Link to="/messages">Kembali ke pesan</Link></p>
      </>
    )

  const other = info.other
  const name = other.full_name || other.username
  const lastMine = [...msgs].reverse().find((m) => m.sender_id === me && !m.deleted_at)

  return (
    <section className="card chat">
      <header className="chat-head">
        <Link to="/messages" className="chat-back" aria-label="Kembali ke daftar pesan">←</Link>
        <Link to={`/u/${other.username}`} className="chat-who">
          <Avatar name={name} url={other.avatar_url} size={38} />
          <span>
            <strong className="chat-name">{name}</strong>
            <span className="muted small chat-user">@{other.username}</span>
          </span>
        </Link>
        <button type="button" className="chat-more" aria-label="Menu percakapan" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>⋯</button>
        {menu && (
          <>
            <div className="chat-scrim" onClick={() => setMenu(false)} />
            <div className="chat-menu" role="menu">
              <button type="button" role="menuitem" onClick={doClear}>Bersihkan chat</button>
              {info.iBlocked ? (
                <button type="button" role="menuitem" onClick={doUnblock}>Buka blokir @{other.username}</button>
              ) : (
                <button type="button" role="menuitem" className="danger" onClick={doBlock}>Blokir @{other.username}</button>
              )}
            </div>
          </>
        )}
      </header>

      <div className="chat-list" ref={listRef} onScroll={() => msgMenu && setMsgMenu(null)}>
        {msgs.length === 0 && <p className="center muted chat-empty">Belum ada pesan. Sapa {name}!</p>}
        {msgs.map((m, i) => {
          const mine = m.sender_id === me
          const gone = Boolean(m.deleted_at)
          const showDay = i === 0 || dayLabel(m.created_at) !== dayLabel(msgs[i - 1].created_at)
          return (
            <div key={m.id} className="chat-item">
              {showDay && <div className="chat-day">{dayLabel(m.created_at)}</div>}
              <div className={`bubble-row ${mine ? 'me' : 'them'}`}>
                <button
                  type="button"
                  className="bubble-more"
                  aria-label="Opsi pesan"
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect()
                    openMsgMenu(m, mine ? r.right - MENU_W : r.left, r.bottom + 4)
                  }}
                >
                  ⌄
                </button>
                <div
                  className={`bubble${gone ? ' deleted' : ''}`}
                  onContextMenu={(e) => onCtx(e, m)}
                  onTouchStart={(e) => startPress(e, m)}
                  onTouchEnd={cancelPress}
                  onTouchMove={cancelPress}
                  onTouchCancel={cancelPress}
                >
                  {gone ? DELETED_TEXT : m.content}
                  <time className="bubble-time" dateTime={m.created_at} title={new Date(m.created_at).toLocaleString('id-ID')}>
                    {clock(m.created_at)}
                    {mine && !gone && <Tick read={Boolean(m.read_at)} />}
                  </time>
                </div>
              </div>
              {mine && m.id === lastMine?.id && m.read_at && <div className="chat-seen">Dibaca {clock(m.read_at)}</div>}
            </div>
          )
        })}
      </div>

      {msgMenu && (
        <>
          <div className="chat-scrim msg-scrim" onClick={() => setMsgMenu(null)} onContextMenu={(e) => { e.preventDefault(); setMsgMenu(null) }} />
          <div className="msg-menu" role="menu" style={{ left: msgMenu.x, top: msgMenu.y, width: MENU_W }}>
            {!msgMenu.m.deleted_at && <button type="button" role="menuitem" onClick={() => doCopy(msgMenu.m)}>Salin</button>}
            <button type="button" role="menuitem" onClick={() => doHide(msgMenu.m)}>Hapus untuk saya</button>
            {msgMenu.m.sender_id === me && !msgMenu.m.deleted_at && (
              <button type="button" role="menuitem" className="danger" onClick={() => doDeleteAll(msgMenu.m)}>Hapus untuk semua</button>
            )}
          </div>
        </>
      )}

      {err && <p className="err chat-err">{err}</p>}

      {info.iBlocked ? (
        <div className="chat-note">
          Kamu memblokir @{other.username}.
          <button type="button" className="btn ghost" onClick={doUnblock}>Buka blokir</button>
        </div>
      ) : info.blocked ? (
        <div className="chat-note">Tidak bisa mengirim pesan ke pengguna ini.</div>
      ) : (
        <form className="chat-form" onSubmit={send}>
          <textarea
            ref={taRef}
            rows={1}
            value={text}
            maxLength={MAX_LEN}
            placeholder="Tulis pesan..."
            aria-label="Tulis pesan"
            onKeyDown={onKey}
            onChange={(e) => setText(e.target.value)}
            onInput={(e) => {
              e.currentTarget.style.height = 'auto'
              e.currentTarget.style.height = Math.min(e.currentTarget.scrollHeight, 120) + 'px'
            }}
          />
          <button type="submit" className="send-btn" disabled={busy || !text.trim()} aria-label="Kirim"><ChatIcon size={18} /></button>
        </form>
      )}
    </section>
  )
}
