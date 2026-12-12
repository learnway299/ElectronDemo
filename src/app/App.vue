<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { startAppearance, useAppearance } from '../features/appearance/useAppearance.js'
import { startMenu, stopMenu } from '../features/menu/useMenu.js'
import { startWindowControls, stopWindowControls } from '../features/window/useWindowControls.js'
import Stage from '../ui/stage/Stage.vue'
import TitleBar from '../ui/titlebar/TitleBar.vue'

const { theme, glass, glassAlpha } = useAppearance()

onMounted(async () => {
  await startWindowControls()
  await startAppearance()
  startMenu()
})

onBeforeUnmount(() => {
  stopMenu()
  stopWindowControls()
})
</script>

<template>
  <div class="window" :class="[`theme-${theme}`, glass ? 'glass-on' : 'glass-off']" :style="{ '--glass-alpha': glassAlpha }">
    <TitleBar />
    <Stage />
  </div>
</template>
