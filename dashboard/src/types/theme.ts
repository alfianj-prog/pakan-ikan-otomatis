export type ThemeMode = 'light' | 'dark' | 'auto'
export type AnimationLevel = 'full' | 'reduced' | 'none'

export interface ThemePreferences {
  mode: ThemeMode
  animation: AnimationLevel
}
