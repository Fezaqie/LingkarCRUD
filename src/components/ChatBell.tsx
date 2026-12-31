import { useCallback, useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { fetchUnreadCount } from '../lib/chat'
import { useAuth } from '../context/AuthContext'
import '../Notifications.css' // gaya .notif-bell / .notif-badge dipakai bersama lonceng
import '../Chat.css'

// ikon pesan (garis tipis, warnanya ikut teks): pesawat kertas
export function ChatIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 3 3 10.5l6.6 2.7L12 20z" />
      <path d="M21 3 9.6 13.2" />
    </svg>
  )
}

// Ikon pesan di navbar + angka pesan belum dibaca. Sama polanya dengan NotificationBell:
// hitung di awal, perbarui lewat Realtime, cadangan hitung ulang tiap 30 detik saat tab terlihat.
export default function ChatBell() {
  const { user } = useAuth()
  const uid = user?.id
  const [unread, setUnread] = useState(0)

  const refresh = useCallback(async () => {
    if (!uid) return
    setUnread(await fetchUnreadCount(uid)) // tabel belum ada / error -> 0, ikon tetap tampil tanpa angka
  }, [uid])

  useEffect(() => {
    if (!uid) {
      setUnread(0)
      return
    }
    refresh()
    // Realtime hanya mengirim pesan yang boleh dilihat user ini (aturan RLS), jadi tanpa filter pun aman
    const channel = supabase
      .channel(`chat-bell-${uid}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => refresh())
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, () => refresh())
      .subscribe()
    const whenVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    const timer = setInterval(whenVisible, 30_000)
    document.addEventListener('visibilitychange', whenVisible)
    return () => {
      supabase.removeChannel(channel)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', whenVisible)
    }
  }, [uid, refresh])

  if (!uid) return null
  return (
    <NavLink to="/messages" className={({ isActive }) => (isActive ? 'notif-bell active' : 'notif-bell')} aria-label={unread > 0 ? `Pesan, ${unread} belum dibaca` : 'Pesan'} title="Pesan">
      <ChatIcon />
      {unread > 0 && <span className="notif-badge">{unread > 99 ? '99+' : unread}</span>}
    </NavLink>
  )
}
