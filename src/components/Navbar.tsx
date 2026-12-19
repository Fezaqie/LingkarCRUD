/* 
import { Link, NavLink } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { profile } = useAuth()
  return (
    <nav className="nav">
      <Link to="/" className="brand">Lingkar</Link>
      <div className="nav-links">
        <NavLink to="/" end>Beranda</NavLink>
        <NavLink to="/profile">@{profile?.username ?? 'profil'}</NavLink>
        <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Keluar</button>
      </div>
    </nav>
  )
} 
 */

import { Link, NavLink } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, profile, loading } = useAuth()
  return (
    <nav className="nav">
      <Link to="/" className="brand">Lingkar</Link>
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