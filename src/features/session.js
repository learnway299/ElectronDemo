import { desktop } from './desktop.js'

let pending = null

export function loadCapabilities() {
  if (!pending) {
    pending = (async () => {
      try {
        const api = desktop()
        if (!api) return null
        const caps = await api.getCapabilities()
        if (!caps || typeof caps.platform !== 'string') return null
        document.documentElement.dataset.glassBackend = caps.glassBackend === 'native' ? 'native' : 'css'
        document.documentElement.dataset.platform = caps.platform
        return caps
      } catch (error) {
        pending = null
        throw error
      }
    })()
  }
  return pending
}
