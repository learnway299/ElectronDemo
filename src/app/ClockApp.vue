<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { startAppearance, stopAppearance, useAppearance } from '../features/appearance/useAppearance.js'
import { startClock, stopClock, useClock } from '../features/clock/useClock.js'
import { startMenu, stopMenu } from '../features/menu/useMenu.js'
import FlipClock from '../ui/clock/FlipClock.vue'
import ClockMenu from '../ui/menu/ClockMenu.vue'
import PageMenu from '../ui/menu/PageMenu.vue'

const { theme, glass, glassAlpha } = useAppearance()
const { visible } = useClock()

onMounted(async () => {
  await startAppearance()
  startMenu()
  startClock()
})

onBeforeUnmount(() => {
  stopClock()
  stopMenu()
  stopAppearance()
})
</script>

<template>
  <div class="window" :class="[`theme-${theme}`, glass ? 'glass-on' : 'glass-off']" :style="{ '--glass-alpha': glassAlpha }">
    <FlipClock v-if="visible" />
    <PageMenu>
      <ClockMenu />
    </PageMenu>
  </div>
</template>
