import { desktop } from '../desktop.js'

export function reportDrop(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  desktop()?.reportDrop({ x, y })
}
