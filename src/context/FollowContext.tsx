import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

// Papan pengumuman kedua: "siapa yang gue ikuti" dan "siapa yang mengikuti gue".
// Disimpan di satu tempat supaya semua tombol Ikuti di layar berubah serentak.
type Ctx = {
  followingIds: Set<string> // orang yang SAYA ikuti
  followerIds: Set<string> // orang yang mengikuti SAYA
  version: number // naik 1 tiap ada follow/unfollow; halaman bisa memantau ini untuk refresh angka
  toggleFollow: (targetId: string) => Promise<string | null> // null = sukses, selain itu pesan error
}
const FollowCtx = createContext<Ctx>(null!)
export const useFollow = () => useContext(FollowCtx)

export function FollowProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set())
  const [followerIds, setFollowerIds] = useState<Set<string>>(new Set())
  const [version, setVersion] = useState(0)

  // ambil dua daftar itu tiap kali user berganti (login/logout)
  useEffect(() => {
    if (!user) {
      setFollowingIds(new Set())
      setFollowerIds(new Set())
      return
    }
    let batal = false
    Promise.all([
      supabase.from('follows').select('following_id').eq('follower_id', user.id),
      supabase.from('follows').select('follower_id').eq('following_id', user.id),
    ]).then(([a, b]) => {
      if (batal) return
      setFollowingIds(new Set((a.data ?? []).map((r) => r.following_id as string)))
      setFollowerIds(new Set((b.data ?? []).map((r) => r.follower_id as string)))
    })
    return () => {
      batal = true
    }
  }, [user?.id])

  const toggleFollow = useCallback(
    async (targetId: string) => {
      if (!user) return 'Belum login'
      const sedangIkut = followingIds.has(targetId)

      // "optimistic": ubah tampilan DULU biar terasa instan, batalkan kalau database menolak
      const ubah = (ikut: boolean) =>
        setFollowingIds((prev) => {
          const next = new Set(prev)
          if (ikut) next.add(targetId)
          else next.delete(targetId)
          return next
        })
      ubah(!sedangIkut)

      const { error } = sedangIkut
        ? await supabase.from('follows').delete().match({ follower_id: user.id, following_id: targetId })
        : await supabase.from('follows').insert({ following_id: targetId }) // follower_id keisi otomatis

      if (error) {
        ubah(sedangIkut) // kembalikan
        return error.message
      }
      setVersion((v) => v + 1)
      return null
    },
    [user, followingIds],
  )

  return <FollowCtx.Provider value={{ followingIds, followerIds, version, toggleFollow }}>{children}</FollowCtx.Provider>
}