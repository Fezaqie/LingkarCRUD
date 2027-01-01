import Loader from '../components/Loader'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase, POST_SELECT, type PostRow } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { isHttpUrl } from '../lib/format'
import MediaPicker from '../components/MediaPicker'
import PostCard from '../components/PostCard'
import LoginPrompt from '../components/LoginPrompt'
import { useMeta } from '../lib/useMeta'

// Halaman PUBLIK: tamu boleh lihat-lihat. Yang butuh akun cuma posting, like, dan komentar.
export default function Home() {
  const { user, profile } = useAuth()
  useMeta({ path: '/' }) // judul + deskripsi bawaan situs
  const [posts, setPosts] = useState<PostRow[]>([])
  const [text, setText] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false) // true selama foto/video sedang diunggah
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [prompt, setPrompt] = useState('') // isi = aksi yang ditolak ("menyukai postingan", dst). Kosong = jendela tertutup

  // READ
  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('posts')
      .select(POST_SELECT)
      .order('created_at', { ascending: false })
      .limit(50)
    if (error) setErr(error.message)
    else setPosts((data ?? []) as unknown as PostRow[])
    setLoading(false)
  }, [])
  useEffect(() => {
    load()
  }, [load])

  // CREATE
  async function create(e: FormEvent) {
    e.preventDefault()
    const content = text.trim()
    if (uploading) return
    const img = imageUrl.trim()
    if (!content && !img) return // harus ada teks ATAU gambar
    if (img && !isHttpUrl(img)) return setErr('Link gambar harus diawali http:// atau https://')
    const { error } = await supabase.from('posts').insert({ content, image_url: img || null })
    if (error) return setErr(error.message)
    setText('')
    setImageUrl('')
    setErr('')
    load()
  }

  return (
    <>
      <h1 className="sr-only">Lingkar — beranda</h1>
      {user ? (
        <form className="card" onSubmit={create}>
          <textarea
            placeholder={`Apa yang lagi kamu pikirkan, ${profile?.full_name || profile?.username || ''}?`}
            value={text}
            maxLength={20000}
            onChange={(e) => setText(e.target.value)}
          />
          <MediaPicker value={imageUrl} onChange={setImageUrl} onError={setErr} onBusy={setUploading}>
            <input
              type="url"
              className="justify-self-stretch"
              placeholder="Atau tempel link gambar / GIF / video (opsional)"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
          </MediaPicker>
          <div className="row between">
            <span className="muted small">{text.length}/20000</span>
            <button className="btn" disabled={uploading || (!text.trim() && !imageUrl.trim())}>Posting</button>
          </div>
        </form>
      ) : (
        <section className="card">
          <strong>Gabung Lingkar</strong>
          <p className="muted small">Lihat-lihat boleh tanpa akun. Masuk untuk posting, menyukai, dan berkomentar.</p>
          <div className="row">
            <Link className="btn" to="/register">Daftar</Link>
            <Link className="btn ghost" to="/login">Masuk</Link>
          </div>
        </section>
      )}

      {err && <p className="err">{err}</p>}
      {loading && <Loader />}
      {!loading && posts.length === 0 && <p className="center muted">Belum ada postingan. Jadi yang pertama!</p>}

      {posts.map((p) => (
        <PostCard key={p.id} post={p} meId={user?.id ?? null} onChanged={load} onError={setErr} onNeedLogin={setPrompt} />
      ))}

      {prompt && <LoginPrompt action={prompt} onClose={() => setPrompt('')} />}
    </>
  )
}