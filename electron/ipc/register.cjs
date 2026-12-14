const { ipcMain } = require('electron')
const { glassBackend } = require('../services/appearance.cjs')
const { setMenuOpen } = require('../window/menu-session.cjs')
const {
  appearance,
  windowForContents,
  frameControlAllowed,
  shellState,
  addPageFrom,
  activateFrom,
  closeTabFrom,
  dropTabFrom,
  hoverDragFrom,
  cancelDragFrom,
  insertAtFrom,
  setOverlayFrom,
  reportDropFrom,
  setAppearanceFrom,
} = require('../window/create-window.cjs')

function windowFrom(event) {
  return windowForContents(event.sender)
}

function registerIpc() {
  ipcMain.on('menu:state', (event, open) => {
    setMenuOpen(event.sender, open === true)
  })

  ipcMain.on('drops:report', (event, payload) => {
    reportDropFrom(event.sender, payload)
  })

  ipcMain.handle('app:capabilities', () => ({
    platform: process.platform,
    glassBackend: glassBackend(),
  }))

  ipcMain.handle('appearance:get', () => appearance())

  ipcMain.handle('window:appearance', (event, next) => setAppearanceFrom(event.sender, next))

  ipcMain.handle('shell:state', (event) => shellState(event.sender))

  ipcMain.handle('shell:add', (event, kind) => {
    addPageFrom(event.sender, kind)
  })

  ipcMain.handle('shell:activate', (event, pageId) => {
    activateFrom(event.sender, pageId)
  })

  ipcMain.handle('shell:close-tab', (event, pageId) => {
    closeTabFrom(event.sender, pageId)
  })

  ipcMain.handle('shell:drop-tab', (event, payload) => {
    dropTabFrom(event.sender, payload)
  })

  ipcMain.on('shell:drag-hover', (event, pageId) => {
    hoverDragFrom(event.sender, pageId)
  })

  ipcMain.on('shell:drag-cancel', (event) => {
    cancelDragFrom(event.sender)
  })

  ipcMain.on('shell:insert-at', (event, index) => {
    insertAtFrom(event.sender, index)
  })

  ipcMain.handle('shell:overlay', (event, open) => {
    setOverlayFrom(event.sender, open === true)
  })

  ipcMain.handle('window:minimize', (event) => {
    if (!frameControlAllowed()) return
    const win = windowFrom(event)
    if (win && !win.isDestroyed()) win.minimize()
  })

  ipcMain.handle('window:toggle-maximize', (event) => {
    if (!frameControlAllowed()) return
    const win = windowFrom(event)
    if (!win || win.isDestroyed()) return
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  })

  ipcMain.handle('window:close', (event) => {
    const win = windowFrom(event)
    if (win) win.close()
  })
}

module.exports = { registerIpc }
