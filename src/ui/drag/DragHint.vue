<script setup>
defineProps({
  title: { type: String, default: '' },
  mode: { type: String, default: 'split' },
  theme: { type: String, default: 'night' },
  glass: { type: Boolean, default: false },
  glassAlpha: { type: String, default: '0.35' },
})
</script>

<template>
  <div
    class="window hint-window"
    :class="[`theme-${theme}`, glass ? 'glass-on' : 'glass-off']"
    :style="{ '--glass-alpha': glassAlpha }"
  >
    <div v-if="mode === 'merge'" class="hint-chip">{{ title }}</div>
    <div v-else class="hint-card">
      <div class="hint-bar" aria-hidden="true">
        <span class="hint-dot"></span>
        <span class="hint-dot"></span>
        <span class="hint-dot"></span>
      </div>
      <div class="hint-title">{{ title }}</div>
    </div>
  </div>
</template>
