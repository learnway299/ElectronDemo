<script setup>
import { toggleShape, toggleVisible, useClock } from '../../features/clock/useClock.js'
import './menu.css'

const { visible, shape } = useClock()
</script>

<template>
  <div class="menu clock-menu" @pointerdown.stop>
    <button id="menu-clock" type="button" class="menu-item" role="switch" :aria-checked="visible" @click="toggleVisible">
      <span>时钟</span>
      <span class="switch" :class="{ on: visible }"><span class="thumb"></span></span>
    </button>
    <button
      v-if="visible"
      id="menu-clock-shape"
      type="button"
      class="menu-item"
      role="switch"
      :aria-checked="shape === 'circle'"
      @click="toggleShape"
    >
      <span>圆形</span>
      <span class="switch" :class="{ on: shape === 'circle' }"><span class="thumb"></span></span>
    </button>
  </div>
</template>
