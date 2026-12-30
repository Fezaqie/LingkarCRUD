import Loader from '../components/Loader'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { timeAgo } from '../lib/format'
import { useMeta } from '../lib/useMeta'
import Avatar from '../components/Avatar'
import '../Notifications.css'

type Row = {
  id: number
  type: 'like' | 'comment' | 'follow'
  post_id: number | null
  read_at: string | null
  created_at: string
  // orang yang melakukan aksi. Wajib pilih jalurnya lewat nama foreign key (notifications punya 2 kunci ke profiles)
  profiles: { username: string; full_name: string | null; avatar_url: string | null } | null
}

const SELECT = 'id, type, post_id, read_at, created_at, profiles!notifications_actor_id_fkey(username, full_name, avatar_url)'

const TEXT: Record<Row['type'], string> = {
  like: 'menyukai postingan kamu',
  comment: 'mengomentari postingan kamu',
  follow: 'mulai mengikuti kamu',
}

// Halaman /notifications (wajib login; dipasang di dalam <RequireAuth /> di App.tsx)
export default function Notifications() {
  const { user } = useAuth()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [err, setErr] = useState('')
  useMeta({ title: 'Notifikasi — Lingkar', path: '/notifications', noindex: true })

  useEffect(() => {
    if (!user) return
    let cancelled = false
    ;(async () => {
      // READ: 50 terbaru. RLS di database memastikan yang terbaca cuma milik sendiri.
      const { data, error } = await supabase
        .from('notifications')
        .select(SELECT)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)
      if (cancelled) return
      if (error) {
        setErr(error.message)
        setRows([])
        return
      }
      const list = (data ?? []) as unknown as Row[]
      setRows(list) // disimpan dulu dengan status aslinya, supaya yang baru tetap tampil tersorot
      // UPDATE: tandai semua yang belum dibaca. Cuma kolom read_at yang boleh diubah (diatur di database).
      if (list.some((r) => !r.read_at)) {
        const { error: e2 } = await supabase
          .from('notifications')
          .update({ read_at: new Date().toISOString() })
          .eq('user_id', user.id)
          .is('read_at', null)
        if (e2 && !cancelled) setErr(e2.message)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [user?.id])

  if (rows === null) return <Loader label="Memuat notifikasi..." />

  return (
    <>
      <h1 className="search-title">Notifikasi</h1>
      {err && <p className="err">{err}</p>}
      {rows.length === 0 && !err && <p className="center muted">Belum ada notifikasi.</p>}
      {rows.length > 0 && (
        <div className="card notif-list">
          {rows.map((r) => {
            const name = r.profiles?.full_name || r.profiles?.username || 'Pengguna'
            const href = r.type === 'follow' ? (r.profiles ? `/u/${r.profiles.username}` : '/') : `/post/${r.post_id}`
            return (
              <Link key={r.id} to={href} className={r.read_at ? 'notif-item' : 'notif-item unread'}>
                <Avatar name={name} url={r.profiles?.avatar_url} />
                <div className="notif-text">
                  <strong>{name}</strong> {TEXT[r.type]}
                  <div className="muted small">{timeAgo(r.created_at)}</div>
                </div>
                {!r.read_at && <span className="notif-dot" aria-label="Belum dibaca" />}
              </Link>
            )
          })}
        </div>
      )}
    </>
  )
}