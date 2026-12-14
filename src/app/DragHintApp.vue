<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { desktop } from '../features/desktop.js'
import { startAppearance, stopAppearance, useAppearance } from '../features/appearance/useAppearance.js'
import DragHint from '../ui/drag/DragHint.vue'
import '../ui/drag/drag-hint.css'

const title = ref('')
const mode = ref('split')
const { theme, glass, glassAlpha } = useAppearance()
let stopHint = () => {}

onMounted(async () => {
  await startAppearance()
  const api = desktop()
  if (!api?.onDragHint) return
  stopHint = api.onDragHint((hint) => {
    title.value = hint && typeof hint.title === 'string' ? hint.title : ''
    mode.value = hint && hint.mode === 'merge' ? 'merge' : 'split'
  })
})

onBeforeUnmount(() => {
  stopHint()
  stopHint = () => {}
  stopAppearance()
})
</script>

<template>
  <DragHint :title="title" :mode="mode" :theme="theme" :glass="glass" :glass-alpha="glassAlpha" />
</template>
