import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, fetchFullContent, type PostRow } from '../lib/supabase'
import { isHttpUrl, timeAgo } from '../lib/format'
import { isVideoUrl } from '../lib/media'
import '../upload.css'
import Avatar from './Avatar'
import CommentSection from './CommentSection'
import ExpandableText from './ExpandableText'
import FollowButton from './FollowButton'
import VideoPlayer from './VideoPlayer'
import { CommentIcon, HeartIcon, ShareIcon } from './Icons'

type Props = {
  post: PostRow
  meId: string | null // null = tamu (belum login)
  onChanged: () => void
  onError: (m: string) => void
  onNeedLogin: (action: string) => void
  defaultShowComments?: boolean // true di halaman /post/:id supaya komentar langsung terbuka
}

export default function PostCard({ post, meId, onChanged, onError, onNeedLogin, defaultShowComments = false }: Props) {
  const mine = !!meId && post.user_id === meId
  const liked = !!meId && post.likes.some((l) => l.user_id === meId)
  const commentCount = post.comments?.[0]?.count ?? 0
  const [editing, setEditing] = useState(false)
  const [showComments, setShowComments] = useState(defaultShowComments)
  const [copied, setCopied] = useState(false)
  const [draft, setDraft] = useState('')
  const [draftImg, setDraftImg] = useState(post.image_url ?? '')
  const name = post.profiles?.full_name || post.profiles?.username || 'Pengguna'

  // CREATE / DELETE pada tabel likes = tombol like on/off
  async function toggleLike() {
    if (!meId) return onNeedLogin('menyukai postingan') // PENJAGA: tamu ditolak halus
    const { error } = liked
      ? await supabase.from('likes').delete().match({ post_id: post.id, user_id: meId })
      : await supabase.from('likes').insert({ post_id: post.id }) // user_id keisi otomatis oleh database
    if (error) onError(error.message)
    else onChanged()
  }

  // salin alamat /post/:id ke clipboard supaya bisa dibagikan
  async function copyLink() {
    const url = `${window.location.origin}/post/${post.id}`
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      window.prompt('Salin link ini:', url) // cadangan kalau browser menolak clipboard
      return
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // masuk mode edit: ambil teks PENUH dulu (feed cuma punya 400 karakter pertama)
  async function startEdit() {
    const full = await fetchFullContent(post.id)
    if (full === null) return onError('Gagal memuat teks lengkap')
    setDraft(full)
    setEditing(true)
  }

  // UPDATE
  async function save() {
    const content = draft.trim()
    const img = draftImg.trim()
    if (!content && !img) return
    if (img && !isHttpUrl(img)) return onError('Link gambar harus diawali http:// atau https://')
    const { error } = await supabase.from('posts').update({ content, image_url: img || null }).eq('id', post.id)
    if (error) return onError(error.message)
    setEditing(false)
    onChanged()
  }

  // DELETE
  async function remove() {
    if (!confirm('Hapus postingan ini?')) return
    const { error } = await supabase.from('posts').delete().eq('id', post.id)
    if (error) onError(error.message)
    else onChanged()
  }

  return (
    <article className="card post">
      <header className="row">
        <Avatar name={name} url={post.profiles?.avatar_url} />
        <div>
          {post.profiles ? (
            <Link className="name-link" to={`/u/${post.profiles.username}`}>{name}</Link>
          ) : (
            <strong>{name}</strong>
          )}
          <div className="muted small">
            @{post.profiles?.username} · <Link className="time-link" to={`/post/${post.id}`}>{timeAgo(post.created_at)}</Link>
            {post.updated_at !== post.created_at && ' · diedit'}
          </div>
        </div>
        {post.profiles && (
          <div className="push-right">
            <FollowButton targetId={post.user_id} onNeedLogin={onNeedLogin} onError={onError} />
          </div>
        )}
      </header>

      {editing ? (
        <>
          <textarea value={draft} maxLength={20000} onChange={(e) => setDraft(e.target.value)} />
          <input type="url" placeholder="Link gambar / GIF / video (kosongkan untuk menghapus)" value={draftImg} onChange={(e) => setDraftImg(e.target.value)} />
          <div className="row">
            <button className="btn" onClick={save}>Simpan</button>
            <button className="btn ghost" onClick={() => { setEditing(false); setDraftImg(post.image_url ?? '') }}>Batal</button>
          </div>
        </>
      ) : post.content_length > 0 ? (
        <ExpandableText
          key={post.updated_at} // teks diedit -> komponen dibuat ulang, status buka/tutup di-reset
          text={post.content_preview}
          totalLength={post.content_length}
          linkTags
          loadFull={async () => {
            const full = await fetchFullContent(post.id)
            if (full === null) onError('Gagal memuat teks lengkap')
            return full
          }}
        />
      ) : null}

      {post.image_url && !editing && <PostImage url={post.image_url} who={name} />}

      <footer className="actions">
        <button className={liked ? 'icon-btn like on' : 'icon-btn like'} onClick={toggleLike} aria-label="Suka">
          <HeartIcon filled={liked} />
          <span>{post.likes.length}</span>
        </button>
        <button className={showComments ? 'icon-btn on' : 'icon-btn'} onClick={() => setShowComments(!showComments)} aria-label="Komentar">
          <CommentIcon />
          <span>{commentCount}</span>
        </button>
        <button className="icon-btn" onClick={copyLink} aria-label="Bagikan (salin link)">
          <ShareIcon />
          {copied && <span className="small">Link tersalin</span>}
        </button>
        {mine && !editing && (
          <div className="push-right row">
            <button className="link-btn" onClick={startEdit}>Edit</button>
            <button className="link-btn danger" onClick={remove}>Hapus</button>
          </div>
        )}
      </footer>

      {showComments && (
        <CommentSection postId={post.id} meId={meId} onChanged={onChanged} onNeedLogin={onNeedLogin} />
      )}
    </article>
  )
}

// Gambar dari situs lain bisa hilang / diblokir, jadi siapkan tampilan cadangan
function PostImage({ url, who }: { url: string; who: string }) {
  const [failed, setFailed] = useState(false)
  if (failed)
    return (
      <p className="muted small">
        Media tidak bisa dimuat. <a href={url} target="_blank" rel="noreferrer noopener">Buka link</a>
      </p>
    )
  if (isVideoUrl(url))
    return <VideoPlayer key={url} src={url} className="w-full" onError={() => setFailed(true)} />
  return (
    <img
      className="post-img"
      src={url}
      alt={`Gambar dari postingan ${who}`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}