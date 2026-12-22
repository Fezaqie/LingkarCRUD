import { Link } from 'react-router-dom'
import { useFollow } from '../context/FollowContext'
import type { PersonLite } from '../lib/supabase'
import Avatar from './Avatar'
import FollowButton from './FollowButton'

type Props = {
  people: PersonLite[]
  empty: string // tulisan kalau daftarnya kosong
  onNeedLogin: (action: string) => void
  onError: (m: string) => void
}

// Daftar orang (pengikut / mengikuti). Tiap baris punya tombol Ikuti sendiri supaya bisa saling terhubung.
export default function PeopleList({ people, empty, onNeedLogin, onError }: Props) {
  const { followingIds, followerIds } = useFollow()
  if (people.length === 0) return <p className="center muted">{empty}</p>

  return (
    <div className="card people">
      {people.map((p) => {
        const name = p.full_name || p.username
        const saling = followingIds.has(p.id) && followerIds.has(p.id)
        return (
          <div className="person" key={p.id}>
            <Avatar name={name} url={p.avatar_url} />
            <div className="grow">
              <Link className="name-link" to={`/u/${p.username}`}>{name}</Link>
              <div className="muted small">@{p.username}{saling && ' · saling mengikuti'}</div>
            </div>
            <FollowButton targetId={p.id} onNeedLogin={onNeedLogin} onError={onError} />
          </div>
        )
      })}
    </div>
  )
}