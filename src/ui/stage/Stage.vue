<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { desktop } from '../../features/desktop.js'
import { createDrops } from '../../features/drops/drops.js'
import './stage.css'

const canvasRef = ref(null)

let drops = null
let resizeObserver = null
let stopMetrics = () => {}

function onPointerDown(event) {
  if (event.button !== 0) return
  const rect = event.currentTarget.getBoundingClientRect()
  drops?.spawn(event.clientX - rect.left, event.clientY - rect.top)
}

onMounted(() => {
  drops = createDrops(canvasRef.value)
  drops.layout()
  resizeObserver = new ResizeObserver(() => drops?.layout())
  resizeObserver.observe(canvasRef.value.parentElement)
  stopMetrics = desktop()?.onMetrics(() => drops?.layout()) || (() => {})
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  stopMetrics()
  drops?.dispose()
})
</script>

<template>
  <main id="stage" @pointerdown="onPointerDown">
    <canvas ref="canvasRef"></canvas>
    <p class="hint">点击空白处</p>
  </main>
</template>
