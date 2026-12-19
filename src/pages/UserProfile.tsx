import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase, POST_SELECT, type PostRow, type Profile } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import PostCard from '../components/PostCard'
import LoginPrompt from '../components/LoginPrompt'

// Halaman PUBLIK /u/:username = profil orang lain (informasi + postingannya)
export default function UserProfile() {
  const { username = '' } = useParams() // :username diambil dari alamat
  const { user } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [posts, setPosts] = useState<PostRow[]>([])
  const [status, setStatus] = useState<'loading' | 'ok' | 'missing'>('loading')
  const [err, setErr] = useState('')
  const [prompt, setPrompt] = useState('')

  const load = useCallback(async () => {
    const { data: p } = await supabase.from('profiles').select('*').eq('username', username.toLowerCase()).maybeSingle()
    if (!p) return setStatus('missing')
    setProfile(p)
    const { data, error } = await supabase
      .from('posts')
      .select(POST_SELECT)
      .eq('user_id', p.id)
      .order('created_at', { ascending: false })
    if (error) setErr(error.message)
    else setPosts((data ?? []) as unknown as PostRow[])
    setStatus('ok')
  }, [username])

  useEffect(() => {
    setStatus('loading')
    load()
  }, [load])

  if (status === 'loading') return <p className="center muted">Memuat profil...</p>
  if (status === 'missing' || !profile)
    return (
      <section className="card center">
        <h2>Pengguna tidak ditemukan</h2>
        <Link to="/">Kembali ke beranda</Link>
      </section>
    )

  const name = profile.full_name || profile.username
  const mine = user?.id === profile.id

  return (
    <>
      <section className="card">
        <div className="row profile-head">
          <Avatar name={name} url={profile.avatar_url} size={72} />
          <div>
            <h1>{name}</h1>
            <div className="muted small">@{profile.username}</div>
            <div className="muted small">
              {posts.length} postingan · bergabung {new Date(profile.created_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
            </div>
          </div>
        </div>
        {profile.bio && <p className="content">{profile.bio}</p>}
        {mine && <div><Link className="btn ghost" to="/profile">Ubah profil</Link></div>}
      </section>

      {err && <p className="err">{err}</p>}
      {posts.length === 0 && <p className="center muted">Belum ada postingan.</p>}
      {posts.map((p) => (
        <PostCard key={p.id} post={p} meId={user?.id ?? null} onChanged={load} onError={setErr} onNeedLogin={setPrompt} />
      ))}

      {prompt && <LoginPrompt action={prompt} onClose={() => setPrompt('')} />}
    </>
  )
}