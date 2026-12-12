const { BrowserWindow, ipcMain } = require('electron')
const { applyAppearance, glassBackend } = require('../services/appearance.cjs')
const { setMenuOpen } = require('../window/menu-session.cjs')

function windowFrom(event) {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win || win.isDestroyed()) return null
  return win
}

function registerIpc() {
  ipcMain.on('menu:state', (_event, open) => {
    setMenuOpen(open === true)
  })

  ipcMain.handle('app:capabilities', () => ({
    platform: process.platform,
    glassBackend: glassBackend(),
  }))

  ipcMain.handle('window:appearance', (event, next) => {
    const win = windowFrom(event)
    if (!win) return false
    return applyAppearance(win, next)
  })

  ipcMain.handle('window:minimize', (event) => {
    const win = windowFrom(event)
    if (win) win.minimize()
  })

  ipcMain.handle('window:toggle-maximize', (event) => {
    const win = windowFrom(event)
    if (!win) return
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  })

  ipcMain.handle('window:close', (event) => {
    const win = windowFrom(event)
    if (win) win.close()
  })
}

module.exports = { registerIpc }
