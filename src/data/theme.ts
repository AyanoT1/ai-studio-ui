export type ThemeMode = 'light' | 'dark'
export type ThemeAccent = 'signal' | 'cobalt'
export type Density = 'comfortable' | 'compact'

/** Accents whose tokens live in src/styles/archive/ and aren't shipped yet. */
export const ARCHIVED_ACCENTS: readonly ThemeAccent[] = ['cobalt']

export interface ThemeOption {
  mode: ThemeMode
  accent: ThemeAccent
  label: string
  /** Literal preview colors: the swatch must show the theme it selects, not the active one. */
  preview: { surface: string; accent: string }
}

export const THEME_OPTIONS: ThemeOption[] = [
  { mode: 'light', accent: 'signal', label: 'Light · Signal', preview: { surface: '#f7f7f5', accent: '#f8f546' } },
  { mode: 'dark', accent: 'signal', label: 'Dark · Signal', preview: { surface: '#15181a', accent: '#f8f546' } },
  { mode: 'light', accent: 'cobalt', label: 'Light · Cobalt', preview: { surface: '#ffffff', accent: '#1f47e6' } },
  { mode: 'dark', accent: 'cobalt', label: 'Dark · Cobalt', preview: { surface: '#15181a', accent: '#8fa8ff' } },
]
