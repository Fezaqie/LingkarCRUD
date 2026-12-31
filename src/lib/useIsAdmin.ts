import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from '../context/AuthContext'

// true = admin, false = bukan admin / belum login, null = masih dicek.
// Ini cuma untuk MENAMPILKAN menu. Yang benar-benar menjaga keamanan adalah pengecekan di database.
export function useIsAdmin(): boolean | null {
  const { user } = useAuth()
  const uid = user?.id
  const [v, setV] = useState<boolean | null>(null)

  useEffect(() => {
    if (!uid) {
      setV(false)
      return
    }
    let off = false
    setV(null)
    supabase.rpc('is_admin').then(({ data, error }) => {
      if (!off) setV(!error && data === true) // fungsi belum ada / error -> anggap bukan admin
    })
    return () => {
      off = true
    }
  }, [uid])

  return v
}
