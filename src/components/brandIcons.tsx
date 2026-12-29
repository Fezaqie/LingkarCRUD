import type { ReactNode } from 'react'
import type { SocialKind } from '../lib/social'

// TEMPAT MEMASANG LOGO RESMI (opsional). Kosong = dipakai ikon garis buatan sendiri (Icons.tsx).
// Isi salah satu kind di bawah, dan hanya kind itu yang berganti. Warnanya otomatis ikut gradien biru.
//
// Cara pakai (satu kali):
//   1. Di terminal proyek:  npm i react-icons
//   2. Buka komentar import dan baris yang kamu mau di bawah ini.
//
 import { FaDiscord, FaGithub, FaInstagram, FaTiktok, FaYoutube } from 'react-icons/fa'

export const BRAND_ICONS: Partial<Record<SocialKind, ReactNode>> = {
   discord: <FaDiscord size={22} />,
   github: <FaGithub size={22} />,
   instagram: <FaInstagram size={22} />,
   youtube: <FaYoutube size={22} />,
   tiktok: <FaTiktok size={22} />,
}