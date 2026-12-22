import { useAuth } from '../context/AuthContext'
import { useFollow } from '../context/FollowContext'
import { CheckIcon, PlusIcon } from './Icons'

type Props = {
  targetId: string // id orang yang mau di-follow
  onNeedLogin: (action: string) => void
  onError?: (m: string) => void
}

// Tombol "+ Ikuti" / "✓ Mengikuti". Tidak muncul di profil sendiri.
export default function FollowButton({ targetId, onNeedLogin, onError }: Props) {
  const { user } = useAuth()
  const { followingIds, toggleFollow } = useFollow()

  if (user?.id === targetId) return null
  const on = followingIds.has(targetId)

  async function click() {
    if (!user) return onNeedLogin('mengikuti pengguna') // PENJAGA: tamu diarahkan masuk
    const err = await toggleFollow(targetId)
    if (err) onError?.(err)
  }

  return (
    <button type="button" className={on ? 'follow-btn on' : 'follow-btn'} onClick={click}>
      {on ? <CheckIcon /> : <PlusIcon />}
      {on ? 'Mengikuti' : 'Ikuti'}
    </button>
  )
}