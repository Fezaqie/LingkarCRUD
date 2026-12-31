import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import NotificationBell from './NotificationBell'
import ChatBell from './ChatBell'
import SettingsMenu from './SettingsMenu'

// ikon navbar: garis tipis, warnanya ikut warna teks (currentColor), sama gayanya dengan Icons.tsx
const navSvg = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
const HomeIcon = () => (
  <svg {...navSvg}>
    <path d="M3 11.5 12 4l9 7.5" />
    <path d="M5.5 10v9.5h13V10" />
    <path d="M10 19.5v-5h4v5" />
  </svg>
)
const UserIcon = () => (
  <svg {...navSvg}>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M4.5 20c.8-4 4-6 7.5-6s6.7 2 7.5 6" />
  </svg>
)

export default function Navbar() {
  const { user, profile, loading } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { pathname } = useLocation()
  const onSearch = pathname === '/search'
  const inInbox = pathname === '/messages'
  const onChat = inInbox || pathname.startsWith('/messages/') // di area pesan, kotak cari = cari orang di chat (bukan cari postingan)
  const current = onSearch || inInbox ? (params.get('q') ?? '') : '' // di halaman hasil, kotak berisi kata yang sedang dicari
  return (
    <nav className="nav">
      <Link to="/" className="brand">Lingkar</Link>
      <form
        className="nav-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          const v = String(new FormData(e.currentTarget).get('q') ?? '').trim()
          if (onChat) navigate(v ? `/messages?q=${encodeURIComponent(v)}` : '/messages')
          else if (v) navigate(`/search?q=${encodeURIComponent(v)}`)
        }}
      >
        {onChat ? (
          <input
            key={inInbox ? 'chat-inbox' : 'chat-room'}
            name="q"
            type="search"
            defaultValue={current}
            maxLength={50}
            placeholder="Cari orang di chat"
            aria-label="Cari orang di chat"
            // di kotak masuk daftar langsung tersaring saat mengetik; di ruang obrolan baru jalan setelah Enter
            onChange={inInbox ? (e) => setParams(e.target.value.trim() ? { q: e.target.value } : {}, { replace: true }) : undefined}
          />
        ) : (
          <input key={current} name="q" type="search" defaultValue={current} maxLength={100} placeholder="Cari kata, @nama, #tag" aria-label="Cari" />
        )}
      </form>
      <div className="nav-links">
        {loading ? null : user ? (
          <>
            <NavLink to="/" end className="notif-bell" aria-label="Beranda" title="Beranda"><HomeIcon /></NavLink>
            <NotificationBell />
            <ChatBell />
            <NavLink to={profile ? `/u/${profile.username}` : '/profile'} className="notif-bell" aria-label={`Profil @${profile?.username ?? ''}`} title={`@${profile?.username ?? 'profil'}`}><UserIcon /></NavLink>
            <SettingsMenu />
          </>
        ) : (
          <>
            <Link to="/login" className="btn ghost">Masuk</Link>
            <Link to="/register" className="btn">Daftar</Link>
          </>
        )}
      </div>
    </nav>
  )
}