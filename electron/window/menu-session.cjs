let menuIsOpen = false

function setMenuOpen(open) {
  menuIsOpen = open === true
}

function resetMenuSession() {
  menuIsOpen = false
}

function dismissMenu(win) {
  if (!menuIsOpen || !win || win.isDestroyed() || win.webContents.isDestroyed()) return
  menuIsOpen = false
  win.webContents.send('window:dismiss-menu')
}

module.exports = { setMenuOpen, resetMenuSession, dismissMenu }
