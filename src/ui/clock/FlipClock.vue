<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { placeClock, useClock } from '../../features/clock/useClock.js'
import FlipDigit from './FlipDigit.vue'
import './clock.css'

const { shape, x, y, digits } = useClock()
const root = ref(null)

let drag = null
let resizeObserver = null

function limits() {
  const node = root.value
  const frame = node?.closest('.window')
  if (!node || !frame) return null
  return {
    minY: 0,
    maxX: frame.clientWidth - node.offsetWidth,
    maxY: frame.clientHeight - node.offsetHeight,
  }
}

function clampNow() {
  const box = limits()
  if (!box) return
  placeClock(x.value, y.value, box)
}

function onPointerDown(event) {
  if (event.button !== 0) return
  drag = {
    pointerId: event.pointerId,
    clientX: event.clientX,
    clientY: event.clientY,
    x: x.value,
    y: y.value,
  }
  try {
    event.currentTarget.setPointerCapture(event.pointerId)
  } catch {
    drag = null
  }
}

function onPointerMove(event) {
  if (!drag || event.pointerId !== drag.pointerId) return
  const box = limits()
  if (!box) return
  placeClock(drag.x + event.clientX - drag.clientX, drag.y + event.clientY - drag.clientY, box)
}

function onPointerUp(event) {
  if (!drag || event.pointerId !== drag.pointerId) return
  drag = null
}

onMounted(() => {
  nextTick(clampNow)
  const frame = root.value?.closest('.window')
  if (!frame) return
  resizeObserver = new ResizeObserver(() => clampNow())
  resizeObserver.observe(frame)
})

watch(shape, () => nextTick(clampNow))

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  drag = null
})
</script>

<template>
  <div
    ref="root"
    class="flip-clock"
    :class="{ round: shape === 'round' }"
    :style="{ transform: `translate(${x}px, ${y}px)` }"
    role="group"
    aria-label="当前时间"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
  >
    <div class="flip-face">
      <FlipDigit :value="digits[0]" />
      <FlipDigit :value="digits[1]" />
      <span class="colon" aria-hidden="true"></span>
      <FlipDigit :value="digits[2]" />
      <FlipDigit :value="digits[3]" />
      <span class="colon" aria-hidden="true"></span>
      <FlipDigit :value="digits[4]" />
      <FlipDigit :value="digits[5]" />
    </div>
  </div>
</template>
