import Loader from '../Loader'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { CUSTOM_KEY } from '../../lib/reasons'
import { adminBan, adminDeleteUser, adminUnban, adminUpdateProfile, adminWarn } from '../../lib/adminApi'
import Avatar from '../Avatar'
import ReasonPicker, { type ReasonValue } from './ReasonPicker'

type U = { id: string; username: string; full_name: string | null; bio: string | null; avatar_url: string | null; created_at: string }
type Mode = 'edit' | 'warn' | 'ban' | 'delete'
type BanInfo = { reason: string; banned_until: string }

const fmt = (iso: string) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

export default function AdminUsers({ onShowPosts }: { onShowPosts: (u: { id: string; username: string }) => void }) {
  const { user: me } = useAuth()
  const [q, setQ] = useState('')
  const [rows, setRows] = useState<U[]>([])
  const [bans, setBans] = useState<Record<string, BanInfo>>({})
  const [warnCount, setWarnCount] = useState<Record<string, number>>({})
  const [admins, setAdmins] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState<{ id: string; mode: Mode } | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [notice, setNotice] = useState('')
  // isi form
  const [edit, setEdit] = useState({ username: '', full_name: '', bio: '', avatar_url: '' })
  const [reason, setReason] = useState<ReasonValue>({ key: CUSTOM_KEY, text: '' })
  const [days, setDays] = useState(7)
  const [confirmName, setConfirmName] = useState('')

  const load = useCallback(async (term: string) => {
    setLoading(true)
    setErr('')
    let query = supabase.from('profiles').select('id, username, full_name, bio, avatar_url, created_at').order('created_at', { ascending: false }).limit(30)
    // buang karakter yang bisa merusak filter pencarian
    const t = term.trim().replace(/^@/, '').replace(/[^\p{L}\p{N}_ .-]/gu, '')
    if (t) query = query.or(`username.ilike.%${t}%,full_name.ilike.%${t}%`)
    const { data, error } = await query
    if (error) {
      setErr(error.message)
      setLoading(false)
      return
    }
    const list = (data ?? []) as unknown as U[]
    setRows(list)
    const ids = list.map((u) => u.id)
    if (ids.length) {
      const [b, w, a] = await Promise.all([
        supabase.from('user_bans').select('user_id, reason, banned_until').is('lifted_at', null).gt('banned_until', new Date().toISOString()).in('user_id', ids),
        supabase.from('warnings').select('user_id').in('user_id', ids),
        supabase.from('admins').select('user_id').in('user_id', ids),
      ])
      const banMap: Record<string, BanInfo> = {}
      for (const r of (b.data ?? []) as unknown as (BanInfo & { user_id: string })[]) banMap[r.user_id] = r
      const wc: Record<string, number> = {}
      for (const r of (w.data ?? []) as unknown as { user_id: string }[]) wc[r.user_id] = (wc[r.user_id] ?? 0) + 1
      setBans(banMap)
      setWarnCount(wc)
      setAdmins(new Set(((a.data ?? []) as unknown as { user_id: string }[]).map((r) => r.user_id)))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load('')
  }, [load])

  function toggle(u: U, mode: Mode) {
    setErr('')
    setNotice('')
    if (open && open.id === u.id && open.mode === mode) return setOpen(null)
    setOpen({ id: u.id, mode })
    if (mode === 'edit') setEdit({ username: u.username, full_name: u.full_name ?? '', bio: u.bio ?? '', avatar_url: u.avatar_url ?? '' })
    if (mode === 'warn' || mode === 'ban') setReason({ key: CUSTOM_KEY, text: '' })
    if (mode === 'ban') setDays(7)
    if (mode === 'delete') setConfirmName('')
  }

  async function run(job: () => Promise<string>, okMsg: string) {
    setBusy(true)
    setErr('')
    setNotice('')
    const e = await job()
    setBusy(false)
    if (e) return setErr(e)
    setNotice(okMsg)
    setOpen(null)
    load(q)
  }

  async function unban(u: U) {
    if (!window.confirm(`Cabut blokir @${u.username}?`)) return
    run(() => adminUnban(u.id), `Blokir @${u.username} dicabut.`)
  }

  // fungsi biasa (BUKAN komponen), supaya kotak isian tidak dibuat ulang tiap ketikan dan kehilangan fokus
  function renderForm(u: U) {
    if (!open || open.id !== u.id) return null
    if (open.mode === 'edit')
      return (
        <form className="admin-form" onSubmit={(e: FormEvent) => { e.preventDefault(); run(() => adminUpdateProfile(u.id, edit), `Profil @${u.username} diperbarui.`) }}>
          <label>Username (huruf kecil, angka, _ ; 3-20 karakter)
            <input value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} pattern="[a-z0-9_]{3,20}" required />
          </label>
          <label>Nama
            <input value={edit.full_name} onChange={(e) => setEdit({ ...edit, full_name: e.target.value })} maxLength={60} />
          </label>
          <label>Bio
            <textarea value={edit.bio} onChange={(e) => setEdit({ ...edit, bio: e.target.value })} maxLength={200} />
          </label>
          <label>Link foto profil
            <input value={edit.avatar_url} onChange={(e) => setEdit({ ...edit, avatar_url: e.target.value })} placeholder="https://..." />
          </label>
          <div className="admin-actions"><button className="btn sm" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan profil'}</button></div>
        </form>
      )
    if (open.mode === 'warn')
      return (
        <form className="admin-form" onSubmit={(e: FormEvent) => {
          e.preventDefault()
          if (!reason.text.trim()) return setErr('Alasan wajib diisi.')
          run(() => adminWarn(u.id, reason.text, reason.key === CUSTOM_KEY ? null : reason.key), `Peringatan terkirim ke @${u.username}.`)
        }}>
          <ReasonPicker value={reason} onChange={setReason} />
          <p className="muted small">Pengguna akan melihat jendela peringatan ini di layarnya sampai dia menekan "Saya mengerti".</p>
          <div className="admin-actions"><button className="btn sm" disabled={busy}>{busy ? 'Mengirim...' : 'Kirim peringatan'}</button></div>
        </form>
      )
    if (open.mode === 'ban')
      return (
        <form className="admin-form" onSubmit={(e: FormEvent) => {
          e.preventDefault()
          if (!reason.text.trim()) return setErr('Alasan wajib diisi.')
          if (!Number.isInteger(days) || days < 1 || days > 30) return setErr('Lama blokir harus 1 sampai 30 hari.')
          run(() => adminBan(u.id, days, reason.text), `@${u.username} diblokir ${days} hari.`)
        }}>
          <label>Lama blokir (hari, 1-30)
            <input type="number" min={1} max={30} value={days} onChange={(e) => setDays(Number(e.target.value))} required />
          </label>
          <div className="admin-actions">
            {[1, 3, 7, 14, 30].map((d) => (
              <button key={d} type="button" className={days === d ? 'btn sm' : 'btn ghost sm'} onClick={() => setDays(d)}>{d} hari</button>
            ))}
          </div>
          <ReasonPicker value={reason} onChange={setReason} />
          <p className="muted small">Selama diblokir, akun tidak bisa memposting, berkomentar, menyukai, atau mengikuti. Masih bisa membaca.</p>
          <div className="admin-actions"><button className="btn sm" disabled={busy}>{busy ? 'Memproses...' : `Blokir ${days} hari`}</button></div>
        </form>
      )
    return (
      <form className="admin-form" onSubmit={(e: FormEvent) => {
        e.preventDefault()
        if (confirmName !== u.username) return setErr('Username yang diketik tidak cocok.')
        run(() => adminDeleteUser(u.id), `Akun @${u.username} dan seluruh isinya dihapus.`)
      }}>
        <p className="err">Menghapus akun @{u.username} akan menghapus PERMANEN profil, semua postingan, komentar, like, dan follow miliknya. Tidak bisa dibatalkan.</p>
        <label>Ketik <b>{u.username}</b> untuk konfirmasi
          <input value={confirmName} onChange={(e) => setConfirmName(e.target.value)} autoComplete="off" />
        </label>
        <div className="admin-actions"><button className="btn ghost danger sm" disabled={busy || confirmName !== u.username}>{busy ? 'Menghapus...' : 'Hapus akun permanen'}</button></div>
      </form>
    )
  }

  return (
    <div className="admin-col">
      <form className="admin-search" onSubmit={(e: FormEvent) => { e.preventDefault(); load(q) }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari username atau nama" maxLength={40} />
        <button className="btn sm">Cari</button>
      </form>
      {notice && <p className="ok">{notice}</p>}
      {err && <p className="err">{err}</p>}
      {loading && <Loader />}
      {!loading && rows.length === 0 && <p className="muted center">Tidak ada pengguna.</p>}
      {rows.map((u) => {
        const isAdmin = admins.has(u.id)
        const isMe = u.id === me?.id
        const ban = bans[u.id]
        return (
          <div key={u.id} className="admin-item">
            <div className="admin-head">
              <Avatar name={u.full_name || u.username} url={u.avatar_url} size={40} />
              <div className="grow">
                <div><b>{u.full_name || u.username}</b> <span className="muted">@{u.username}</span></div>
                <div className="admin-badges">
                  {isAdmin && <span className="badge">Admin</span>}
                  {ban && <span className="badge bad">Diblokir sampai {fmt(ban.banned_until)}</span>}
                  {(warnCount[u.id] ?? 0) > 0 && <span className="badge warn">{warnCount[u.id]} peringatan</span>}
                  <span className="muted small">Bergabung {new Date(u.created_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })}</span>
                </div>
                {ban && <div className="muted small">Alasan blokir: {ban.reason}</div>}
              </div>
            </div>
            <div className="admin-actions">
              <Link className="btn ghost sm" to={`/u/${u.username}`}>Lihat profil</Link>
              <button className="btn ghost sm" onClick={() => onShowPosts({ id: u.id, username: u.username })}>Postingannya</button>
              <button className="btn ghost sm" onClick={() => toggle(u, 'edit')}>Edit profil</button>
              {!isAdmin && !isMe && <button className="btn ghost sm" onClick={() => toggle(u, 'warn')}>Peringatkan</button>}
              {!isAdmin && !isMe && !ban && <button className="btn ghost sm" onClick={() => toggle(u, 'ban')}>Blokir</button>}
              {!isAdmin && !isMe && ban && <button className="btn ghost sm" onClick={() => unban(u)}>Cabut blokir</button>}
              {!isAdmin && !isMe && <button className="btn ghost danger sm" onClick={() => toggle(u, 'delete')}>Hapus akun</button>}
            </div>
            {renderForm(u)}
          </div>
        )
      })}
    </div>
  )
}
