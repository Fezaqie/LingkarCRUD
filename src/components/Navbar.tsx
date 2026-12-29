import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, profile, loading } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const onSearch = useLocation().pathname === '/search'
  const current = onSearch ? (params.get('q') ?? '') : '' // di halaman hasil, kotak berisi kata yang sedang dicari
  return (
    <nav className="nav">
      <Link to="/" className="brand">Lingkar</Link>
      <form
        className="nav-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          const v = String(new FormData(e.currentTarget).get('q') ?? '').trim()
          if (v) navigate(`/search?q=${encodeURIComponent(v)}`)
        }}
      >
        <input key={current} name="q" type="search" defaultValue={current} maxLength={100} placeholder="Cari kata, @nama, #tag" aria-label="Cari" />
      </form>
      <div className="nav-links">
        {loading ? null : user ? (
          <>
            <NavLink to="/" end>Beranda</NavLink>
            <NavLink to="/profile">@{profile?.username ?? 'profil'}</NavLink>
            <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Keluar</button>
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