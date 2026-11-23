import { create } from 'zustand'
import type { AnimationLevel, ThemeMode, ThemePreferences } from '../types/theme'

const STORAGE_KEY = 'pakan_theme'

function loadPreferences(): ThemePreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === 'light' || raw === 'dark') return { mode: raw, animation: 'full' }
    if (raw) return JSON.parse(raw) as ThemePreferences
  } catch {
    /* ignore */
  }
  return { mode: 'dark', animation: 'full' }
}

function savePreferences(prefs: ThemePreferences) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
}

function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode !== 'auto') return mode
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyToDOM(resolved: 'light' | 'dark') {
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.classList.toggle('light', resolved === 'light')
}

interface ThemeStore extends ThemePreferences {
  resolved: 'light' | 'dark'
  setMode: (mode: ThemeMode) => void
  setAnimation: (animation: AnimationLevel) => void
  toggleTheme: () => void
}

const initial = loadPreferences()
const initialResolved = resolveTheme(initial.mode)
applyToDOM(initialResolved)

export const useThemeStore = create<ThemeStore>((set, get) => ({
  ...initial,
  resolved: initialResolved,

  setMode: (mode) => {
    const resolved = resolveTheme(mode)
    const prefs = { ...get(), mode }
    savePreferences(prefs)
    applyToDOM(resolved)
    set({ mode, resolved })
  },

  setAnimation: (animation) => {
    const prefs = { ...get(), animation }
    savePreferences(prefs)
    set({ animation })
  },

  toggleTheme: () => {
    const current = get().resolved
    const next = current === 'light' ? 'dark' : 'light'
    const prefs: ThemePreferences = { ...get(), mode: next }
    savePreferences(prefs)
    applyToDOM(next)
    set({ mode: next, resolved: next })
  },
}))
