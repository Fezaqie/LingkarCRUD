import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { errText, fetchInbox, inboxTime, type InboxRow } from '../lib/chat'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import Loader from '../components/Loader'
import '../Chat.css'

// Kotak masuk: satu baris per percakapan, yang terbaru di atas. Percakapan baru dimulai dari tombol "Kirim pesan" di profil.
export default function Messages() {
  const { user } = useAuth()
  const me = user?.id ?? ''
  const [rows, setRows] = useState<InboxRow[] | null>(null)
  const [err, setErr] = useState('')
  const [params] = useSearchParams()
  const q = (params.get('q') ?? '').trim().toLowerCase().replace(/^@/, '') // diisi dari kotak cari di navbar

  const load = useCallback(async () => {
    try {
      setRows(await fetchInbox())
      setErr('')
    } catch (e) {
      setErr(errText(e, 'Gagal memuat pesan'))
      setRows((r) => r ?? [])
    }
  }, [])

  useEffect(() => {
    load()
    // pesan baru masuk -> muat ulang daftar. Cadangan 15 detik kalau Realtime belum dinyalakan.
    const channel = supabase.channel(`inbox-${me}`).on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => load()).subscribe()
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), 15_000)
    return () => {
      supabase.removeChannel(channel)
      clearInterval(timer)
    }
  }, [load, me])

  const shown = rows && q ? rows.filter((r) => `${r.full_name ?? ''} ${r.username}`.toLowerCase().includes(q)) : rows

  return (
    <>
      <h1 className="chat-title">Pesan</h1>
      {err && <p className="err">{err}</p>}
      {rows === null && <Loader label="Memuat pesan..." />}
      {rows && rows.length === 0 && !err && (
        <p className="center muted">Belum ada percakapan. Buka profil seseorang lalu tekan <b>Kirim pesan</b>.</p>
      )}
      {rows && rows.length > 0 && shown && shown.length === 0 && (
        <p className="center muted">Tidak ada orang bernama “{params.get('q')}” di chat kamu.</p>
      )}
      {shown && shown.length > 0 && (
        <div className="card inbox">
          {shown.map((r) => {
            const name = r.full_name || r.username
            return (
              <Link key={r.conversation_id} className="inbox-item" to={`/messages/${r.conversation_id}`}>
                <Avatar name={name} url={r.avatar_url} size={46} />
                <div className="grow">
                  <div className="inbox-top">
                    <strong className="inbox-name">{name}{r.i_blocked && <span className="muted small"> · diblokir</span>}</strong>
                    <span className="muted small">{inboxTime(r.last_at)}</span>
                  </div>
                  <div className={`inbox-last${r.unread > 0 ? ' unread' : ''}`}>
                    {r.last_sender === me ? 'Kamu: ' : ''}{r.last_content}
                  </div>
                </div>
                {r.unread > 0 && <span className="chat-badge">{r.unread > 99 ? '99+' : r.unread}</span>}
              </Link>
            )
          })}
        </div>
      )}
    </>
  )
}
