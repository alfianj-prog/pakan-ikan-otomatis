import { useEffect, lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { onAuthStateChanged } from 'firebase/auth'
import { AnimatePresence } from 'framer-motion'
import { auth } from '../lib/firebase'
import { useAuthStore } from '../stores/authStore'
import { AppShell } from './AppShell'
import Skeleton from '../components/Skeleton'
import ToastContainer from '../components/Toast'

const IS_SIM = import.meta.env.VITE_SIMULATION === 'true'

const LoginPage = lazy(() => import('../features/login/LoginPage'))
const RingkasanPage = lazy(() => import('../features/ringkasan/RingkasanPage'))
const SensorPage = lazy(() => import('../features/sensor/SensorPage'))
const PakanPage = lazy(() => import('../features/pakan/PakanPage'))
const JadwalPage = lazy(() => import('../features/jadwal/JadwalPage'))
const ValvePage = lazy(() => import('../features/valve/ValvePage'))
const PengaturanPage = lazy(() => import('../features/pengaturan/PengaturanPage'))
const RiwayatPage = lazy(() => import('../features/riwayat/RiwayatPage'))

function PageFallback() {
  return (
    <div className="p-6 space-y-4">
      <Skeleton variant="rect" width="100%" height={120} />
      <Skeleton variant="rect" width="100%" height={200} />
    </div>
  )
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { uid, loading } = useAuthStore()

  if (loading) return <PageFallback />
  if (!uid && !IS_SIM) return <Navigate to="/login" replace />
  return <>{children}</>
}

export function App() {
  const { setUser, setLoading } = useAuthStore()
  const location = useLocation()

  useEffect(() => {
    if (IS_SIM) {
      setUser('sim-user', 'sim@example.com')
      return
    }

    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUser(user.uid, user.email)
      } else {
        setUser(null, null)
      }
      setLoading(false)
    })
    return unsub
  }, [setUser, setLoading])

  return (
    <>
      <Suspense fallback={<PageFallback />}>
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/login" element={<LoginPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<RingkasanPage />} />
              <Route path="sensor" element={<SensorPage />} />
              <Route path="pakan" element={<PakanPage />} />
              <Route path="jadwal" element={<JadwalPage />} />
              <Route path="valve" element={<ValvePage />} />
              <Route path="pengaturan" element={<PengaturanPage />} />
              <Route path="riwayat" element={<RiwayatPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </Suspense>
      <ToastContainer />
    </>
  )
}
