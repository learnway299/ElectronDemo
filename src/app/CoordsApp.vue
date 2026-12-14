<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { startAppearance, stopAppearance, useAppearance } from '../features/appearance/useAppearance.js'
import { startCoords, stopCoords } from '../features/coords/useCoords.js'
import CoordsLabel from '../ui/coords/CoordsLabel.vue'

const { theme, glass, glassAlpha } = useAppearance()

onMounted(async () => {
  await startAppearance()
  startCoords()
})

onBeforeUnmount(() => {
  stopCoords()
  stopAppearance()
})
</script>

<template>
  <div class="window" :class="[`theme-${theme}`, glass ? 'glass-on' : 'glass-off']" :style="{ '--glass-alpha': glassAlpha }">
    <CoordsLabel />
  </div>
</template>
