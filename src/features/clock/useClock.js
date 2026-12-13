import { ref, watch } from 'vue'

const visible = ref(false)
const shape = ref('rect')
const x = ref(16)
const y = ref(56)
const digits = ref(['0', '0', '0', '0', '0', '0'])

let timeout = 0
let interval = 0
let stopWatch = () => {}

function readDigits(date = new Date()) {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return [...hours, ...minutes, ...seconds]
}

function tick() {
  digits.value = readDigits()
}

function disarm() {
  clearTimeout(timeout)
  clearInterval(interval)
  timeout = 0
  interval = 0
}

function arm() {
  disarm()
  tick()
  const delay = 1000 - (Date.now() % 1000)
  timeout = setTimeout(() => {
    tick()
    interval = setInterval(tick, 1000)
  }, delay)
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function useClock() {
  return { visible, shape, x, y, digits }
}

export function toggleVisible() {
  visible.value = !visible.value
}

export function toggleShape() {
  shape.value = shape.value === 'circle' ? 'rect' : 'circle'
}

export function placeClock(nextX, nextY, limits) {
  const minY = Math.min(limits.minY, Math.max(0, limits.maxY))
  x.value = clamp(nextX, 0, Math.max(0, limits.maxX))
  y.value = clamp(nextY, minY, Math.max(minY, limits.maxY))
}

export function startClock() {
  stopWatch()
  stopWatch = watch(visible, (on) => {
    if (on) arm()
    else disarm()
  }, { immediate: true })
}

export function stopClock() {
  stopWatch()
  stopWatch = () => {}
  disarm()
}
