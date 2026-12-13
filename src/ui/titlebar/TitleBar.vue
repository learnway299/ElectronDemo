<script setup>
import { toggleClockMenu, toggleMenu, useMenu } from '../../features/menu/useMenu.js'
import {
  closeWindow,
  minimizeWindow,
  onTitleDoubleClick,
  toggleMaximize,
  useWindowControls,
} from '../../features/window/useWindowControls.js'
import ClockMenu from '../menu/ClockMenu.vue'
import MenuPanel from '../menu/MenuPanel.vue'
import './titlebar.css'

const { menuOpen, clockMenuOpen } = useMenu()
const { maximized } = useWindowControls()
</script>

<template>
  <header class="titlebar" @dblclick="onTitleDoubleClick">
    <div class="menu-anchor">
      <button id="menu-button" type="button" class="menu-button" @click.stop="toggleMenu">
        <span>菜单</span>
        <span class="caret">{{ menuOpen ? '▴' : '▾' }}</span>
      </button>
      <MenuPanel v-if="menuOpen" />
    </div>
    <div class="menu-anchor">
      <button id="clock-menu-button" type="button" class="menu-button" @click.stop="toggleClockMenu">
        <span>时钟</span>
        <span class="caret">{{ clockMenuOpen ? '▴' : '▾' }}</span>
      </button>
      <ClockMenu v-if="clockMenuOpen" />
    </div>
    <div class="title-spacer"></div>
    <div class="caption">
      <button type="button" class="caption-button" aria-label="最小化" @click="minimizeWindow">
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8" /></svg>
      </button>
      <button type="button" class="caption-button" :aria-label="maximized ? '还原' : '最大化'" @click="toggleMaximize">
        <svg v-if="!maximized" viewBox="0 0 12 12" aria-hidden="true"><rect x="2.5" y="2.5" width="7" height="7" rx="0.5" /></svg>
        <svg v-else viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 3.5H9.5V8.5M3.5 4.5H8.5V9.5H3.5Z" /></svg>
      </button>
      <button type="button" class="caption-button close" aria-label="关闭" @click="closeWindow">
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3L3 9" /></svg>
      </button>
    </div>
  </header>
</template>
