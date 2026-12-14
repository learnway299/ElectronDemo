import { computed, ref } from 'vue'
import { desktop } from '../desktop.js'
import { loadCapabilities } from '../session.js'

const theme = ref('night')
const glass = ref(false)
const glassClarity = ref(70)

const glassAlpha = computed(() => (0.88 - (glassClarity.value / 100) * 0.76).toFixed(3))

let stopListen = () => {}
let clarityFrame = 0
let listening = false

function snapshot() {
  return { glass: glass.value, theme: theme.value, clarity: glassClarity.value }
}

function applySnapshot(next) {
  if (!next || typeof next !== 'object') return
  theme.value = next.theme === 'day' ? 'day' : 'night'
  glass.value = next.glass === true
  const clarity = Number(next.clarity)
  if (Number.isFinite(clarity)) {
    glassClarity.value = Math.min(100, Math.max(0, Math.round(clarity)))
  }
}

function pushAppearance() {
  const api = desktop()
  if (!api) return Promise.resolve(false)
  return api.setAppearance(snapshot())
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
  if (clarityFrame) return
  clarityFrame = requestAnimationFrame(() => {
    clarityFrame = 0
    pushAppearance()
  })
}

export async function startAppearance() {
  if (listening) return
  const api = desktop()
  if (!api?.getAppearance) return
  listening = true
  await loadCapabilities()
  stopListen = api.onAppearance(applySnapshot)
  applySnapshot(await api.getAppearance())
}

export function stopAppearance() {
  if (clarityFrame) cancelAnimationFrame(clarityFrame)
  clarityFrame = 0
  if (!listening) return
  listening = false
  stopListen()
  stopListen = () => {}
}
