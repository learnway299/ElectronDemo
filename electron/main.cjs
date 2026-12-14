const { app, BaseWindow } = require('electron')
const { createWindow } = require('./window/create-window.cjs')
const { registerIpc } = require('./ipc/register.cjs')

registerIpc()

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BaseWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  app.quit()
})
