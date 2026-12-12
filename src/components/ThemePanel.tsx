import { useState } from 'react'
import { X } from 'lucide-react'
import { loadThemeConfig, saveThemeConfig, type ThemeConfig, type ThemeId, type Density, type GlowLevel, type AnimSpeed } from '../themes/engine'

interface Props {
  onClose: () => void
}

export function ThemePanel({ onClose }: Props) {
  const [cfg, setCfg] = useState<ThemeConfig>(loadThemeConfig)

  const update = (partial: Partial<ThemeConfig>) => {
    const next = { ...cfg, ...partial }
    setCfg(next)
    saveThemeConfig(next)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="nx-panel w-full max-w-md max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Theme Engine</h2>
          <button onClick={onClose} className="nx-btn-ghost p-1.5"><X size={18} /></button>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[var(--nx-text-muted)]">Theme</label>
          <div className="grid grid-cols-2 gap-2">
            {(['cosmic', 'cosmic-light', 'midnight', 'aurora'] as ThemeId[]).map((t) => (
              <button
                key={t}
                onClick={() => update({ theme: t })}
                className={`px-3 py-2 rounded-lg text-sm capitalize transition
                  ${cfg.theme === t ? 'bg-cosmic-600 text-white' : 'bg-white/5 hover:bg-white/10'}`}
              >
                {t.replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[var(--nx-text-muted)]">Density</label>
          <div className="flex gap-2">
            {(['compact', 'normal', 'comfortable'] as Density[]).map((d) => (
              <button
                key={d}
                onClick={() => update({ density: d })}
                className={`flex-1 px-2 py-1.5 rounded-lg text-xs capitalize
                  ${cfg.density === d ? 'bg-cosmic-600' : 'bg-white/5 hover:bg-white/10'}`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[var(--nx-text-muted)]">Glow</label>
          <div className="flex gap-2">
            {(['off', 'low', 'normal', 'high'] as GlowLevel[]).map((g) => (
              <button
                key={g}
                onClick={() => update({ glow: g })}
                className={`flex-1 px-2 py-1.5 rounded-lg text-xs capitalize
                  ${cfg.glow === g ? 'bg-cosmic-600' : 'bg-white/5 hover:bg-white/10'}`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[var(--nx-text-muted)]">Animation</label>
          <div className="flex gap-2">
            {(['slow', 'normal', 'fast'] as AnimSpeed[]).map((a) => (
              <button
                key={a}
                onClick={() => update({ animSpeed: a })}
                className={`flex-1 px-2 py-1.5 rounded-lg text-xs capitalize
                  ${cfg.animSpeed === a ? 'bg-cosmic-600' : 'bg-white/5 hover:bg-white/10'}`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[var(--nx-text-muted)]">Blur ({cfg.blur}px)</label>
          <input
            type="range" min={4} max={40} value={cfg.blur}
            onChange={(e) => update({ blur: Number(e.target.value) })}
            className="w-full accent-cosmic-500"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[var(--nx-text-muted)]">Radius ({cfg.radius}px)</label>
          <input
            type="range" min={8} max={32} value={cfg.radius}
            onChange={(e) => update({ radius: Number(e.target.value) })}
            className="w-full accent-cosmic-500"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[var(--nx-text-muted)]">Particles ({Math.round(cfg.particleOpacity * 100)}%)</label>
          <input
            type="range" min={0} max={1} step={0.05} value={cfg.particleOpacity}
            onChange={(e) => update({ particleOpacity: Number(e.target.value) })}
            className="w-full accent-cosmic-500"
          />
        </div>

        <p className="text-xs text-[var(--nx-text-muted)] pt-2">
          Settings persist in localStorage. Powered by Nexora Theme Engine.
        </p>
      </div>
    </div>
  )
}
