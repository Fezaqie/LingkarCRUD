import { supabase } from './supabase'

// Semua aksi admin lewat fungsi di database (supabase/admin.sql). Tiap fungsi mengecek sendiri
// apakah yang memanggil benar-benar admin, jadi walau tombol di layar dimanipulasi, tetap ditolak server.
// Hasil: '' kalau berhasil, atau teks error (sudah berbahasa Indonesia dari database).
async function call(fn: string, args: Record<string, unknown>): Promise<string> {
  const { error } = await supabase.rpc(fn, args)
  if (!error) return ''
  if (/duplicate key|profiles_username/i.test(error.message)) return 'Username sudah dipakai orang lain.'
  if (/violates check constraint/i.test(error.message)) return 'Isian tidak memenuhi aturan (cek format username / link gambar / panjang teks).'
  return error.message
}

export const adminWarn = (target: string, reason: string, template: string | null) =>
  call('admin_warn', { p_target: target, p_reason: reason, p_template: template })

export const adminBan = (target: string, days: number, reason: string) =>
  call('admin_ban', { p_target: target, p_days: days, p_reason: reason })

export const adminUnban = (target: string) => call('admin_unban', { p_target: target })

export const adminUpdateProfile = (target: string, f: { username: string; full_name: string; bio: string; avatar_url: string }) =>
  call('admin_update_profile', { p_target: target, p_username: f.username, p_full_name: f.full_name, p_bio: f.bio, p_avatar_url: f.avatar_url })

export const adminDeleteUser = (target: string) => call('admin_delete_user', { p_target: target })

export const adminSetVisibility = (post: number, visibility: 'public' | 'private') =>
  call('admin_set_visibility', { p_post: post, p_visibility: visibility })

export const adminUpdatePost = (post: number, content: string, imageUrl: string) =>
  call('admin_update_post', { p_post: post, p_content: content, p_image_url: imageUrl })

export const adminDeletePost = (post: number) => call('admin_delete_post', { p_post: post })
