const { contextBridge, ipcRenderer } = require('electron')

function subscribe(channel, callback, map) {
  const listener = (_event, payload) => callback(map ? map(payload) : undefined)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

contextBridge.exposeInMainWorld('desktop', {
  getCapabilities: () => ipcRenderer.invoke('app:capabilities'),
  getAppearance: () => ipcRenderer.invoke('appearance:get'),
  setAppearance: (payload) => ipcRenderer.invoke('window:appearance', payload),
  onAppearance: (callback) => subscribe('appearance:state', callback, (state) => state),
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
  close: () => ipcRenderer.invoke('window:close'),
  setMenuOpen: (open) => ipcRenderer.send('menu:state', Boolean(open)),
  onDismissMenu: (callback) => subscribe('window:dismiss-menu', callback),
  onMaximized: (callback) => subscribe('window:maximized', callback, (value) => Boolean(value)),
  onMetrics: (callback) => subscribe('display:metrics', callback, (metrics) => metrics),
  getShellState: () => ipcRenderer.invoke('shell:state'),
  onShellState: (callback) => subscribe('shell:state', callback, (state) => state),
  addPage: (kind) => ipcRenderer.invoke('shell:add', kind),
  activatePage: (pageId) => ipcRenderer.invoke('shell:activate', pageId),
  closePage: (pageId) => ipcRenderer.invoke('shell:close-tab', pageId),
  dropTab: (payload) => ipcRenderer.invoke('shell:drop-tab', payload),
  dragHover: (pageId) => ipcRenderer.send('shell:drag-hover', pageId),
  dragCancel: () => ipcRenderer.send('shell:drag-cancel'),
  reportInsert: (index) => ipcRenderer.send('shell:insert-at', index),
  onDragHint: (callback) => subscribe('shell:hint', callback, (hint) => hint),
  setOverlay: (open) => ipcRenderer.invoke('shell:overlay', Boolean(open)),
  reportDrop: (payload) => ipcRenderer.send('drops:report', payload),
  onDropPoint: (callback) => subscribe('drops:point', callback, (point) => point),
})
