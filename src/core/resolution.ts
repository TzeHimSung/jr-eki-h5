import {
  fsrQuality,
  fsrSharpness,
  normalizePresentation,
  type FsrQuality,
  type Presentation,
} from './renderPlan.ts'

const sizes = {
  '720p': [1280, 720],
  '1080p': [1920, 1080],
  '1440p': [2560, 1440],
  '2160p': [3840, 2160],
} as const
type Resolution = 'auto' | keyof typeof sizes
export interface RenderSettings {
  width: number
  height: number
  fast: boolean
  presentation?: Presentation
  fsrQuality?: FsrQuality
  fsrSharpness?: number
  probe?: boolean
  ssgi?: boolean
  bakedLighting?: string
}
const key = 'jr-eki.resolution'
let current: Resolution = 'auto'

function valid(value: string | null): value is Resolution {
  return value === 'auto' || (value !== null && Object.hasOwn(sizes, value))
}
try {
  const saved = localStorage.getItem(key)
  if (valid(saved)) current = saved
} catch {
  // Use a session preference when storage is blocked.
}

export function renderSize(width: number, height: number, ratio: number, mode: Resolution = current) {
  // Match physical pixels in auto mode, including browser zoom and desktop scaling.
  // Manual presets preserve the original pixel budget on non-16:9 displays.
  const long = Math.max(width, height)
  const short = Math.min(width, height)
  const scale =
    mode === 'auto'
      ? Math.min(ratio, 2560 / long, 1440 / short)
      : Math.min(8192 / long, Math.sqrt((sizes[mode][0] * sizes[mode][1]) / (width * height)))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

export let presentation: Presentation = 'gl'

export function presentationControl(select: HTMLSelectElement) {
  const storageKey = 'jr-eki.presentation'
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) {
      const migrated = normalizePresentation(saved)
      if ([...select.options].some((o) => o.value === migrated)) select.value = migrated
    }
  } catch {
    // The HTML default remains available.
  }
  presentation = normalizePresentation(select.value)
  select.addEventListener('change', () => {
    presentation = normalizePresentation(select.value)
    try {
      localStorage.setItem(storageKey, presentation)
    } catch {
      // This visit still uses the selected option.
    }
  })
}

type FsrUpdate = { fsrQuality?: string; fsrSharpness?: number }
const fsrProfiles = new Map<string, FsrUpdate>()

export function fsrPreferences(fast: boolean, update?: FsrUpdate) {
  const key = fast ? 'jr-eki.fsr.fast' : 'jr-eki.fsr.full'
  let saved = fsrProfiles.get(key)
  if (!saved) {
    try {
      saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    } catch {
      // Missing, malformed and blocked storage all use the original FSR defaults.
    }
  }
  const settings = {
    fsrQuality: fsrQuality(update?.fsrQuality ?? saved?.fsrQuality),
    fsrSharpness: fsrSharpness(update?.fsrSharpness ?? saved?.fsrSharpness),
  }
  fsrProfiles.set(key, settings)
  if (update) {
    try {
      localStorage.setItem(key, JSON.stringify(settings))
    } catch {
      // Keep both profiles for the rest of this session.
    }
  }
  return settings
}

export function fsrControls(group: HTMLElement, display: RenderSettings, signal: AbortSignal, redraw: () => void) {
  if (display.presentation !== 'fsr') return
  const quality = group.querySelector('select')!
  const sharpness = group.querySelector('input')!
  const readout = group.querySelector('output')!
  function sync(update?: FsrUpdate) {
    if (update && group.hidden) return
    const settings = fsrPreferences(display.fast, update)
    Object.assign(display, settings)
    quality.value = settings.fsrQuality
    const percent = Math.round(settings.fsrSharpness * 100)
    sharpness.valueAsNumber = percent
    readout.value = percent + '%'
    sharpness.setAttribute('aria-valuetext', readout.value)
    if (update) redraw()
  }
  quality.addEventListener('change', () => sync({ fsrQuality: quality.value }), { signal })
  sharpness.addEventListener('input', () => sync({ fsrSharpness: sharpness.valueAsNumber / 100 }), { signal })
  return () => sync()
}

const changes = new EventTarget()

export function savedSelect(
  select: HTMLSelectElement,
  key: string,
  signal: AbortSignal,
  apply: (value: string) => void,
) {
  try {
    const saved = localStorage.getItem(key)
    if (saved && [...select.options].some((o) => o.value === saved)) select.value = saved
  } catch {
    // The HTML default remains available.
  }
  apply(select.value)
  select.addEventListener(
    'change',
    () => {
      apply(select.value)
      try {
        localStorage.setItem(key, select.value)
      } catch {
        // This visit still uses the selected option.
      }
    },
    { signal },
  )
}

export function resolutionControl(
  select: HTMLSelectElement,
  onResize?: (width: number, height: number) => void,
  signal?: AbortSignal,
) {
  for (const [value, [w, h]] of Object.entries(sizes)) {
    const label = h === 1440 ? '2K' : h === 2160 ? '4K' : value
    select.add(new Option(label + ' · ' + w + ' × ' + h, value))
  }
  const readout = select.parentElement!.querySelector('output')!
  function update() {
    if (!innerWidth || !innerHeight) return
    select.value = current
    const { width, height } = renderSize(innerWidth, innerHeight, devicePixelRatio)
    readout.value = width + ' × ' + height
    onResize?.(width, height)
  }
  select.addEventListener(
    'change',
    () => {
      if (!valid(select.value)) return
      current = select.value
      try {
        localStorage.setItem(key, current)
      } catch {
        // The in-memory value still applies to both menus.
      }
      changes.dispatchEvent(new Event('change'))
    },
    { signal },
  )
  changes.addEventListener('change', update, { signal })
  window.addEventListener('resize', update, { signal })
  update()
}
