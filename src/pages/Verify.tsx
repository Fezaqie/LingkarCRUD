import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Verify() {
  // email dititipkan halaman sebelumnya lewat navigate(..., { state })
  const stateEmail = (useLocation().state as { email?: string } | null)?.email ?? ''
  const [email, setEmail] = useState(stateEmail)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  // hitung mundur tombol "kirim ulang"
  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr('')
    setBusy(true)
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'signup' })
    setBusy(false)
    if (error) setErr('Kode salah atau sudah kedaluwarsa.')
    // sukses -> sesi terbentuk -> GuestOnly otomatis melempar ke beranda
  }

  async function resend() {
    setErr('')
    setInfo('')
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim() })
    if (error) return setErr(error.message)
    setInfo('Kode baru dikirim. Cek inbox/spam Gmail kamu.')
    setCooldown(60)
  }

  return (
    <form className="card auth" onSubmit={submit}>
      <h1>Verifikasi email</h1>
      <p className="muted small">Kami kirim kode ke <strong>{email || 'emailmu'}</strong>. Masukkan di sini.</p>
      {!stateEmail && <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>}
      <label>
        Kode OTP
        <input className="otp" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required />
      </label>
      {err && <p className="err">{err}</p>}
      {info && <p className="ok">{info}</p>}
      <button className="btn" disabled={busy || !code.trim()}>{busy ? 'Mengecek...' : 'Verifikasi'}</button>
      <button type="button" className="btn ghost" disabled={cooldown > 0 || !email} onClick={resend}>
        {cooldown > 0 ? `Kirim ulang (${cooldown}d)` : 'Kirim ulang kode'}
      </button>
      <p className="muted small center"><Link to="/login">Kembali ke login</Link></p>
    </form>
  )
}
