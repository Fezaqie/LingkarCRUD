import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, type Profile } from '../lib/supabase'

// Context = papan pengumuman global: semua halaman bisa baca "siapa yang login"
type Ctx = {
  user: Session['user'] | null
  profile: Profile | null
  loading: boolean
  refreshProfile: () => Promise<void>
}
const AuthCtx = createContext<Ctx>(null!)
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 1) cek kartu akses yang tersimpan di browser
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    // 2) dengerin kalau ada login / logout / token diperpanjang
    //    (di dalam callback ini jangan panggil supabase lain pake await, cukup set state)
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const user = session?.user ?? null

  async function refreshProfile() {
    if (!user) {
      setProfile(null)
      return
    }
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    setProfile(data)
  }
  // ambil profil tiap kali id user berubah (login/logout)
  useEffect(() => {
    refreshProfile()
  }, [user?.id])

  return <AuthCtx.Provider value={{ user, profile, loading, refreshProfile }}>{children}</AuthCtx.Provider>
}
