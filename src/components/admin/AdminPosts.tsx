import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { adminDeletePost, adminSetVisibility, adminUpdatePost } from '../../lib/adminApi'
import { timeAgo } from '../../lib/format'

type P = {
  id: number
  user_id: string
  username: string | null
  full_name: string | null
  content: string
  image_url: string | null
  visibility: 'public' | 'private'
  created_at: string
  updated_at: string
}
type Filter = 'all' | 'public' | 'private'
const PAGE = 20

export default function AdminPosts({ userFilter, onClearUser }: { userFilter: { id: string; username: string } | null; onClearUser: () => void }) {
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('') // kata yang sedang dipakai mencari (setelah tombol Cari ditekan)
  const [filter, setFilter] = useState<Filter>('all')
  const [rows, setRows] = useState<P[]>([])
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [notice, setNotice] = useState('')
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState({ content: '', image_url: '' })
  const uid = userFilter?.id ?? null

  const load = useCallback(async (offset: number) => {
    setLoading(true)
    setErr('')
    const { data, error } = await supabase.rpc('admin_posts', {
      p_q: term || null,
      p_visibility: filter === 'all' ? null : filter,
      p_user: uid,
      p_limit: PAGE,
      p_offset: offset,
    })
    setLoading(false)
    if (error) return setErr(error.message)
    const list = (data ?? []) as unknown as P[]
    setRows((old) => (offset === 0 ? list : [...old, ...list]))
    setMore(list.length === PAGE)
  }, [term, filter, uid])

  useEffect(() => {
    load(0)
  }, [load])

  async function run(job: () => Promise<string>, okMsg: string) {
    setBusy(true)
    setErr('')
    setNotice('')
    const e = await job()
    setBusy(false)
    if (e) return setErr(e)
    setNotice(okMsg)
    setEditId(null)
    load(0)
  }

  function startEdit(p: P) {
    setErr('')
    setNotice('')
    if (editId === p.id) return setEditId(null)
    setEditId(p.id)
    setForm({ content: p.content, image_url: p.image_url ?? '' })
  }

  return (
    <div className="admin-col">
      <form className="admin-search" onSubmit={(e: FormEvent) => { e.preventDefault(); setTerm(q.trim()) }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari isi postingan" maxLength={80} />
        <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} aria-label="Filter privasi">
          <option value="all">Semua</option>
          <option value="public">Publik</option>
          <option value="private">Privat</option>
        </select>
        <button className="btn sm">Cari</button>
      </form>
      {userFilter && (
        <p className="muted small">
          Hanya postingan @{userFilter.username}. <button type="button" className="link-btn" onClick={onClearUser}>Tampilkan semua</button>
        </p>
      )}
      {notice && <p className="ok">{notice}</p>}
      {err && <p className="err">{err}</p>}
      {rows.length === 0 && !loading && <p className="muted center">Tidak ada postingan.</p>}
      {rows.map((p) => (
        <div key={p.id} className="admin-item">
          <div className="admin-head">
            <div className="grow">
              <b>{p.full_name || p.username || 'Pengguna'}</b> <span className="muted">@{p.username ?? '?'}</span>
              <div className="admin-badges">
                <span className={p.visibility === 'private' ? 'badge bad' : 'badge'}>{p.visibility === 'private' ? 'Privat' : 'Publik'}</span>
                <span className="muted small">{timeAgo(p.created_at)}{p.updated_at !== p.created_at ? ' · diedit' : ''} · #{p.id}</span>
              </div>
            </div>
          </div>
          {p.content && <div className="admin-snippet">{p.content.length > 400 ? p.content.slice(0, 400) + '…' : p.content}</div>}
          {p.image_url && (
            <a className="small" href={p.image_url} target="_blank" rel="noopener noreferrer nofollow">Buka gambar ↗</a>
          )}
          <div className="admin-actions">
            {p.visibility === 'public' && <Link className="btn ghost sm" to={`/post/${p.id}`}>Lihat</Link>}
            <button className="btn ghost sm" onClick={() => startEdit(p)}>Edit</button>
            <button
              className="btn ghost sm"
              disabled={busy}
              onClick={() => run(() => adminSetVisibility(p.id, p.visibility === 'public' ? 'private' : 'public'), p.visibility === 'public' ? 'Postingan dijadikan privat.' : 'Postingan dijadikan publik.')}
            >
              {p.visibility === 'public' ? 'Jadikan privat' : 'Jadikan publik'}
            </button>
            <button
              className="btn ghost danger sm"
              disabled={busy}
              onClick={() => {
                if (window.confirm(`Hapus postingan #${p.id} milik @${p.username}? Tidak bisa dibatalkan.`)) run(() => adminDeletePost(p.id), 'Postingan dihapus.')
              }}
            >
              Hapus
            </button>
          </div>
          {editId === p.id && (
            <form className="admin-form" onSubmit={(e: FormEvent) => { e.preventDefault(); run(() => adminUpdatePost(p.id, form.content, form.image_url), 'Postingan diperbarui.') }}>
              <label>Isi postingan
                <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} maxLength={20000} rows={6} />
              </label>
              <label>Link gambar (kosongkan untuk menghapus gambar)
                <input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://..." />
              </label>
              <div className="admin-actions"><button className="btn sm" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan perubahan'}</button></div>
            </form>
          )}
        </div>
      ))}
      {loading && <p className="muted center">Memuat...</p>}
      {more && !loading && <button className="btn ghost" onClick={() => load(rows.length)}>Muat lebih banyak</button>}
    </div>
  )
}
