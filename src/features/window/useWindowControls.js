import { ref } from 'vue'
import { desktop } from '../desktop.js'
import { closeMenu } from '../menu/useMenu.js'
import { loadCapabilities } from '../session.js'

const platform = ref('')
const maximized = ref(false)

let subscribed = false
let stopMaximized = () => {}

export function useWindowControls() {
  return { platform, maximized }
}

export function minimizeWindow() {
  closeMenu()
  desktop()?.minimize()
}

export function toggleMaximize() {
  closeMenu()
  desktop()?.toggleMaximize()
}

export function closeWindow() {
  closeMenu()
  desktop()?.close()
}

export function onTitleDoubleClick(event) {
  if (platform.value !== 'darwin') return
  if (event.target instanceof Element && event.target.closest('button, .menu, .tab, .add-button')) return
  toggleMaximize()
}

export async function startWindowControls() {
  const caps = await loadCapabilities()
  if (caps) platform.value = caps.platform
  const api = desktop()
  if (!api || subscribed) return
  subscribed = true
  stopMaximized = api.onMaximized((value) => {
    maximized.value = value
  })
}

export function stopWindowControls() {
  if (!subscribed) return
  subscribed = false
  stopMaximized()
  stopMaximized = () => {}
}
