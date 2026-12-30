import Loader from '../components/Loader'
import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import { SOCIALS, cleanSocial, isValidSocial, type SocialKind } from '../lib/social'

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth()
  const EMPTY_LINKS = { discord: '', github: '', instagram: '', youtube: '', tiktok: '', website: '' }
  const [form, setForm] = useState<{ username: string; full_name: string; bio: string; avatar_url: string } & Record<SocialKind, string>>({
    username: '', full_name: '', bio: '', avatar_url: '', ...EMPTY_LINKS,
  })
  const [postCount, setPostCount] = useState(0)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  // isi form begitu profil selesai dimuat
  useEffect(() => {
    if (!profile) return
    setForm({
      username: profile.username,
      full_name: profile.full_name ?? '',
      bio: profile.bio ?? '',
      avatar_url: profile.avatar_url ?? '',
      discord: profile.discord ?? '',
      github: profile.github ?? '',
      instagram: profile.instagram ?? '',
      youtube: profile.youtube ?? '',
      tiktok: profile.tiktok ?? '',
      website: profile.website ?? '',
    })
  }, [profile])

  // READ: hitung postingan saya (head: true = cuma hitung, nggak ambil isinya)
  useEffect(() => {
    if (!user) return
    supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .then(({ count }) => setPostCount(count ?? 0))
  }, [user])

  // UPDATE
  async function save(e: FormEvent) {
    e.preventDefault()
    setMsg('')
    setErr('')
    const username = form.username.trim().toLowerCase()
    if (!/^[a-z0-9_]{3,20}$/.test(username)) return setErr('Username 3-20 karakter: huruf kecil, angka, underscore.')
    // rapikan + cek tiap tautan; kosong = dihapus (null)
    const links: Record<string, string | null> = {}
    for (const l of SOCIALS) {
      const v = cleanSocial(form[l.kind])
      if (v && !isValidSocial(l.kind, v)) return setErr(`${l.label} tidak valid. Isi ${l.hint}.`)
      links[l.kind] = v || null
    }
    const { error } = await supabase
      .from('profiles')
      .update({
        ...links,
        username,
        full_name: form.full_name.trim() || null,
        bio: form.bio.trim() || null,
        avatar_url: form.avatar_url.trim() || null,
      })
      .eq('id', user!.id)
    if (error) return setErr(error.code === '23505' ? 'Username sudah dipakai.' : error.message)
    setMsg('Profil disimpan.')
    refreshProfile()
  }

  if (!profile) return <Loader label="Memuat profil..." />
  const name = profile.full_name || profile.username

  return (
    <>
      <section className="card row profile-head">
        <Avatar name={name} url={profile.avatar_url} size={72} />
        <div>
          <h1>{name}</h1>
          <div className="muted small">@{profile.username} · {user!.email}</div>
          <div className="muted small">
            {postCount} postingan · bergabung {new Date(profile.created_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
          </div>
        </div>
      </section>

      <form className="card" onSubmit={save}>
        <h2>Ubah profil</h2>
        <label>Nama lengkap<input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></label>
        <label>Username<input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></label>
        <label>Bio<textarea maxLength={200} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
        <label>URL foto profil<input value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} placeholder="https://..." /></label>
        <h3>Tautan sosial</h3>
        <p className="muted small">Opsional. Muncul di profil kamu sebagai tombol biru.</p>
        {SOCIALS.map((l) => (
          <label key={l.kind}>{l.label}<input value={form[l.kind]} onChange={(e) => setForm({ ...form, [l.kind]: e.target.value })} placeholder={l.hint} maxLength={200} /></label>
        ))}
        {err && <p className="err">{err}</p>}
        {msg && <p className="ok">{msg}</p>}
        <button className="btn">Simpan</button>
      </form>
    </>
  )
}