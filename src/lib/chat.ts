import { supabase, type PersonLite } from './supabase'

// Semua pembicaraan dengan database chat ada di file ini; halaman cuma memanggil fungsi-fungsinya.
export const MAX_LEN = 2000 // sama dengan batas di supabase/chat.sql

export type Message = {
  id: number
  conversation_id: number
  sender_id: string
  content: string
  created_at: string
  read_at: string | null // kosong = belum dibaca lawan bicara
  deleted_at: string | null // terisi = pengirim menghapus untuk semua orang
  hidden_by: string[] // id pengguna yang menghapus pesan ini "untuk saya"
}
export const DELETED_TEXT = 'Pesan ini telah dihapus' // sama dengan isi yang ditulis delete_message_for_all di database
export type InboxRow = {
  conversation_id: number
  other_id: string
  username: string
  full_name: string | null
  avatar_url: string | null
  last_content: string
  last_at: string
  last_sender: string
  unread: number
  i_blocked: boolean
}
export type ThreadInfo = {
  id: number
  other: PersonLite
  clearedAt: string | null // pesan lebih lama dari ini sudah "dibersihkan" untukku
  iBlocked: boolean // aku memblokir dia
  blocked: boolean // ada blokir (arah mana pun): kirim pesan dimatikan
}

const MSG_COLS = 'id, conversation_id, sender_id, content, created_at, read_at, deleted_at, hidden_by'
export const errText = (e: unknown, fallback = 'Terjadi kesalahan') => (e instanceof Error ? e.message : fallback)

// ---------- jam dan tanggal ----------
const p2 = (n: number) => String(n).padStart(2, '0')
export const clock = (iso: string) => {
  const d = new Date(iso)
  return `${p2(d.getHours())}:${p2(d.getMinutes())}`
}
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()
export function dayLabel(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  if (sameDay(d, now)) return 'Hari ini'
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (sameDay(d, yesterday)) return 'Kemarin'
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}
// waktu di kotak masuk: hari ini = jam, kemarin = "Kemarin", sisanya tanggal singkat
export function inboxTime(iso: string) {
  const label = dayLabel(iso)
  if (label === 'Hari ini') return clock(iso)
  if (label === 'Kemarin') return label
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

// gabung pesan lama + baru tanpa dobel (kunci = id), urut dari yang terlama
export function mergeMsgs(cur: Message[], incoming: Message[]) {
  const byId = new Map(cur.map((m) => [m.id, m]))
  incoming.forEach((m) => byId.set(m.id, m))
  return [...byId.values()].sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id - b.id))
}

// ---------- tombol "Kirim pesan" ----------
export async function startConversation(otherId: string): Promise<number> {
  const { data, error } = await supabase.rpc('start_conversation', { other: otherId })
  if (error) throw new Error(error.message)
  return data as number
}

// ---------- kotak masuk ----------
export async function fetchInbox(): Promise<InboxRow[]> {
  const { data, error } = await supabase.rpc('chat_inbox')
  if (error) throw new Error(error.message)
  return (data ?? []) as InboxRow[]
}

export async function fetchUnreadCount(me: string): Promise<number> {
  const { count } = await supabase
    .from('messages')
    .select('id', { count: 'exact', head: true }) // head: true = cuma hitung
    .neq('sender_id', me)
    .is('read_at', null)
  return count ?? 0
}

// ---------- satu percakapan ----------
export async function fetchThread(cid: number, me: string): Promise<ThreadInfo | null> {
  const person = 'id, username, full_name, avatar_url'
  const { data, error } = await supabase
    .from('conversations')
    .select(`id, user_a, user_b, a:profiles!conversations_user_a_fkey(${person}), b:profiles!conversations_user_b_fkey(${person})`)
    .eq('id', cid)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  const row = data as unknown as { user_a: string; a: PersonLite | null; b: PersonLite | null }
  const other = row.user_a === me ? row.b : row.a
  if (!other) return null
  const [state, mine, any] = await Promise.all([
    supabase.from('conversation_state').select('cleared_at').eq('conversation_id', cid).eq('user_id', me).maybeSingle(),
    supabase.from('blocks').select('blocked_id').eq('blocker_id', me).eq('blocked_id', other.id).maybeSingle(),
    supabase.rpc('chat_blocked', { cid }),
  ])
  return {
    id: cid,
    other,
    clearedAt: (state.data as { cleared_at: string } | null)?.cleared_at ?? null,
    iBlocked: Boolean(mine.data),
    blocked: Boolean(any.data),
  }
}

export async function fetchMessages(cid: number, clearedAt: string | null, me: string, limit = 200): Promise<Message[]> {
  let q = supabase.from('messages').select(MSG_COLS).eq('conversation_id', cid).not('hidden_by', 'cs', `{${me}}`) // buang yang kuhapus "untuk saya"
  if (clearedAt) q = q.gt('created_at', clearedAt)
  const { data, error } = await q.order('created_at', { ascending: false }).order('id', { ascending: false }).limit(limit)
  if (error) throw new Error(error.message)
  return ((data ?? []) as Message[]).reverse() // diambil terbaru dulu, ditampilkan dari terlama
}

export async function sendMessage(cid: number, content: string): Promise<Message> {
  const { data, error } = await supabase.from('messages').insert({ conversation_id: cid, content }).select(MSG_COLS).single()
  if (error) throw new Error(error.message)
  return data as Message
}

// tandai semua pesan dari lawan sebagai dibaca
export async function markRead(cid: number, me: string) {
  await supabase.from('messages').update({ read_at: new Date().toISOString() }).eq('conversation_id', cid).neq('sender_id', me).is('read_at', null)
}

// hapus untuk saya: pesan cuma hilang dari layarku
export async function hideMessage(mid: number) {
  const { error } = await supabase.rpc('hide_message', { mid })
  if (error) throw new Error(error.message)
}
// hapus untuk semua: hanya pengirim; isi diganti keterangan di database
export async function deleteForAll(mid: number) {
  const { error } = await supabase.rpc('delete_message_for_all', { mid })
  if (error) throw new Error(error.message)
}

export async function clearChat(cid: number) {
  const { error } = await supabase.rpc('clear_chat', { cid })
  if (error) throw new Error(error.message)
}

export async function blockUser(otherId: string) {
  const { error } = await supabase.from('blocks').insert({ blocked_id: otherId })
  if (error && error.code !== '23505') throw new Error(error.message) // 23505 = sudah diblokir, abaikan
}
export async function unblockUser(me: string, otherId: string) {
  const { error } = await supabase.from('blocks').delete().eq('blocker_id', me).eq('blocked_id', otherId)
  if (error) throw new Error(error.message)
}
