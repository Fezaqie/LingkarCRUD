// Tautan sosial di profil. Aturannya SAMA dengan constraint links_format di supabase/profile-links.sql.
export type SocialKind = 'discord' | 'github' | 'instagram' | 'youtube' | 'tiktok' | 'website'

export const SOCIALS: { kind: SocialKind; label: string; hint: string }[] = [
  { kind: 'discord', label: 'Discord', hint: 'username, atau link undangan https://discord.gg/...' },
  { kind: 'github', label: 'GitHub', hint: 'username, atau https://github.com/username' },
  { kind: 'instagram', label: 'Instagram', hint: 'username, atau https://instagram.com/username' },
  { kind: 'youtube', label: 'YouTube', hint: 'username (@nama), atau link channel' },
  { kind: 'tiktok', label: 'TikTok', hint: 'username, atau https://tiktok.com/@username' },
  { kind: 'website', label: 'Website', hint: 'https://situs-kamu.com' },
]

const HANDLE = /^[A-Za-z0-9._-]{1,40}$/
const URLS: Record<SocialKind, RegExp> = {
  discord: /^https:\/\/(discord\.gg|(www\.)?discord\.com)\/[A-Za-z0-9._/-]{1,100}$/,
  github: /^https:\/\/(www\.)?github\.com\/[A-Za-z0-9._/-]{1,100}$/,
  instagram: /^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._/-]{1,100}$/,
  youtube: /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\/[A-Za-z0-9._/@?=&%-]{1,150}$/,
  tiktok: /^https:\/\/(www\.)?tiktok\.com\/[A-Za-z0-9._/@?=&%-]{1,150}$/,
  website: /^https?:\/\/[^\s<>"]{4,200}$/,
}
// username -> link profilnya. Discord tidak punya link dari username, jadi null (nanti jadi tombol salin).
const BASE: Record<SocialKind, string | null> = {
  discord: null,
  github: 'https://github.com/',
  instagram: 'https://instagram.com/',
  youtube: 'https://youtube.com/@',
  tiktok: 'https://tiktok.com/@',
  website: null,
}

// rapikan isian: buang spasi dan "@" di depan username
export const cleanSocial = (raw: string) => raw.trim().replace(/^@/, '')

export const isValidSocial = (kind: SocialKind, v: string) =>
  kind === 'website' ? URLS.website.test(v) : HANDLE.test(v) || URLS[kind].test(v)

// alamat tujuan saat diklik; null = bukan link (username Discord)
export function socialHref(kind: SocialKind, v: string): string | null {
  if (kind !== 'website' && HANDLE.test(v)) return BASE[kind] ? BASE[kind] + v : null
  return URLS[kind].test(v) ? v : null
}

// tulisan di samping ikon: username apa adanya; kalau isinya link, ambil bagian akhirnya
// (instagram.com/jeff -> jeff, discord.gg/abc -> abc, https://www.situs.com/ -> situs.com)
export function socialLabel(kind: SocialKind, v: string): string {
  if (kind !== 'website' && HANDLE.test(v)) return v
  try {
    const u = new URL(v)
    const host = u.hostname.replace(/^www\./, '')
    const tail = u.pathname.split('/').filter(Boolean).pop()?.replace(/^@/, '')
    if (kind === 'website') return host + (u.pathname.length > 1 ? u.pathname.replace(/\/$/, '') : '')
    return tail || host
  } catch {
    return v
  }
}