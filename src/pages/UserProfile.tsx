import Loader from '../components/Loader'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  supabase, POST_SELECT, fetchFollowers, fetchFollowing, fetchFollowCounts,
  type PostRow, type Profile, type PersonLite,
} from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useFollow } from '../context/FollowContext'
import Avatar from '../components/Avatar'
import PostCard from '../components/PostCard'
import LoginPrompt from '../components/LoginPrompt'
import FollowButton from '../components/FollowButton'
import { ChatIcon } from '../components/ChatBell'
import { errText, startConversation } from '../lib/chat'
import PeopleList from '../components/PeopleList'
import SocialLinks from '../components/SocialLinks'
import { useMeta } from '../lib/useMeta'
import { excerpt } from '../lib/seo'

type Tab = 'posts' | 'followers' | 'following'

// Halaman PUBLIK /u/:username = profil orang lain (informasi + postingannya)
export default function UserProfile() {
  const { username = '' } = useParams() // :username diambil dari alamat
  const { user } = useAuth()
  const { followerIds, followingIds, version } = useFollow()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [posts, setPosts] = useState<PostRow[]>([])
  const [status, setStatus] = useState<'loading' | 'ok' | 'missing'>('loading')
  const [err, setErr] = useState('')
  const [prompt, setPrompt] = useState('')
  const navigate = useNavigate()
  const [opening, setOpening] = useState(false)
  const [tab, setTab] = useState<Tab>('posts')
  const [counts, setCounts] = useState({ followers: 0, following: 0 })
  const [people, setPeople] = useState<PersonLite[]>([])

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
    setTab('posts') // pindah ke profil orang lain -> mulai dari tab Postingan
    load()
  }, [load])

  // angka pengikut / mengikuti; dihitung ulang tiap ada follow/unfollow (version berubah)
  useEffect(() => {
    if (!profile) return
    fetchFollowCounts(profile.id).then(setCounts)
  }, [profile?.id, version])

  // isi daftar pengikut / mengikuti, hanya saat tab-nya dibuka
  useEffect(() => {
    if (!profile || tab === 'posts') return
    const ambil = tab === 'followers' ? fetchFollowers : fetchFollowing
    ambil(profile.id).then(({ data, error }) => {
      if (error) return setErr(error.message)
      setPeople(data.map((r) => r.profiles).filter((p): p is PersonLite => p !== null))
    })
  }, [tab, profile?.id, version])

  const nama = profile ? profile.full_name || profile.username : ''
  useMeta(
    profile
      ? {
          title: `${nama} (@${profile.username}) — Lingkar`,
          description: excerpt(profile.bio ?? '', 155) || `Lihat profil dan postingan ${nama} di Lingkar.`,
          path: `/u/${profile.username}`,
          image: profile.avatar_url && /^https?:\/\//i.test(profile.avatar_url) ? profile.avatar_url : undefined,
          type: 'profile',
        }
      : { title: status === 'missing' ? 'Tidak ditemukan — Lingkar' : 'Memuat… — Lingkar', path: `/u/${username}`, noindex: status === 'missing' },
  )

  if (status === 'loading') return <Loader label="Memuat profil..." />
  if (status === 'missing' || !profile)
    return (
      <section className="card center">
        <h2>Pengguna tidak ditemukan</h2>
        <Link to="/">Kembali ke beranda</Link>
      </section>
    )

  const name = profile.full_name || profile.username
  const mine = user?.id === profile.id
  // tombol "Kirim pesan": buat (atau buka) ruang obrolan lalu pindah ke sana. Tamu diminta login dulu.
  async function openChat() {
    if (!user) return setPrompt('mengirim pesan')
    if (!profile) return
    setOpening(true)
    try {
      navigate(`/messages/${await startConversation(profile.id)}`)
    } catch (e) {
      setErr(errText(e, 'Gagal membuka chat'))
    }
    setOpening(false)
  }

  return (
    <>
      <section className="card">
        <div className="row profile-head">
          <Avatar name={name} url={profile.avatar_url} size={72} />
          <div>
            <h1>{name}</h1>
            <div className="muted small">@{profile.username}</div>
            <div className="muted small">
              bergabung {new Date(profile.created_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
            </div>
            {!mine && followerIds.has(profile.id) && (
              <div className="muted small">{followingIds.has(profile.id) ? 'Saling mengikuti' : 'Mengikuti kamu'}</div>
            )}
          </div>
          <div className="push-right row">
            {!mine && (
              <button type="button" className="msg-btn" onClick={openChat} disabled={opening}>
                <ChatIcon size={16} /> {opening ? 'Membuka…' : 'Kirim pesan'}
              </button>
            )}
            <FollowButton targetId={profile.id} onNeedLogin={setPrompt} onError={setErr} />
          </div>
        </div>
        {profile.bio && <p className="content">{profile.bio}</p>}
        <SocialLinks profile={profile} />
        {mine && <div><Link className="btn ghost" to="/profile">Ubah profil</Link></div>}
      </section>

      <div className="tabs">
        <button className={tab === 'posts' ? 'tab on' : 'tab'} onClick={() => setTab('posts')}>
          <b>{posts.length}</b> Postingan
        </button>
        <button className={tab === 'followers' ? 'tab on' : 'tab'} onClick={() => setTab('followers')}>
          <b>{counts.followers}</b> Pengikut
        </button>
        <button className={tab === 'following' ? 'tab on' : 'tab'} onClick={() => setTab('following')}>
          <b>{counts.following}</b> Mengikuti
        </button>
      </div>

      {err && <p className="err">{err}</p>}

      {tab === 'posts' && (
        <>
          {posts.length === 0 && <p className="center muted">Belum ada postingan.</p>}
          {posts.map((p) => (
            <PostCard key={p.id} post={p} meId={user?.id ?? null} onChanged={load} onError={setErr} onNeedLogin={setPrompt} />
          ))}
        </>
      )}
      {tab === 'followers' && (
        <PeopleList people={people} empty="Belum ada pengikut." onNeedLogin={setPrompt} onError={setErr} />
      )}
      {tab === 'following' && (
        <PeopleList people={people} empty="Belum mengikuti siapa pun." onNeedLogin={setPrompt} onError={setErr} />
      )}

      {prompt && <LoginPrompt action={prompt} onClose={() => setPrompt('')} />}
    </>
  )
}