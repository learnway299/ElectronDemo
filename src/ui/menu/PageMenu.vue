<script setup>
import { toggleMenu, useMenu } from '../../features/menu/useMenu.js'
import './menu.css'

defineProps({
  label: { type: String, default: '菜单' },
})

const { menuOpen } = useMenu()
</script>

<template>
  <div class="page-menu">
    <button id="menu-button" type="button" class="menu-button" @click.stop="toggleMenu">
      <span>{{ label }}</span>
      <span class="caret">{{ menuOpen ? '▴' : '▾' }}</span>
    </button>
    <slot v-if="menuOpen" />
  </div>
</template>
