import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { motion } from 'framer-motion'
import { auth } from '../../lib/firebase'
import { useAuthStore } from '../../stores/authStore'
import { useThemeStore } from '../../stores/themeStore'
import { Icon } from '../../components/Icon'

const IS_SIM = import.meta.env.VITE_SIMULATION === 'true'

function VisualBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-dark-surface-container-lowest">
      <img
        src="/login-bg.jpg"
        alt="Sistem Pakan Ikan Lele Otomatis"
        className="absolute inset-0 w-full h-full object-cover object-left opacity-85"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-dark-surface via-dark-surface/30 to-transparent"
        aria-hidden="true"
      />
    </div>
  )
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { setUser } = useAuthStore()
  const { resolved, toggleTheme } = useThemeStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setError('Email atau kata sandi salah')
      return
    }
    setError('')
    setLoading(true)

    if (IS_SIM) {
      setUser('sim-user', email)
      navigate('/', { replace: true })
      return
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      setUser(cred.user.uid, cred.user.email)
      navigate('/', { replace: true })
    } catch {
      setError('Email atau kata sandi salah')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-2">
      <aside className="hidden lg:relative lg:flex lg:flex-col lg:justify-between p-gutter-xl bg-dark-surface-container-lowest overflow-hidden border-r border-light-outline-variant dark:border-dark-outline-variant">
        <VisualBackground />

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6, ease: 'easeOut' }}
          className="relative z-10 flex items-center gap-gutter-sm"
        >
          <img
            src="/logo.png"
            alt="Logo Pakan Ikan Lele"
            className="w-10 h-10 rounded-lg object-contain bg-white/90 p-0.5 shrink-0 shadow-sm"
          />
          <span className="font-headline text-title-md text-dark-on-surface tracking-tight font-bold">
            Pakan Ikan Lele
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6, ease: 'easeOut' }}
          className="relative z-10 max-w-md pb-4"
        >
          <h2 className="font-headline text-headline-sm text-dark-on-surface font-semibold mb-2">
            Sistem Pakan Ikan Lele & Kualitas Air
          </h2>
          <p className="font-body text-body-md text-dark-on-surface-variant/80">
            Monitoring kondisi kolam dan kendali otomasi pakan ikan lele secara realtime berbasis IoT.
          </p>
        </motion.div>
      </aside>

      <div className="relative flex flex-col justify-between p-gutter-lg sm:p-gutter-xl bg-light-surface dark:bg-dark-surface overflow-hidden min-h-dvh">
        {/* Background Image khusus Mobile & Layar Kecil (< lg) */}
        <div className="lg:hidden absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <img
            src="/login-bg.jpg"
            alt=""
            className="w-full h-full object-cover object-left opacity-45 dark:opacity-35"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-light-surface via-light-surface/80 to-light-surface/60 dark:from-dark-surface dark:via-dark-surface/80 dark:to-dark-surface/60"
            aria-hidden="true"
          />
        </div>

        <header className="relative z-10 flex items-center justify-between lg:justify-end">
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="flex lg:hidden items-center gap-gutter-sm"
          >
            <img
              src="/logo.png"
              alt="Logo Pakan Ikan Lele"
              className="w-9 h-9 rounded-md object-contain bg-white/90 p-0.5 shrink-0 shadow-sm"
            />
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface font-bold">
              Pakan Ikan Lele
            </span>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.3 }}
            whileHover={{ scale: 1.1, rotate: 15 }}
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={toggleTheme}
            aria-label="Ganti tema"
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors duration-state-change hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            <Icon name={resolved === 'dark' ? 'light_mode' : 'dark_mode'} />
          </motion.button>
        </header>

        <main className="relative z-10 flex-1 flex items-center justify-center py-gutter-xl">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5, ease: 'easeOut' }}
            className="w-full max-w-sm flex flex-col gap-gutter-lg sm:gap-gutter-xl p-6 sm:p-0 rounded-2xl bg-light-surface/85 dark:bg-dark-surface-container-low/85 sm:bg-transparent sm:dark:bg-transparent backdrop-blur-md sm:backdrop-blur-none border border-light-outline-variant/60 dark:border-dark-outline-variant/60 sm:border-0 shadow-xl sm:shadow-none"
          >
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Masuk
            </h1>

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
              <motion.label
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3, duration: 0.4 }}
                className="flex flex-col gap-gutter-xs"
              >
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Email
                </span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[48px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-md font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:ring-0 focus:outline-none transition-colors duration-state-change"
                />
              </motion.label>

              <motion.label
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4, duration: 0.4 }}
                className="flex flex-col gap-gutter-xs"
              >
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Kata sandi
                </span>
                <div className="relative flex items-center">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[48px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low pl-gutter-md pr-12 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:ring-0 focus:outline-none transition-colors duration-state-change"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Tampilkan kata sandi"
                    className="absolute right-1 w-[44px] h-[44px] flex items-center justify-center rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
                  >
                    <Icon name={showPassword ? 'visibility_off' : 'visibility'} />
                  </button>
                </div>
              </motion.label>

              {error && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  role="alert"
                  className="font-label text-label-sm text-bad dark:text-dark-error"
                >
                  {error}
                </motion.p>
              )}

              <motion.button
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.4 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-sm mt-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-all duration-state-change disabled:opacity-50"
              >
                <span>Masuk</span>
                <motion.span
                  animate={{ x: [0, 4, 0] }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                >
                  <Icon name="arrow_forward" className="text-[18px]" />
                </motion.span>
              </motion.button>
            </form>
          </motion.div>
        </main>

        <div aria-hidden="true" className="h-[44px]" />
      </div>
    </div>
  )
}
