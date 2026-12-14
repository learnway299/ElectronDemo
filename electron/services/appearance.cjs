const SOLID = {
  night: '#1a1b1e',
  day: '#f4f5f7',
}

let appearanceState = { glass: false, theme: 'night', clarity: 70 }

function supportsAcrylic() {
  if (process.platform !== 'win32') return false
  const build = Number(String(process.getSystemVersion()).split('.')[2] || 0)
  return build >= 22621
}

function glassBackend() {
  if (process.platform === 'darwin') return 'native'
  if (supportsAcrylic()) return 'native'
  return 'css'
}

function usesTransparentWindow() {
  return !(process.platform === 'win32' && supportsAcrylic())
}

function appearance() {
  return {
    glass: appearanceState.glass,
    theme: appearanceState.theme,
    clarity: appearanceState.clarity,
  }
}

function readAppearance(next) {
  const source = next && typeof next === 'object' ? next : {}
  const clarity = Number(source.clarity)
  return {
    glass: source.glass === true,
    theme: source.theme === 'day' ? 'day' : 'night',
    clarity: Number.isFinite(clarity)
      ? Math.min(100, Math.max(0, Math.round(clarity)))
      : appearanceState.clarity,
  }
}

function commitAppearance(next) {
  appearanceState = readAppearance(next)
  return appearance()
}

function startupMaterial() {
  return supportsAcrylic() && appearanceState.glass ? 'acrylic' : null
}

function paintAppearance(win) {
  if (!win || win.isDestroyed()) return false
  const solid = SOLID[appearanceState.theme]
  const glass = appearanceState.glass

  if (process.platform === 'darwin') {
    win.setVibrancy(glass ? 'under-window' : null)
  }
  if (supportsAcrylic()) {
    win.setBackgroundMaterial(glass ? 'acrylic' : 'none')
  }

  if (usesTransparentWindow() || glass) {
    win.setBackgroundColor('#00000000')
    return true
  }
  win.setBackgroundColor(solid)
  return true
}

module.exports = {
  SOLID,
  appearance,
  commitAppearance,
  paintAppearance,
  startupMaterial,
  glassBackend,
  usesTransparentWindow,
}
