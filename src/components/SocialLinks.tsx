import { useState } from 'react'
import { SocialIcon } from './Icons'
import { BRAND_ICONS } from './brandIcons'
import { SOCIALS, socialHref, socialLabel, type SocialKind } from '../lib/social'

type Props = { profile: Partial<Record<SocialKind, string | null>> }

// Deretan tautan sosial: ikon garis biru mengkilap + username/ID berwarna hitam. Kosong semua = tidak tampil.
export default function SocialLinks({ profile }: Props) {
  const [copied, setCopied] = useState(false)
  const items = SOCIALS.filter((s) => profile[s.kind])
  if (items.length === 0) return null

  return (
    <div className="social">
      {/* "cat" warna garis: gradien tegak, terang di atas -> biru -> gelap di bawah. Ukurannya 0 jadi tidak terlihat. */}
      <svg className="social-def" width="0" height="0" aria-hidden="true">
        <defs>
          <linearGradient id="social-gloss" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="22">
            <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--social) 55%, #fff)' }} />
            <stop offset="0.48" style={{ stopColor: 'color-mix(in srgb, var(--social) 88%, #fff)' }} />
            <stop offset="0.52" style={{ stopColor: 'var(--social)' }} />
            <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--social) 78%, #000)' }} />
          </linearGradient>
          {/* versi untuk ikon berisi penuh (logo resmi dari brandIcons.tsx): ukuran kotak ikonnya sendiri */}
          <linearGradient id="social-gloss-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--social) 55%, #fff)' }} />
            <stop offset="0.48" style={{ stopColor: 'color-mix(in srgb, var(--social) 88%, #fff)' }} />
            <stop offset="0.52" style={{ stopColor: 'var(--social)' }} />
            <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--social) 78%, #000)' }} />
          </linearGradient>
        </defs>
      </svg>
      {items.map((s) => {
        const v = profile[s.kind] as string
        const href = socialHref(s.kind, v)
        const label = socialLabel(s.kind, v)
        const icon = BRAND_ICONS[s.kind] ? <span className="brand-ico">{BRAND_ICONS[s.kind]}</span> : <SocialIcon kind={s.kind} />
        if (href)
          return (
            // rel: tautan buatan pengguna -> jangan beri "nilai SEO" dan jangan bocorkan asal halaman
            <a key={s.kind} className="social-item" href={href} target="_blank" rel="noopener noreferrer nofollow ugc" title={`${s.label}: ${label}`}>
              {icon}
              <span className="social-text">{label}</span>
            </a>
          )
        if (s.kind !== 'discord') return null // isian rusak: jangan ditampilkan
        // username Discord tidak punya link, jadi klik = salin
        return (
          <button
            key={s.kind}
            type="button"
            className="social-item"
            title="Discord: klik untuk menyalin username"
            onClick={() => navigator.clipboard.writeText(v).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }, () => {})}
          >
            {icon}
            <span className="social-text">{copied ? 'Tersalin ✓' : label}</span>
          </button>
        )
      })}
    </div>
  )
}