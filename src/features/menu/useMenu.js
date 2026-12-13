import { ref, watch } from 'vue'
import { desktop } from '../desktop.js'

const menuOpen = ref(false)
const clockMenuOpen = ref(false)

let listening = false
let stopDismiss = () => {}
let stopWatch = () => {}

export function useMenu() {
  return { menuOpen, clockMenuOpen }
}

export function toggleMenu() {
  const next = !menuOpen.value
  menuOpen.value = next
  if (next) clockMenuOpen.value = false
}

export function toggleClockMenu() {
  const next = !clockMenuOpen.value
  clockMenuOpen.value = next
  if (next) menuOpen.value = false
}

export function closeMenu() {
  menuOpen.value = false
  clockMenuOpen.value = false
}

function onKeyDown(event) {
  if (event.key === 'Escape') closeMenu()
}

function onWindowBlur() {
  closeMenu()
}

function onWindowPointerDown(event) {
  if (event.button !== 0 || (!menuOpen.value && !clockMenuOpen.value)) return
  const target = event.target
  if (!(target instanceof Element)) return
  if (target.closest('.menu, #menu-button, #clock-menu-button')) return
  closeMenu()
  if (target.closest('#stage')) event.stopPropagation()
}

export function startMenu() {
  if (listening) return
  listening = true
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('pointerdown', onWindowPointerDown, true)
  window.addEventListener('blur', onWindowBlur)
  stopDismiss = desktop()?.onDismissMenu(closeMenu) || (() => {})
  stopWatch = watch([menuOpen, clockMenuOpen], () => {
    desktop()?.setMenuOpen(menuOpen.value || clockMenuOpen.value)
  })
}

export function stopMenu() {
  if (!listening) return
  listening = false
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('pointerdown', onWindowPointerDown, true)
  window.removeEventListener('blur', onWindowBlur)
  stopDismiss()
  stopWatch()
  stopDismiss = () => {}
  stopWatch = () => {}
}
