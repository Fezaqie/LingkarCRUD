import { createClient } from '@supabase/supabase-js'

// import.meta.env = tempat Vite nyimpen isi file .env. Cuma variabel berawalan VITE_ yang kebawa ke browser.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const configured = Boolean(url && key)
// ini satu-satunya "pintu" ke Supabase; semua halaman import dari sini
export const supabase = createClient(url ?? 'http://localhost:54321', key ?? 'belum-diisi')

export type Profile = {
  id: string
  username: string
  full_name: string | null
  bio: string | null
  avatar_url: string | null
  created_at: string
}

export type PostRow = {
  id: number
  content_preview: string // 400 karakter pertama (kolom virtual dari post-preview.sql)
  content_length: number // panjang teks sebenarnya
  image_url: string | null
  created_at: string
  updated_at: string
  user_id: string
  profiles: { username: string; full_name: string | null; avatar_url: string | null } | null
  likes: { user_id: string }[]
  comments: { count: number }[] // hasil dari comments(count)
}

export type CommentRow = {
  id: number
  content: string
  created_at: string
  user_id: string
  profiles: { username: string; full_name: string | null; avatar_url: string | null } | null
}

// satu-satunya tempat query postingan ditulis; dipakai Home dan halaman profil orang lain.
// "profiles!posts_user_id_fkey" wajib eksplisit karena ada beberapa jalur posts -> profiles (via likes, comments).
export const POST_SELECT =
  'id, content_preview, content_length, image_url, created_at, updated_at, user_id, profiles!posts_user_id_fkey(username, full_name, avatar_url), likes(user_id), comments(count)'

// teks penuh satu postingan; dipanggil saat "Lihat selengkapnya" atau "Edit" diklik
export async function fetchFullContent(id: number): Promise<string | null> {
  const { data, error } = await supabase.from('posts').select('content').eq('id', id).single()
  return error ? null : data.content
}

// ================= FOLLOW =================
// 1 baris tabel follows = "follower_id mengikuti following_id"
export type FollowRow = {
  follower_id: string
  following_id: string
  created_at: string
}

// data singkat satu orang (dipakai di daftar pengikut / mengikuti)
export type PersonLite = { id: string; username: string; full_name: string | null; avatar_url: string | null }

// satu baris daftar. `profiles` = ORANG di seberang:
//  - di daftar PENGIKUT milik X, profiles = si pengikut
//  - di daftar MENGIKUTI milik X, profiles = orang yang diikuti X
export type FollowerRow = { created_at: string; profiles: PersonLite | null }
export type FollowingRow = { created_at: string; profiles: PersonLite | null }

// follows punya DUA kunci ke profiles, jadi wajib pilih jalurnya lewat nama foreign key
export const FOLLOWERS_SELECT = 'created_at, profiles!follows_follower_id_fkey(id, username, full_name, avatar_url)'
export const FOLLOWING_SELECT = 'created_at, profiles!follows_following_id_fkey(id, username, full_name, avatar_url)'

// siapa saja yang mengikuti userId (pengikut)
export async function fetchFollowers(userId: string) {
  const { data, error } = await supabase
    .from('follows')
    .select(FOLLOWERS_SELECT)
    .eq('following_id', userId)
    .order('created_at', { ascending: false })
  return { data: (data ?? []) as unknown as FollowerRow[], error }
}

// siapa saja yang diikuti userId (mengikuti)
export async function fetchFollowing(userId: string) {
  const { data, error } = await supabase
    .from('follows')
    .select(FOLLOWING_SELECT)
    .eq('follower_id', userId)
    .order('created_at', { ascending: false })
  return { data: (data ?? []) as unknown as FollowingRow[], error }
}

// jumlah saja (head: true = jangan kirim isinya, cukup hitung)
export async function fetchFollowCounts(userId: string) {
  const [a, b] = await Promise.all([
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', userId),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', userId),
  ])
  return { followers: a.count ?? 0, following: b.count ?? 0 }
}