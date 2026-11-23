import { create } from 'zustand'

interface AuthStore {
  uid: string | null
  email: string | null
  loading: boolean
  setUser: (uid: string | null, email: string | null) => void
  setLoading: (loading: boolean) => void
}

export const useAuthStore = create<AuthStore>((set) => ({
  uid: null,
  email: null,
  loading: true,
  setUser: (uid, email) => set({ uid, email, loading: false }),
  setLoading: (loading) => set({ loading }),
}))
