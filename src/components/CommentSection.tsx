import Loader from './Loader'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase, type CommentRow } from '../lib/supabase'
import { timeAgo } from '../lib/format'
import Avatar from './Avatar'
import ExpandableText from './ExpandableText'

type Props = {
  postId: number
  meId: string | null
  onChanged: () => void // kabari induk supaya angka jumlah komentar ikut diperbarui
  onNeedLogin: (action: string) => void
}

export default function CommentSection({ postId, meId, onChanged, onNeedLogin }: Props) {
  const [items, setItems] = useState<CommentRow[]>([])
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)

  // READ
  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('comments')
      .select('id, content, created_at, user_id, profiles!comments_user_id_fkey(username, full_name, avatar_url)')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
    if (error) setErr(error.message)
    else setItems((data ?? []) as unknown as CommentRow[])
    setLoading(false)
  }, [postId])
  useEffect(() => {
    load()
  }, [load])

  // CREATE
  async function add(e: FormEvent) {
    e.preventDefault()
    if (!meId) return onNeedLogin('berkomentar')
    const content = text.trim()
    if (!content) return
    const { error } = await supabase.from('comments').insert({ post_id: postId, content })
    if (error) return setErr(error.message)
    setText('')
    setErr('')
    load()
    onChanged()
  }

  // DELETE
  async function remove(id: number) {
    if (!confirm('Hapus komentar ini?')) return
    const { error } = await supabase.from('comments').delete().eq('id', id)
    if (error) return setErr(error.message)
    load()
    onChanged()
  }

  return (
    <div className="comments">
      {loading && <Loader label="Memuat komentar..." />}
      {!loading && items.length === 0 && <p className="muted small">Belum ada komentar.</p>}

      {items.map((c) => {
        const name = c.profiles?.full_name || c.profiles?.username || 'Pengguna'
        return (
          <div className="comment" key={c.id}>
            <Avatar name={name} url={c.profiles?.avatar_url} size={30} />
            <div className="bubble">
              <div className="small">
                {c.profiles ? <Link className="name-link" to={`/u/${c.profiles.username}`}>{name}</Link> : <strong>{name}</strong>}
                <span className="muted"> · {timeAgo(c.created_at)}</span>
              </div>
              <ExpandableText text={c.content} limit={150} maxLines={4} />
              {meId === c.user_id && (
                <button className="link-btn danger" onClick={() => remove(c.id)}>Hapus</button>
              )}
            </div>
          </div>
        )
      })}

      {err && <p className="err">{err}</p>}
      <form className="comment-form" onSubmit={add}>
        <input
          placeholder="Tulis komentar..."
          maxLength={300}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => !meId && onNeedLogin('berkomentar')}
        />
        <button className="btn">Kirim</button>
      </form>
    </div>
  )
}