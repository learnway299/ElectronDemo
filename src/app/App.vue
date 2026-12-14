<script setup>
import ChromeApp from './ChromeApp.vue'
import ClockApp from './ClockApp.vue'
import CoordsApp from './CoordsApp.vue'
import DragHintApp from './DragHintApp.vue'
import WaterApp from './WaterApp.vue'

const view = new URLSearchParams(window.location.search).get('view')
</script>

<template>
  <ChromeApp v-if="view === 'chrome'" />
  <ClockApp v-else-if="view === 'clock'" />
  <CoordsApp v-else-if="view === 'coords'" />
  <DragHintApp v-else-if="view === 'drag-hint'" />
  <WaterApp v-else />
</template>
