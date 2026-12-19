import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase, POST_SELECT, type PostRow } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import PostCard from '../components/PostCard'
import LoginPrompt from '../components/LoginPrompt'

// Halaman PUBLIK /post/:id = satu postingan saja, alamatnya bisa dibagikan
export default function PostPage() {
  const { id = '' } = useParams() // :id diambil dari alamat
  const { user } = useAuth()
  const [post, setPost] = useState<PostRow | null>(null)
  const [status, setStatus] = useState<'loading' | 'ok' | 'missing'>('loading')
  const [err, setErr] = useState('')
  const [prompt, setPrompt] = useState('')

  const load = useCallback(async () => {
    const n = Number(id)
    if (!Number.isInteger(n)) return setStatus('missing') // /post/abc -> tidak ada
    const { data, error } = await supabase.from('posts').select(POST_SELECT).eq('id', n).maybeSingle()
    if (error) setErr(error.message)
    setPost((data as unknown as PostRow | null) ?? null)
    setStatus(data ? 'ok' : 'missing')
  }, [id])

  useEffect(() => {
    setStatus('loading')
    load()
  }, [load])

  if (status === 'loading') return <p className="center muted">Memuat postingan...</p>
  if (status === 'missing' || !post)
    return (
      <section className="card center">
        <h2>Postingan tidak ditemukan</h2>
        <p className="muted">Mungkin sudah dihapus, atau link-nya salah.</p>
        <Link to="/">Kembali ke beranda</Link>
      </section>
    )

  const author = post.profiles

  return (
    <>
      <div className="row between small">
        <Link to="/">← Beranda</Link>
        {author && (
          <span className="muted">
            Postingan dari <Link className="name-link" to={`/u/${author.username}`}>@{author.username}</Link>
          </span>
        )}
      </div>

      {err && <p className="err">{err}</p>}
      <PostCard post={post} meId={user?.id ?? null} onChanged={load} onError={setErr} onNeedLogin={setPrompt} defaultShowComments />

      {prompt && <LoginPrompt action={prompt} onClose={() => setPrompt('')} />}
    </>
  )
}