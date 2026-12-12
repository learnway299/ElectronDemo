const path = require('path')
const { BrowserWindow, Menu, screen } = require('electron')
const { SOLID, appearance, applyAppearance, usesTransparentWindow } = require('../services/appearance.cjs')
const { dismissMenu, resetMenuSession } = require('./menu-session.cjs')

const LOGICAL_SIZE = 500
const MIN_WIDTH = 320
const MIN_HEIGHT = 200
const DEV_URL = process.env.ELECTRON_RENDERER_URL || 'http://127.0.0.1:5173'

let mainWindow = null

function emitMaximized(win) {
  if (win.isDestroyed() || win.webContents.isDestroyed()) return
  win.webContents.send('window:maximized', win.isMaximized())
}

function emitMetrics(win) {
  if (win.isDestroyed() || win.webContents.isDestroyed()) return
  const factor = screen.getDisplayMatching(win.getBounds()).scaleFactor
  win.webContents.send('display:metrics', { scaleFactor: factor })
}

function createWindow() {
  const transparent = usesTransparentWindow()
  const win = new BrowserWindow({
    width: LOGICAL_SIZE,
    height: LOGICAL_SIZE,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    center: true,
    useContentSize: true,
    frame: false,
    thickFrame: true,
    transparent,
    backgroundColor: transparent ? '#00000000' : SOLID[appearance().theme],
    hasShadow: true,
    resizable: true,
    maximizable: true,
    minimizable: true,
    closable: true,
    fullscreenable: false,
    show: false,
    autoHideMenuBar: true,
    roundedCorners: true,
    title: 'Electron Demo',
    ...(process.platform === 'darwin' ? { visualEffectState: 'active' } : {}),
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow = win
  Menu.setApplicationMenu(null)
  win.removeMenu()
  applyAppearance(win, appearance())

  const factor = screen.getPrimaryDisplay().scaleFactor
  const physical = Math.round(LOGICAL_SIZE * factor)
  console.log(`[demo] logical=${LOGICAL_SIZE}x${LOGICAL_SIZE} scaleFactor=${factor} physical≈${physical}x${physical}`)

  win.once('ready-to-show', () => {
    applyAppearance(win, appearance())
    win.setSize(LOGICAL_SIZE, LOGICAL_SIZE)
    win.show()
  })

  win.on('maximize', () => {
    emitMaximized(win)
    dismissMenu(win)
  })
  win.on('unmaximize', () => {
    emitMaximized(win)
    dismissMenu(win)
  })
  for (const name of ['will-move', 'will-resize', 'move', 'resize', 'minimize', 'blur']) {
    win.on(name, () => dismissMenu(win))
  }

  const onMetrics = () => emitMetrics(win)
  screen.on('display-metrics-changed', onMetrics)
  win.on('closed', () => {
    resetMenuSession()
    screen.removeListener('display-metrics-changed', onMetrics)
    if (mainWindow === win) mainWindow = null
  })

  win.webContents.on('did-finish-load', () => emitMetrics(win))
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.loadURL(DEV_URL)
  return win
}

module.exports = { createWindow }
