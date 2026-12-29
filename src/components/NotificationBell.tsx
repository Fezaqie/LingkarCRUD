import { useCallback, useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import '../notifications.css'

// Lonceng di navbar + angka notifikasi yang belum dibaca.
// Cara kerja: hitung sekali di awal, lalu diperbarui lewat Realtime. Cadangannya (kalau Realtime belum
// dinyalakan): hitung ulang tiap 60 detik dan setiap tab dibuka lagi.
export default function NotificationBell() {
  const { user } = useAuth()
  const uid = user?.id
  const [unread, setUnread] = useState(0)

  const refresh = useCallback(async () => {
    if (!uid) return
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true }) // head: true = cuma hitung
      .eq('user_id', uid)
      .is('read_at', null)
    setUnread(count ?? 0) // tabel belum ada / error -> 0, lonceng tetap tampil tanpa angka
  }, [uid])

  useEffect(() => {
    if (!uid) {
      setUnread(0)
      return
    }
    refresh()
    const channel = supabase
      .channel(`notif-${uid}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` }, () => refresh())
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` }, () => refresh())
      .subscribe()
    const whenVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    const timer = setInterval(whenVisible, 60_000)
    document.addEventListener('visibilitychange', whenVisible)
    return () => {
      supabase.removeChannel(channel)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', whenVisible)
    }
  }, [uid, refresh])

  if (!uid) return null
  return (
    <NavLink to="/notifications" className={({ isActive }) => (isActive ? 'notif-bell active' : 'notif-bell')} aria-label={unread > 0 ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" />
        <path d="M10 20a2 2 0 0 0 4 0" />
      </svg>
      {unread > 0 && <span className="notif-badge">{unread > 99 ? '99+' : unread}</span>}
    </NavLink>
  )
}