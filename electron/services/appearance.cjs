const SOLID = {
  night: '#1a1b1e',
  day: '#f4f5f7',
}

let appearance = { glass: false, theme: 'night' }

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

function readAppearance(next) {
  const source = next && typeof next === 'object' ? next : {}
  return {
    glass: source.glass === true,
    theme: source.theme === 'day' ? 'day' : 'night',
  }
}

function applyAppearance(win, next) {
  if (!win || win.isDestroyed()) return false
  appearance = readAppearance(next)
  const solid = SOLID[appearance.theme]

  if (process.platform === 'darwin') {
    win.setVibrancy(appearance.glass ? 'under-window' : null)
  }
  if (supportsAcrylic()) {
    win.setBackgroundMaterial(appearance.glass ? 'acrylic' : 'none')
  }

  if (usesTransparentWindow()) {
    win.setBackgroundColor('#00000000')
    return true
  }
  win.setBackgroundColor(appearance.glass ? '#00000000' : solid)
  return true
}

module.exports = {
  SOLID,
  appearance: () => appearance,
  glassBackend,
  usesTransparentWindow,
  applyAppearance,
}
