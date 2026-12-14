import { ref } from 'vue'
import { desktop } from '../desktop.js'

const points = ref([])
let seq = 0
let stopPoint = () => {}
let listening = false

export function useCoords() {
  return { points }
}

export function startCoords() {
  if (listening) return
  const api = desktop()
  if (!api?.onDropPoint) return
  listening = true
  stopPoint = api.onDropPoint((point) => {
    const x = Math.round(Number(point?.x))
    const y = Math.round(Number(point?.y))
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    points.value = [{ id: ++seq, x, y }, ...points.value].slice(0, 3)
  })
}

export function stopCoords() {
  if (!listening) return
  listening = false
  stopPoint()
  stopPoint = () => {}
}
