import Loader from '../Loader'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

type L = { id: number; admin_id: string; action: string; target_user: string | null; target_post: number | null; detail: Record<string, unknown> | null; created_at: string }

const LABEL: Record<string, string> = {
  warn: 'Peringatan',
  ban: 'Blokir',
  unban: 'Cabut blokir',
  edit_profile: 'Edit profil',
  delete_user: 'Hapus akun',
  edit_post: 'Edit postingan',
  delete_post: 'Hapus postingan',
  set_visibility: 'Ubah privasi postingan',
}

function summary(d: Record<string, unknown> | null): string {
  if (!d) return ''
  const parts: string[] = []
  if (typeof d.days === 'number') parts.push(`${d.days} hari`)
  if (typeof d.visibility === 'string') parts.push(d.visibility === 'private' ? 'jadi privat' : 'jadi publik')
  if (typeof d.username === 'string') parts.push(`@${d.username}`)
  if (typeof d.reason === 'string') parts.push(`"${d.reason}"`)
  if (typeof d.before === 'string') parts.push(`isi sebelumnya: "${d.before.slice(0, 120)}${d.before.length > 120 ? '…' : ''}"`)
  return parts.join(' · ')
}

export default function AdminLog() {
  const [rows, setRows] = useState<L[]>([])
  const [names, setNames] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  useEffect(() => {
    ;(async () => {
      const { data, error } = await supabase.from('admin_log').select('id, admin_id, action, target_user, target_post, detail, created_at').order('created_at', { ascending: false }).limit(60)
      if (error) {
        setErr(error.message)
        setLoading(false)
        return
      }
      const list = (data ?? []) as unknown as L[]
      setRows(list)
      const ids = [...new Set(list.flatMap((r) => [r.admin_id, r.target_user]).filter((x): x is string => !!x))]
      if (ids.length) {
        const { data: ps } = await supabase.from('profiles').select('id, username').in('id', ids)
        const m: Record<string, string> = {}
        for (const p of (ps ?? []) as unknown as { id: string; username: string }[]) m[p.id] = p.username
        setNames(m)
      }
      setLoading(false)
    })()
  }, [])

  const who = (id: string | null) => (id ? (names[id] ? `@${names[id]}` : `akun terhapus (${id.slice(0, 8)})`) : '')

  return (
    <div className="admin-col">
      {err && <p className="err">{err}</p>}
      {loading && <Loader />}
      {!loading && rows.length === 0 && !err && <p className="muted center">Belum ada aksi admin.</p>}
      {rows.map((r) => (
        <div key={r.id} className="admin-item">
          <div>
            <b>{LABEL[r.action] ?? r.action}</b>
            {r.target_user && <> → {who(r.target_user)}</>}
            {r.target_post && <> · postingan #{r.target_post}</>}
          </div>
          {summary(r.detail) && <div className="muted small admin-snippet">{summary(r.detail)}</div>}
          <div className="muted small">oleh {who(r.admin_id)} · {new Date(r.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</div>
        </div>
      ))}
    </div>
  )
}
