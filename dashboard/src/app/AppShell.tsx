import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { signOut } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { useAuthStore } from '../stores/authStore'
import { useStatus } from '../hooks/useStatus'
import { usePresence } from '../hooks/usePresence'
import { useClock } from '../hooks/useClock'
import { useThemeStore } from '../stores/themeStore'
import { ConnectionBadge } from '../components/Badge'
import { Icon } from '../components/Icon'

interface NavItem {
  key: string
  path: string
  label: string
  icon: string
}

const NAV_ITEMS: NavItem[] = [
  { key: 'ringkasan', path: '/', label: 'Ringkasan', icon: 'dashboard' },
  { key: 'sensor', path: '/sensor', label: 'Sensor', icon: 'monitoring' },
  { key: 'pakan', path: '/pakan', label: 'Pakan', icon: 'set_meal' },
  { key: 'jadwal', path: '/jadwal', label: 'Jadwal', icon: 'schedule' },
  { key: 'valve', path: '/valve', label: 'Valve', icon: 'valve' },
  { key: 'pengaturan', path: '/pengaturan', label: 'Pengaturan', icon: 'tune' },
  { key: 'riwayat', path: '/riwayat', label: 'Riwayat', icon: 'history' },
]

const BOTTOM_NAV_ITEMS = NAV_ITEMS.filter(
  (n) => n.key !== 'jadwal' && n.key !== 'riwayat',
)

const PAGE_TITLES: Record<string, string> = {
  '/': 'Ringkasan',
  '/sensor': 'Sensor',
  '/pakan': 'Pakan',
  '/jadwal': 'Jadwal',
  '/valve': 'Valve',
  '/pengaturan': 'Pengaturan',
  '/riwayat': 'Riwayat',
}

export function AppShell() {
  const status = useStatus()
  const connected = usePresence(status.lastSeen)
  const clock = useClock(status.epoch)
  const { resolved, toggleTheme } = useThemeStore()
  const location = useLocation()
  const navigate = useNavigate()
  const { setUser } = useAuthStore()

  async function handleLogout() {
    try {
      await signOut(auth)
    } catch (e) {
      console.error(e)
    }
    setUser(null, null)
    navigate('/login', { replace: true })
  }

  const pageTitle = PAGE_TITLES[location.pathname] ?? 'Pakan Ikan'

  return (
    <div className="min-h-dvh flex flex-col sm:flex-row bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Desktop Sidebar & Tablet Icon Rail */}
      <aside className="hidden sm:flex flex-col shrink-0 w-[72px] lg:w-[232px] border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low py-gutter-lg px-gutter-sm lg:px-gutter-md justify-between">
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-gutter-sm px-gutter-sm lg:px-gutter-md h-[44px]">
            <div className="w-8 h-8 rounded bg-light-primary/15 dark:bg-dark-primary/15 flex items-center justify-center shrink-0">
              <Icon name="water" className="text-[20px] text-light-primary dark:text-dark-primary" />
            </div>
            <span className="hidden lg:inline font-headline text-title-md text-light-on-surface dark:text-dark-on-surface tracking-tight">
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
                      ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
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
      <div className="flex-1 flex flex-col min-w-0 pb-24 sm:pb-0">
        {/* Uniform Header */}
        <header className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md sm:px-gutter-lg py-gutter-md">
          <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-gutter-md">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              {pageTitle}
            </h1>

            <div className="flex items-center gap-gutter-sm sm:gap-gutter-md">
              <ConnectionBadge connected={connected} />

              <div className="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {clock}
                </span>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Ganti tema"
                title="Ganti tema"
                className="inline-flex items-center justify-center w-[44px] h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors duration-state-change hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                <Icon name={resolved === 'dark' ? 'light_mode' : 'dark_mode'} />
              </button>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Keluar / Logout"
                title="Keluar / Logout"
                className="inline-flex items-center justify-center w-[44px] h-[44px] rounded border border-bad/30 dark:border-dark-error/30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-bad dark:text-dark-error transition-colors duration-state-change hover:bg-bad-soft dark:hover:bg-dark-error-container/40"
              >
                <Icon name="logout" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-gutter-md sm:px-gutter-lg py-gutter-lg">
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

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi seluler"
        className="sm:hidden fixed bottom-0 inset-x-0 z-20 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-xs py-gutter-xs grid grid-cols-5"
      >
        {BOTTOM_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.key}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center min-h-[44px] gap-gutter-xs ${
                isActive
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`
            }
          >
            <Icon name={item.icon} />
            <span className="font-label text-label-sm">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
