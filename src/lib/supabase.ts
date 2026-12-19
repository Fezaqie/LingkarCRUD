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