<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { startAppearance, stopAppearance, useAppearance } from '../features/appearance/useAppearance.js'
import { closeAdd, startChrome, stopChrome, useChrome } from '../features/shell/useChrome.js'
import { startWindowControls, stopWindowControls } from '../features/window/useWindowControls.js'
import TitleBar from '../ui/titlebar/TitleBar.vue'

const { theme, glass, glassAlpha } = useAppearance()
const { addOpen } = useChrome()

onMounted(async () => {
  await startWindowControls()
  await startAppearance()
  await startChrome()
})

onBeforeUnmount(() => {
  stopChrome()
  stopAppearance()
  stopWindowControls()
})
</script>

<template>
  <div class="window chrome-window" :class="[`theme-${theme}`, glass ? 'glass-on' : 'glass-off']" :style="{ '--glass-alpha': glassAlpha }">
    <TitleBar />
    <div v-if="addOpen" class="chrome-catcher" @pointerdown="closeAdd"></div>
  </div>
</template>
