const openIds = new Set()

function setMenuOpen(contents, open) {
  if (!contents || contents.isDestroyed()) return
  if (open === true) openIds.add(contents.id)
  else openIds.delete(contents.id)
}

function dismissContents(list) {
  for (const contents of list) {
    if (!contents || contents.isDestroyed()) continue
    if (!openIds.has(contents.id)) continue
    openIds.delete(contents.id)
    contents.send('window:dismiss-menu')
  }
}

function forgetContents(contents) {
  if (contents) openIds.delete(contents.id)
}

module.exports = { setMenuOpen, dismissContents, forgetContents }
