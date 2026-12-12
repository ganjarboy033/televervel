/**
 * Nexora Theme Engine — centralised configuration
 * Controls: colors, transparency, blur, density, radius, font scale,
 * animation speed, glow intensity, particle intensity.
 */

export type ThemeId = 'cosmic' | 'cosmic-light' | 'midnight' | 'aurora' | 'custom'
export type Density = 'compact' | 'normal' | 'comfortable'
export type GlowLevel = 'off' | 'low' | 'normal' | 'high'
export type AnimSpeed = 'slow' | 'normal' | 'fast'

export interface ThemeConfig {
  theme: ThemeId
  density: Density
  glow: GlowLevel
  animSpeed: AnimSpeed
  particleOpacity: number // 0–1
  blur: number // px
  radius: number // px
  fontScale: number // 0.8–1.3
  customAccent?: string
}

const DEFAULT: ThemeConfig = {
  theme: 'cosmic',
  density: 'normal',
  glow: 'normal',
  animSpeed: 'normal',
  particleOpacity: 0.4,
  blur: 20,
  radius: 18,
  fontScale: 1,
}

const STORAGE_KEY = 'nexora-theme-config'

export function loadThemeConfig(): ThemeConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { ...DEFAULT, ...JSON.parse(raw) }
  } catch {}
  return { ...DEFAULT }
}

export function saveThemeConfig(cfg: ThemeConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg))
  applyTheme(cfg)
}

export function applyTheme(cfg: ThemeConfig) {
  const root = document.documentElement

  root.setAttribute('data-theme', cfg.theme)
  root.setAttribute('data-density', cfg.density)
  root.setAttribute('data-glow', cfg.glow)
  root.setAttribute('data-anim', cfg.animSpeed)

  root.style.setProperty('--nx-blur', `${cfg.blur}px`)
  root.style.setProperty('--nx-radius', `${cfg.radius}px`)
  root.style.setProperty('--nx-font-scale', String(cfg.fontScale))
  root.style.setProperty('--nx-particle-opacity', String(cfg.particleOpacity))
  root.style.setProperty('--nx-anim-speed', cfg.animSpeed === 'slow' ? '1.5' : cfg.animSpeed === 'fast' ? '0.7' : '1')

  if (cfg.customAccent) {
    root.style.setProperty('--nx-accent', cfg.customAccent)
  }

  // Toggle light/dark class for Tailwind
  if (cfg.theme === 'cosmic-light') {
    root.classList.remove('dark')
    root.classList.add('light')
  } else {
    root.classList.add('dark')
    root.classList.remove('light')
  }
}

export function initTheme() {
  const cfg = loadThemeConfig()
  applyTheme(cfg)
  return cfg
}
