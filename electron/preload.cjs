const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('desktop', {
  getCapabilities: () => ipcRenderer.invoke('app:capabilities'),
  setAppearance: (payload) => ipcRenderer.invoke('window:appearance', payload),
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
  close: () => ipcRenderer.invoke('window:close'),
  setMenuOpen: (open) => ipcRenderer.send('menu:state', Boolean(open)),
  onDismissMenu: (callback) => {
    const listener = () => callback()
    ipcRenderer.on('window:dismiss-menu', listener)
    return () => ipcRenderer.removeListener('window:dismiss-menu', listener)
  },
  onMaximized: (callback) => {
    const listener = (_event, value) => callback(Boolean(value))
    ipcRenderer.on('window:maximized', listener)
    return () => ipcRenderer.removeListener('window:maximized', listener)
  },
  onMetrics: (callback) => {
    const listener = (_event, metrics) => callback(metrics)
    ipcRenderer.on('display:metrics', listener)
    return () => ipcRenderer.removeListener('display:metrics', listener)
  },
})
