<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { startAppearance, useAppearance } from '../features/appearance/useAppearance.js'
import { startClock, stopClock, useClock } from '../features/clock/useClock.js'
import { startMenu, stopMenu } from '../features/menu/useMenu.js'
import { startWindowControls, stopWindowControls } from '../features/window/useWindowControls.js'
import FlipClock from '../ui/clock/FlipClock.vue'
import Stage from '../ui/stage/Stage.vue'
import TitleBar from '../ui/titlebar/TitleBar.vue'

const { theme, glass, glassAlpha } = useAppearance()
const { visible } = useClock()

onMounted(async () => {
  await startWindowControls()
  await startAppearance()
  startMenu()
  startClock()
})

onBeforeUnmount(() => {
  stopClock()
  stopMenu()
  stopWindowControls()
})
</script>

<template>
  <div class="window" :class="[`theme-${theme}`, glass ? 'glass-on' : 'glass-off']" :style="{ '--glass-alpha': glassAlpha }">
    <TitleBar />
    <Stage />
    <FlipClock v-if="visible" />
  </div>
</template>
