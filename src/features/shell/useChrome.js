import { ref } from 'vue'
import { desktop } from '../desktop.js'

const tabs = ref([])
const addOpen = ref(false)
const frameControls = ref('active')
const drop = ref(null)
const addable = ref([])

let listening = false
let stopState = () => {}
let stopDismiss = () => {}

function readDrop(dropState) {
  if (!dropState || typeof dropState.title !== 'string') return null
  const x = Number(dropState.x)
  if (!Number.isFinite(x)) return null
  return { title: dropState.title, x }
}

function applyState(state) {
  if (!state || !Array.isArray(state.tabs)) return
  tabs.value = state.tabs.filter((tab) => tab && typeof tab.id === 'string' && typeof tab.title === 'string')
  frameControls.value = state.frameControls === 'inert' || state.frameControls === 'hidden'
    ? state.frameControls
    : 'active'
  drop.value = readDrop(state.drop)
  addable.value = Array.isArray(state.addable)
    ? state.addable.filter((item) => item && typeof item.id === 'string' && typeof item.title === 'string')
    : []
}

async function setAddOpen(open) {
  const api = desktop()
  if (!api) return
  if (open) await api.setOverlay(true)
  addOpen.value = open
  api.setMenuOpen(open)
  if (!open) await api.setOverlay(false)
}

export function useChrome() {
  return { tabs, addOpen, frameControls, drop, addable }
}

export function toggleAdd() {
  return setAddOpen(!addOpen.value)
}

export function closeAdd() {
  if (!addOpen.value) return Promise.resolve()
  return setAddOpen(false)
}

export function addPage(kind) {
  closeAdd()
  return desktop()?.addPage(kind)
}

export function activatePage(pageId) {
  return desktop()?.activatePage(pageId)
}

export function closeTab(pageId) {
  return desktop()?.closePage(pageId)
}

export function dropTab(pageId, order) {
  return desktop()?.dropTab({ pageId, order })
}

export function dragHover(pageId) {
  desktop()?.dragHover(pageId)
}

export function dragCancel() {
  desktop()?.dragCancel()
}

export function reportInsert(index) {
  desktop()?.reportInsert(index)
}

function onKeyDown(event) {
  if (event.key === 'Escape') closeAdd()
}

function onPointerDown(event) {
  if (!addOpen.value || event.button !== 0) return
  const target = event.target
  if (!(target instanceof Element)) return
  if (target.closest('.add-menu, #add-button')) return
  closeAdd()
}

export async function startChrome() {
  if (listening) return
  const api = desktop()
  if (!api?.getShellState) return
  listening = true
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('pointerdown', onPointerDown, true)
  stopState = api.onShellState(applyState)
  stopDismiss = api.onDismissMenu(() => {
    addOpen.value = false
    api.setOverlay(false)
  })
  applyState(await api.getShellState())
}

export function stopChrome() {
  if (!listening) return
  listening = false
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('pointerdown', onPointerDown, true)
  stopState()
  stopDismiss()
  stopState = () => {}
  stopDismiss = () => {}
}
