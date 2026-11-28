import { useEffect, useRef, useState } from 'react'
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { signOut } from 'firebase/auth'
import { ref, get, remove } from 'firebase/database'
import { auth, db } from '../lib/firebase'
import { useAuthStore } from '../stores/authStore'
import { useStatus } from '../hooks/useStatus'
import { usePresence } from '../hooks/usePresence'
import { useClock } from '../hooks/useClock'
import { useThemeStore } from '../stores/themeStore'
import { DEVICE_PATH } from '../lib/constants'
import { ConnectionBadge } from '../components/Badge'
import { Icon } from '../components/Icon'
import { sendCommand, getSuccessToast } from '../lib/commands'

interface NavItem {
  key: string
  path: string
  label: string
  shortLabel: string
  icon: string
}

const NAV_ITEMS: NavItem[] = [
  { key: 'ringkasan', path: '/', label: 'Ringkasan', shortLabel: 'Home', icon: 'dashboard' },
  { key: 'sensor', path: '/sensor', label: 'Sensor', shortLabel: 'Sensor', icon: 'monitoring' },
  { key: 'pakan', path: '/pakan', label: 'Pakan', shortLabel: 'Pakan', icon: 'set_meal' },
  { key: 'jadwal', path: '/jadwal', label: 'Jadwal', shortLabel: 'Jadwal', icon: 'schedule' },
  { key: 'valve', path: '/valve', label: 'Valve', shortLabel: 'Valve', icon: 'valve' },
  { key: 'pengaturan', path: '/pengaturan', label: 'Pengaturan', shortLabel: 'Atur', icon: 'tune' },
  { key: 'riwayat', path: '/riwayat', label: 'Riwayat', shortLabel: 'Riwayat', icon: 'history' },
]

const PAGE_TITLES: Record<string, string> = {
  '/': 'Ringkasan',
  '/sensor': 'Sensor Air',
  '/pakan': 'Kontrol Pakan',
  '/jadwal': 'Jadwal Pakan',
  '/valve': 'Katup Valve',
  '/pengaturan': 'Pengaturan',
  '/riwayat': 'Riwayat Log',
}

export function AppShell() {
  const status = useStatus()
  const connected = usePresence(status.lastSeen)
  const clock = useClock(status.epoch)
  const { resolved, toggleTheme } = useThemeStore()
  const location = useLocation()
  const navigate = useNavigate()
  const { setUser } = useAuthStore()
  const [isMuting, setIsMuting] = useState(false)

  // Ref agar time sync & cleanup hanya dilakukan SATU KALI per sesi
  const timeSyncDone = useRef(false)
  const cleanupDone = useRef(false)

  // Bersihkan command & result yatim piatu di Firebase saat pertama kali connect
  // agar ESP32 tidak memproses perintah sisa dari sesi web sebelumnya
  useEffect(() => {
    if (!connected || cleanupDone.current) return
    cleanupDone.current = true

    const commandsRef = ref(db, `${DEVICE_PATH}/commands`)
    const resultsRef = ref(db, `${DEVICE_PATH}/results`)

    // Hapus semua command & result yatim piatu yang tertinggal
    get(commandsRef).then((snap) => {
      if (snap.exists()) {
        const cmds = snap.val() as Record<string, unknown>
        const now = Date.now()
        Object.entries(cmds).forEach(([key, val]) => {
          const cmd = val as Record<string, unknown>
          const createdAt = typeof cmd.createdAt === 'number' ? cmd.createdAt : 0
          // Hapus command yang lebih tua dari 30 detik (sesuai FB_CMD_MAX_AGE_MS ESP32)
          if (now - createdAt > 30_000 || createdAt === 0) {
            remove(ref(db, `${DEVICE_PATH}/commands/${key}`))
          }
        })
      }
    }).catch(() => { /* ignore cleanup errors */ })

    get(resultsRef).then((snap) => {
      if (snap.exists()) {
        // Hapus semua result lama yang tidak terpakai
        remove(resultsRef)
      }
    }).catch(() => { /* ignore cleanup errors */ })
  }, [connected])

  // Sinkronkan waktu realtime ke ESP32 — hanya SEKALI per sesi web
  useEffect(() => {
    if (!connected || timeSyncDone.current) return
    const nowSec = Math.floor(Date.now() / 1000)
    if (!status.epoch || Math.abs(nowSec - status.epoch) > 60) {
      timeSyncDone.current = true
      sendCommand({
        type: 'time',
        payload: { epoch: nowSec },
      })
    }
  }, [connected, status.epoch])

  async function handleLogout() {
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Keluar dari akun...', type: 'info' } })
    )
    try {
      await signOut(auth)
    } catch (e) {
      console.error(e)
    }
    setUser(null, null)
    navigate('/login', { replace: true })
  }

  function handleMuteAlarm() {
    setIsMuting(true)
    window.dispatchEvent(
      new CustomEvent('toast', { detail: { message: 'Membisukan alarm...', type: 'info' } })
    )
    sendCommand({
      type: 'mute',
      payload: {},
      onSuccess: () => {
        setIsMuting(false)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: getSuccessToast('mute', {}), type: 'ok' } })
        )
      },
      onError: (err) => {
        setIsMuting(false)
        window.dispatchEvent(
          new CustomEvent('toast', { detail: { message: `Gagal membisukan: ${err}`, type: 'bad' } })
        )
      },
    })
  }

  const pageTitle = PAGE_TITLES[location.pathname] ?? 'Pakan Ikan'
  const isAlarmActive = status.incident || status.sys_level === 3

  return (
    <div className="min-h-dvh flex flex-col sm:flex-row bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Desktop Sidebar & Tablet Icon Rail */}
      <aside className="hidden sm:flex flex-col shrink-0 w-[72px] lg:w-[232px] border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low py-gutter-lg px-gutter-sm lg:px-gutter-md justify-between">
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-gutter-sm px-gutter-sm lg:px-gutter-md h-[44px]">
            <div className="w-8 h-8 rounded bg-light-primary/15 dark:bg-dark-primary/15 flex items-center justify-center shrink-0">
              <Icon name="water" className="text-[20px] text-light-primary dark:text-dark-primary" />
            </div>
            <span className="hidden lg:inline font-headline text-title-md text-light-on-surface dark:text-dark-on-surface tracking-tight font-bold">
              Pakan Ikan
            </span>
          </div>

          <nav aria-label="Navigasi utama" className="flex flex-col gap-gutter-xs">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.key}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `flex items-center justify-center lg:justify-start gap-gutter-md min-h-[44px] px-gutter-sm lg:px-gutter-md rounded transition-colors duration-state-change ${
                    isActive
                      ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-semibold'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                  }`
                }
              >
                <Icon name={item.icon} />
                <span className="hidden lg:inline font-label text-label-lg">
                  {item.label}
                </span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Sidebar Bottom: Logout Button */}
        <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs">
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar / Logout"
            className="flex items-center justify-center lg:justify-start gap-gutter-md min-h-[44px] px-gutter-sm lg:px-gutter-md rounded text-bad dark:text-dark-error hover:bg-bad-soft/30 dark:hover:bg-dark-error-container/30 transition-colors duration-state-change font-label text-label-lg"
          >
            <Icon name="logout" />
            <span className="hidden lg:inline">Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 sm:pb-0">
        {/* Uniform Header */}
        <header className="sticky top-0 z-10 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md px-3 sm:px-gutter-lg py-2.5 sm:py-gutter-md">
          <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-2 sm:gap-gutter-md">
            <h1 className="font-headline text-base sm:text-headline-lg font-bold text-light-on-surface dark:text-dark-on-surface truncate">
              {pageTitle}
            </h1>

            <div className="flex items-center gap-1.5 sm:gap-gutter-sm shrink-0">
              {/* Tombol Cepat Bisukan Alarm Jika Alarm Aktif */}
              {isAlarmActive && (
                <button
                  type="button"
                  onClick={handleMuteAlarm}
                  disabled={!connected || isMuting}
                  title="Bisukan Alarm Buzzer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-bad text-on-bad font-label text-xs font-semibold animate-pulse shadow-sm active:scale-95 disabled:opacity-50 disabled:pointer-events-none transition-all"
                >
                  <Icon name={isMuting ? 'hourglass_top' : 'volume_off'} className={`text-sm ${isMuting ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">{isMuting ? 'Membisukan...' : 'Bisukan Alarm'}</span>
                </button>
              )}

              <ConnectionBadge connected={connected} />

              <div className="px-2 py-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-1">
                <span className="font-mono text-[11px] sm:text-mono-sm font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {clock}
                </span>
                <span className="font-mono text-[9px] sm:text-[10px] text-light-primary dark:text-dark-primary font-bold">
                  WIB
                </span>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Ganti tema"
                title="Ganti tema"
                className="inline-flex items-center justify-center w-[34px] h-[34px] sm:w-[40px] sm:h-[40px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors duration-state-change hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                <Icon name={resolved === 'dark' ? 'light_mode' : 'dark_mode'} className="text-[18px] sm:text-[20px]" />
              </button>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Keluar / Logout"
                title="Keluar / Logout"
                className="inline-flex items-center justify-center w-[34px] h-[34px] sm:w-[40px] sm:h-[40px] rounded border border-bad/30 dark:border-dark-error/30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-bad dark:text-dark-error transition-colors duration-state-change hover:bg-bad-soft dark:hover:bg-dark-error-container/40"
              >
                <Icon name="logout" className="text-[18px] sm:text-[20px]" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-3 sm:px-gutter-lg py-3.5 sm:py-gutter-lg">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <Outlet context={{ status, connected }} />
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Navigation (Lengkap 7 Menu) */}
      <nav
        aria-label="Navigasi seluler"
        className="sm:hidden fixed bottom-0 inset-x-0 z-20 border-t border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest/98 dark:bg-dark-surface-container-low/98 backdrop-blur-md px-1 py-1 grid grid-cols-7 gap-0.5 shadow-lg"
      >
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.key}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center min-h-[46px] rounded py-0.5 transition-colors ${
                isActive
                  ? 'text-light-primary dark:text-dark-primary font-bold bg-light-primary/10 dark:bg-dark-primary/10'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary'
              }`
            }
          >
            <Icon name={item.icon} className="text-[19px]" />
            <span className="font-label text-[9.5px] tracking-tight leading-tight mt-0.5 truncate max-w-full px-0.5">
              {item.shortLabel}
            </span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
