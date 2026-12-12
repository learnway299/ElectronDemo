<script setup>
import { setGlassClarity, toggleGlass, toggleTheme, useAppearance } from '../../features/appearance/useAppearance.js'
import './menu.css'

const { theme, glass, glassClarity } = useAppearance()

function onClarity(event) {
  setGlassClarity(event.target.value)
}
</script>

<template>
  <div class="menu" @pointerdown.stop>
    <button id="menu-theme" type="button" class="menu-item" role="switch" :aria-checked="theme === 'night'" @click="toggleTheme">
      <span>主题</span>
      <span class="switch" :class="{ on: theme === 'night' }"><span class="thumb"></span></span>
    </button>
    <button id="menu-glass" type="button" class="menu-item" role="switch" :aria-checked="glass" @click="toggleGlass">
      <span>毛玻璃</span>
      <span class="switch" :class="{ on: glass }"><span class="thumb"></span></span>
    </button>
    <div class="menu-slider" :class="{ 'is-disabled': !glass }">
      <div class="menu-slider-label">
        <span>透明度</span>
        <span class="menu-slider-value">{{ glassClarity }}%</span>
      </div>
      <input
        id="menu-glass-clarity"
        type="range"
        min="0"
        max="100"
        :value="glassClarity"
        :disabled="!glass"
        :style="{ '--p': glassClarity + '%' }"
        aria-label="毛玻璃透明度"
        @input="onClarity"
      />
    </div>
  </div>
</template>
