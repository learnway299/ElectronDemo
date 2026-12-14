<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { startAppearance, stopAppearance, useAppearance } from '../features/appearance/useAppearance.js'
import { startMenu, stopMenu } from '../features/menu/useMenu.js'
import MenuPanel from '../ui/menu/MenuPanel.vue'
import PageMenu from '../ui/menu/PageMenu.vue'
import Stage from '../ui/stage/Stage.vue'

const { theme, glass, glassAlpha } = useAppearance()

onMounted(async () => {
  await startAppearance()
  startMenu()
})

onBeforeUnmount(() => {
  stopMenu()
  stopAppearance()
})
</script>

<template>
  <div class="window" :class="[`theme-${theme}`, glass ? 'glass-on' : 'glass-off']" :style="{ '--glass-alpha': glassAlpha }">
    <Stage />
    <PageMenu>
      <MenuPanel />
    </PageMenu>
  </div>
</template>
