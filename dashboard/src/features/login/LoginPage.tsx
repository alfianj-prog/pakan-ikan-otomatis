import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { motion } from 'framer-motion'
import { auth } from '../../lib/firebase'
import { useAuthStore } from '../../stores/authStore'
import { useThemeStore } from '../../stores/themeStore'
import { Icon } from '../../components/Icon'

const IS_SIM = import.meta.env.VITE_SIMULATION === 'true'

function PondVisual() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <img
        src="https://lh3.googleusercontent.com/aida/ALJJyrB1R5XBTXeaKGRw1LIo1ztVS9jOi6JyVv3INmaiH0EnWZ8MePeWids9MIE6s6bMJfzaHySFO1PYGUq4nIRbUNgiPrImzSX0c9UL3o4zyvUSvRV6Px6reFf8a25_4S10ZHNQVysEPM5SLTn8FqMN-Sf9EbxKTMfZvrxU3t2NQjpDhEphvEUla8Ivp9BRoHLVFh8t4knZfIRGkZjL9w8jX5DZ563JUi9qFaSF0nX7sGnf9NXAW42Ca1aYzNAA4fA"
        alt="Permukaan air kolam"
        className="absolute inset-0 w-full h-full object-cover opacity-75"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-dark-surface via-dark-surface/35 to-dark-surface/60"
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
        <PondVisual />

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6, ease: 'easeOut' }}
          className="relative z-10 flex items-center gap-gutter-sm"
        >
          <div className="w-10 h-10 rounded-md bg-dark-primary/20 border border-dark-primary/40 flex items-center justify-center shrink-0">
            <Icon name="water" className="text-[22px] text-dark-primary" />
          </div>
          <span className="font-headline text-title-md text-dark-on-surface tracking-tight">
            Pakan Ikan
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6, ease: 'easeOut' }}
          className="relative z-10 flex items-center gap-gutter-md"
        >
          <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-ok-soft text-on-ok-soft">
            <span className="w-2 h-2 rounded-full bg-ok animate-pulse-gentle" />
            <span className="font-label text-label-sm">Connect</span>
          </span>
          <div className="flex items-center gap-gutter-md px-gutter-md py-gutter-xs rounded-full bg-dark-surface-container-low/90 border border-dark-outline-variant">
            <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">pH 7.12</span>
            <span className="text-dark-outline" aria-hidden="true">·</span>
            <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">27.4 °C</span>
          </div>
        </motion.div>
      </aside>

      <div className="flex flex-col justify-between p-gutter-lg sm:p-gutter-xl bg-light-surface dark:bg-dark-surface">
        <header className="flex items-center justify-between lg:justify-end">
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="flex lg:hidden items-center gap-gutter-sm"
          >
            <div className="w-9 h-9 rounded bg-light-primary/15 dark:bg-dark-primary/15 flex items-center justify-center shrink-0">
              <Icon name="water" className="text-[20px] text-light-primary dark:text-dark-primary" />
            </div>
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Pakan Ikan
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

        <main className="flex-1 flex items-center justify-center py-gutter-xl">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5, ease: 'easeOut' }}
            className="w-full max-w-sm flex flex-col gap-gutter-xl"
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
