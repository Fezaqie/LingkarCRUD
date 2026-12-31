import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { timeAgo } from '../lib/format'
import '../moderation.css'

type Warn = { id: number; reason: string; created_at: string }
type Ban = { reason: string; banned_until: string }

// Dipasang sekali di App.tsx. Menampilkan:
//  - jendela "Peringatan dari admin" (satu per satu) sampai pengguna menekan "Saya mengerti"
//  - bilah di bawah layar kalau akun sedang diblokir (alasan + sampai kapan)
export default function ModerationNotice() {
  const { user } = useAuth()
  const uid = user?.id
  const [warns, setWarns] = useState<Warn[]>([])
  const [ban, setBan] = useState<Ban | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!uid) {
      setWarns([])
      setBan(null)
      return
    }
    const [w, b] = await Promise.all([
      supabase.from('warnings').select('id, reason, created_at').eq('user_id', uid).is('ack_at', null).order('created_at', { ascending: true }),
      supabase.from('user_bans').select('reason, banned_until').eq('user_id', uid).is('lifted_at', null).gt('banned_until', new Date().toISOString()).order('banned_until', { ascending: false }).limit(1),
    ])
    // tabel belum ada / error -> tidak menampilkan apa-apa (aplikasi tetap normal)
    setWarns(w.error ? [] : ((w.data ?? []) as unknown as Warn[]))
    setBan(b.error ? null : (((b.data ?? []) as unknown as Ban[])[0] ?? null))
  }, [uid])

  useEffect(() => {
    if (!uid) {
      setWarns([])
      setBan(null)
      return
    }
    load()
    const channel = supabase
      .channel(`moderation-${uid}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'warnings', filter: `user_id=eq.${uid}` }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_bans', filter: `user_id=eq.${uid}` }, () => load())
      .subscribe()
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      supabase.removeChannel(channel)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [uid, load])

  async function ack(id: number) {
    setBusy(true)
    await supabase.from('warnings').update({ ack_at: new Date().toISOString() }).eq('id', id)
    setBusy(false)
    load()
  }

  const current = warns[0]
  return (
    <>
      {current && (
        <div className="modal-bg" role="dialog" aria-modal="true" aria-labelledby="mod-title">
          <div className="card modal mod-warn">
            <h2 id="mod-title">Peringatan dari admin</h2>
            <p className="content">{current.reason}</p>
            <p className="muted small">
              {timeAgo(current.created_at)}
              {warns.length > 1 ? ` · ${warns.length - 1} peringatan lain menunggu` : ''}
            </p>
            <button className="btn" disabled={busy} onClick={() => ack(current.id)}>Saya mengerti</button>
          </div>
        </div>
      )}
      {ban && (
        <div className="mod-ban" role="status">
          <b>Akun kamu diblokir sampai {new Date(ban.banned_until).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}.</b>
          <div>Alasan: {ban.reason}</div>
          <div className="muted small">Kamu masih bisa membaca, tapi tidak bisa memposting, berkomentar, menyukai, atau mengikuti.</div>
        </div>
      )}
    </>
  )
}
