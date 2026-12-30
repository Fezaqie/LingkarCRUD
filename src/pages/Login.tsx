import AuthChoice from '../components/AuthChoice'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Login() {
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr('')
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (!error) return // sukses -> GuestOnly otomatis melempar ke beranda
    if (error.code === 'email_not_confirmed') {
      // daftar tapi belum verifikasi -> kirim kode baru lalu ke halaman OTP
      await supabase.auth.resend({ type: 'signup', email: email.trim() })
      return nav('/verify', { state: { email: email.trim() } })
    }
    setErr(error.code === 'invalid_credentials' ? 'Email atau password salah.' : error.message)
  }

  return (
    <form className="card auth" onSubmit={submit}>
      <h1>Masuk Lingkar</h1>
      <AuthChoice>
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {err && <p className="err">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Masuk...' : 'Masuk'}</button>
      </AuthChoice>
      <p className="muted small center">Belum punya akun? <Link to="/register">Daftar</Link></p>
    </form>
  )
}
