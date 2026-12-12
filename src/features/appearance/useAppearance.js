import { computed, ref } from 'vue'
import { desktop } from '../desktop.js'
import { loadCapabilities } from '../session.js'

const theme = ref('night')
const glass = ref(false)
const glassClarity = ref(70)

const glassAlpha = computed(() => (0.88 - (glassClarity.value / 100) * 0.76).toFixed(3))

function pushAppearance() {
  const api = desktop()
  if (!api) return Promise.resolve(false)
  return api.setAppearance({ glass: glass.value, theme: theme.value })
}

export function useAppearance() {
  return { theme, glass, glassClarity, glassAlpha }
}

export function toggleTheme() {
  theme.value = theme.value === 'night' ? 'day' : 'night'
  return pushAppearance()
}

export function toggleGlass() {
  glass.value = !glass.value
  return pushAppearance()
}

export function setGlassClarity(value) {
  const next = Number(value)
  if (!Number.isFinite(next)) return
  glassClarity.value = Math.min(100, Math.max(0, Math.round(next)))
}

export async function startAppearance() {
  await loadCapabilities()
  await pushAppearance()
}
