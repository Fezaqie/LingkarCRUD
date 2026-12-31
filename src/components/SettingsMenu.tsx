import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiSettings } from 'react-icons/fi'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useIsAdmin } from '../lib/useIsAdmin'
import '../settingsmenu.css'

// Tombol gerigi di navbar. Klik -> menu: Edit profil, Ganti password, Keluar.
// Menu menutup kalau klik di luar, tekan Esc, atau pilih salah satu isinya.
export default function SettingsMenu() {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  // akun yang daftar lewat Google tidak punya password, jadi menunya disembunyikan
  const punyaPassword = user?.app_metadata.providers?.includes('email')
  const box = useRef<HTMLDivElement>(null)
  const admin = useIsAdmin() === true // menu "Panel admin" hanya muncul untuk akun yang ada di tabel admins
  const [gelap, setGelap] = useState(() => document.documentElement.dataset.theme === 'dark')

  function gantiTema() {
    const tema = gelap ? 'light' : 'dark'
    document.documentElement.dataset.theme = tema
    try {
      localStorage.setItem('tema', tema)
    } catch {
      // penyimpanan diblokir: tema tetap ganti, hanya tidak diingat
    }
    setGelap(!gelap)
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="gear-wrap" ref={box}>
      {/* kelas "notif-bell" sengaja dipakai juga di sini: tampilan dan hover-nya sama dengan ikon lain */}
      <button
        type="button"
        className="notif-bell gear-btn"
        aria-label="Pengaturan"
        title="Pengaturan"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <FiSettings size={22} strokeWidth={1.7} aria-hidden="true" />
      </button>
      {open && (
        <div className="gear-menu" role="menu">
          <Link to="/profile" role="menuitem" onClick={() => setOpen(false)}>Edit profil</Link>
          {admin && <Link to="/admin" role="menuitem" onClick={() => setOpen(false)}>Panel admin</Link>}
          {punyaPassword && <Link to="/password" role="menuitem" onClick={() => setOpen(false)}>Ganti password</Link>}
          <button type="button" role="menuitemcheckbox" aria-checked={gelap} className="theme-row" onClick={gantiTema}>
            Mode gelap
            <span className="switch" aria-hidden="true" />
          </button>
          <div className="gear-sep" role="separator" />
          <button
            type="button"
            role="menuitem"
            className="gear-out"
            onClick={async () => {
              setOpen(false)
              await supabase.auth.signOut()
            }}
          >
            Keluar
          </button>
        </div>
      )}
    </div>
  )
}
