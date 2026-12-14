<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { activatePage, addPage, closeAdd, closeTab, dragCancel, dragHover, dropTab, reportInsert, toggleAdd, useChrome } from '../../features/shell/useChrome.js'
import {
  closeWindow,
  minimizeWindow,
  onTitleDoubleClick,
  toggleMaximize,
  useWindowControls,
} from '../../features/window/useWindowControls.js'
import '../menu/menu.css'
import './titlebar.css'

const { tabs, addOpen, frameControls, drop, addable } = useChrome()
const { maximized } = useWindowControls()
const tabsRef = ref(null)
const dragging = ref(false)
const dragOrder = ref([])
const insertLeft = ref(0)

const shown = computed(() => {
  const source = dragging.value ? dragOrder.value : tabs.value.map((tab) => tab.id)
  return source.map((id) => tabs.value.find((tab) => tab.id === id)).filter(Boolean)
})

function place(order, pageId, clientX, container) {
  const buttons = [...container.querySelectorAll('[data-page]')]
  const without = order.filter((id) => id !== pageId)
  let index = without.length
  for (const button of buttons) {
    const id = button.dataset.page
    if (!id || id === pageId) continue
    const rect = button.getBoundingClientRect()
    if (clientX < rect.left + rect.width / 2) {
      index = without.indexOf(id)
      break
    }
  }
  const next = without.slice()
  next.splice(Math.max(0, index), 0, pageId)
  return next
}

function measureInsert() {
  const host = tabsRef.value
  if (!drop.value || !host) return null
  const origin = host.getBoundingClientRect().left
  const nodes = [...host.querySelectorAll('[data-page]')]
  let index = nodes.length
  let left = nodes.length ? nodes[nodes.length - 1].getBoundingClientRect().right - origin : 0
  for (let i = 0; i < nodes.length; i += 1) {
    const rect = nodes[i].getBoundingClientRect()
    if (drop.value.x < rect.left + rect.width / 2) {
      index = i
      left = rect.left - origin
      break
    }
  }
  return { index, left }
}

let reportedInsert = -1
let measureGeneration = 0

async function syncInsert() {
  const generation = ++measureGeneration
  await nextTick()
  if (generation !== measureGeneration) return
  const next = measureInsert()
  if (!next) {
    reportedInsert = -1
    insertLeft.value = 0
    return
  }
  insertLeft.value = next.left
  if (next.index !== reportedInsert) {
    reportedInsert = next.index
    reportInsert(next.index)
  }
}

watch(drop, () => {
  syncInsert()
})

function onTabPointerDown(event) {
  const target = event.target
  const tab = target instanceof Element ? target.closest('[data-page]') : null
  if (!tab || event.button !== 0 || tabs.value.length < 2) return
  if (target instanceof Element && target.closest('.tab-close')) return
  const pageId = tab.dataset.page
  const container = tabsRef.value
  if (!pageId || !container) return

  let order = tabs.value.map((item) => item.id)
  dragOrder.value = order.slice()
  dragging.value = true
  const startX = event.clientX
  const startY = event.clientY
  const pointerId = event.pointerId
  let armed = false
  let frame = 0

  function detach() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    container.removeEventListener('pointermove', onMove)
    container.removeEventListener('pointerup', finish)
    container.removeEventListener('pointercancel', cancel)
  }

  function onMove(ev) {
    if (ev.pointerId !== pointerId) return
    const travel = Math.hypot(ev.clientX - startX, ev.clientY - startY)
    if (!armed) {
      if (travel < 4) return
      armed = true
    }
    const rect = container.getBoundingClientRect()
    const inside = ev.clientX >= rect.left && ev.clientX <= rect.right
      && ev.clientY >= rect.top && ev.clientY <= rect.bottom
    if (inside) {
      order = place(order, pageId, ev.clientX, container)
      dragOrder.value = order
    }
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0
        if (armed) dragHover(pageId)
      })
    }
  }

  function finish(ev) {
    if (ev.pointerId !== pointerId) return
    const travel = Math.hypot(ev.clientX - startX, ev.clientY - startY)
    detach()
    dragging.value = false
    if (travel < 4) {
      activatePage(pageId)
      return
    }
    dropTab(pageId, order)
  }

  function cancel(ev) {
    if (ev.pointerId !== pointerId) return
    detach()
    dragging.value = false
    dragCancel()
  }

  container.addEventListener('pointermove', onMove)
  container.addEventListener('pointerup', finish)
  container.addEventListener('pointercancel', cancel)
  try {
    container.setPointerCapture(pointerId)
  } catch {
    detach()
    dragging.value = false
  }
}

function onDoubleClick(event) {
  if (frameControls.value !== 'active') return
  onTitleDoubleClick(event)
}

function onMinimize() {
  if (frameControls.value !== 'active') return
  closeAdd()
  minimizeWindow()
}

function onMaximize() {
  if (frameControls.value !== 'active') return
  closeAdd()
  toggleMaximize()
}

function onClose() {
  closeAdd()
  closeWindow()
}
</script>

<template>
  <header class="titlebar" @dblclick="onDoubleClick">
    <div ref="tabsRef" class="tabs" :class="{ 'tabs-live': tabs.length > 1 }" @pointerdown="onTabPointerDown">
      <div v-if="drop" class="tab tab-insert" :style="{ left: insertLeft + 'px' }">{{ drop.title }}</div>
      <div
        v-for="tab in shown"
        :key="tab.id"
        class="tab"
        role="tab"
        :aria-selected="tab.active"
        :data-page="tab.id"
      >
        <span>{{ tab.title }}</span>
        <button type="button" class="tab-close" aria-label="关闭标签" @pointerdown.stop @click.stop="closeTab(tab.id)">×</button>
      </div>
    </div>
    <div class="menu-anchor">
      <button id="add-button" type="button" class="add-button" aria-label="添加" @click.stop="toggleAdd">+</button>
      <div v-if="addOpen" class="menu add-menu" @pointerdown.stop>
        <button v-for="item in addable" :key="item.id" type="button" class="menu-item" @click="addPage(item.id)">{{ item.title }}</button>
      </div>
    </div>
    <div class="title-spacer"></div>
    <div class="caption">
      <button v-if="frameControls !== 'hidden'" type="button" class="caption-button" aria-label="最小化" :disabled="frameControls !== 'active'" @click="onMinimize">
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8" /></svg>
      </button>
      <button v-if="frameControls !== 'hidden'" type="button" class="caption-button" :aria-label="maximized ? '还原' : '最大化'" :disabled="frameControls !== 'active'" @click="onMaximize">
        <svg v-if="!maximized" viewBox="0 0 12 12" aria-hidden="true"><rect x="2.5" y="2.5" width="7" height="7" rx="0.5" /></svg>
        <svg v-else viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 3.5H9.5V8.5M3.5 4.5H8.5V9.5H3.5Z" /></svg>
      </button>
      <button type="button" class="caption-button close" aria-label="关闭" @click="onClose">
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3L3 9" /></svg>
      </button>
    </div>
  </header>
</template>
