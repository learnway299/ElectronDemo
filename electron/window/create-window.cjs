const path = require('path')
const { BaseWindow, Menu, WebContentsView, screen } = require('electron')
const { appearance, commitAppearance, paintAppearance, startupMaterial, usesTransparentWindow, SOLID } = require('../services/appearance.cjs')
const { dismissContents, forgetContents } = require('./menu-session.cjs')

const LOGICAL_SIZE = 500
const MIN_WIDTH = 320
const MIN_HEIGHT = 200
const CHROME = 40
const DEV_URL = process.env.ELECTRON_RENDERER_URL || 'http://127.0.0.1:5173'
const TITLES = { water: '水滴', clock: '时钟', coords: '坐标' }
const PAGE_ORDER = ['water', 'clock', 'coords']

const windows = new Map()
const pages = new Map()
const hosts = new Map()
const stack = []
let nextWindowId = 1
let visual = null
let hint = null
let slideQueued = false
let menuCleared = false
let loggedMetrics = false

function viewPreferences() {
  return {
    preload: path.join(__dirname, '..', 'preload.cjs'),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    backgroundThrottling: false,
  }
}

function pageUrl(view) {
  return `${DEV_URL}/?view=${view}`
}

function liveRecord(windowId) {
  const record = windows.get(windowId)
  if (!record || record.win.isDestroyed()) return null
  return record
}

function pageIdOf(contents) {
  const host = hosts.get(contents.id)
  if (!host || host.kind !== 'page') return null
  return host.pageId
}

function recordFromChrome(contents) {
  const host = hosts.get(contents.id)
  if (!host || host.kind !== 'chrome') return null
  return liveRecord(host.windowId)
}

function windowForContents(contents) {
  const host = hosts.get(contents.id)
  if (!host) return null
  if (host.kind === 'chrome') return liveRecord(host.windowId)?.win || null
  const page = pages.get(host.pageId)
  if (!page) return null
  return liveRecord(page.windowId)?.win || null
}

function windowContents(record) {
  const list = []
  if (record.chrome && !record.chrome.webContents.isDestroyed()) list.push(record.chrome.webContents)
  for (const id of record.tabs) {
    const page = pages.get(id)
    if (page && !page.view.webContents.isDestroyed()) list.push(page.view.webContents)
  }
  return list
}

function sendAppearance(contents) {
  if (!contents || contents.isDestroyed()) return
  contents.send('appearance:state', appearance())
}

function syncWindowSurface(record) {
  if (!record || record.closing || record.win.isDestroyed()) return
  paintAppearance(record.win)
  if (record.chrome) {
    try { record.chrome.setBackgroundColor('#00000000') } catch { /* view already released */ }
  }
  for (const id of record.tabs) {
    const page = pages.get(id)
    if (!page?.view) continue
    try { page.view.setBackgroundColor('#00000000') } catch { /* view already released */ }
  }
}

function broadcastAppearance() {
  for (const record of windows.values()) {
    if (record.win.isDestroyed()) continue
    for (const contents of windowContents(record)) sendAppearance(contents)
  }
  if (hint && hint.ready && !hint.view.webContents.isDestroyed()) {
    sendAppearance(hint.view.webContents)
  }
}

function raise(id) {
  const index = stack.indexOf(id)
  if (index >= 0) stack.splice(index, 1)
  stack.push(id)
}

function unstack(id) {
  const index = stack.indexOf(id)
  if (index >= 0) stack.splice(index, 1)
}

function loneWindow() {
  let count = 0
  for (const record of windows.values()) {
    if (!record.closing && !record.win.isDestroyed()) count += 1
  }
  return count === 1
}

function frameControlsFor(record) {
  if (loneWindow()) return 'active'
  if (record.tabs.length > 1) return 'inert'
  return 'hidden'
}

function chromePayload(record) {
  return {
    tabs: record.tabs.map((id) => ({
      id,
      title: TITLES[id],
      active: id === record.active,
    })),
    frameControls: frameControlsFor(record),
    addable: PAGE_ORDER.filter((id) => !pages.has(id)).map((id) => ({ id, title: TITLES[id] })),
    drop: visual && visual.mode === 'merge' && visual.targetId === record.id
      ? { title: TITLES[visual.pageId] || '', x: visual.x }
      : null,
  }
}

function pushChrome(record) {
  if (!record || record.closing || !record.chrome || record.win.isDestroyed()) return
  const contents = record.chrome.webContents
  if (contents.isDestroyed()) return
  contents.send('shell:state', chromePayload(record))
}

function applyFramePolicy() {
  const allowed = loneWindow()
  for (const record of windows.values()) {
    if (record.closing || record.win.isDestroyed()) continue
    record.win.setMinimizable(allowed)
    record.win.setMaximizable(allowed)
    if (!allowed && record.win.isMaximized()) record.win.unmaximize()
  }
}

function pushAllChrome() {
  applyFramePolicy()
  for (const record of windows.values()) pushChrome(record)
}

function emitMaximized(record) {
  const contents = record.chrome.webContents
  if (record.win.isDestroyed() || contents.isDestroyed()) return
  contents.send('window:maximized', record.win.isMaximized())
}

function emitMetricsFor(page) {
  const record = liveRecord(page.windowId)
  if (!record) return
  const contents = page.view.webContents
  if (contents.isDestroyed()) return
  const factor = screen.getDisplayMatching(record.win.getBounds()).scaleFactor
  contents.send('display:metrics', { scaleFactor: factor })
}

function layout(record) {
  if (record.win.isDestroyed()) return
  const [width, height] = record.win.getContentSize()
  const safeWidth = Math.max(0, width)
  const chromeHeight = record.overlay ? Math.max(0, height) : CHROME
  record.chrome.setBounds({ x: 0, y: 0, width: safeWidth, height: chromeHeight })
  const contentHeight = Math.max(0, height - CHROME)
  for (const id of record.tabs) {
    const page = pages.get(id)
    if (!page) continue
    const active = id === record.active
    page.view.setVisible(active)
    if (active) {
      page.view.setBounds({ x: 0, y: CHROME, width: safeWidth, height: contentHeight })
    }
  }
}

function placeNear(point, width, height) {
  const area = screen.getDisplayNearestPoint(point).workArea
  const x = Math.min(Math.max(area.x, Math.round(point.x - 100)), area.x + area.width - width)
  const y = Math.min(Math.max(area.y, Math.round(point.y - 12)), area.y + area.height - height)
  return { x, y }
}

function sameOrder(order, tabs) {
  if (!Array.isArray(order) || order.length !== tabs.length) return false
  const seen = new Set()
  for (const id of order) {
    if (typeof id !== 'string' || !tabs.includes(id) || seen.has(id)) return false
    seen.add(id)
  }
  return true
}

function contentBoundsOf(record) {
  return record.win.getContentBounds()
}

function inTabStrip(bounds, point) {
  return point.x >= bounds.x && point.x < bounds.x + bounds.width
    && point.y >= bounds.y && point.y < bounds.y + CHROME
}

function captionWidth(record) {
  return frameControlsFor(record) === 'hidden' ? 46 : 138
}

function stripTarget(point, ignoreId) {
  for (let i = stack.length - 1; i >= 0; i -= 1) {
    const record = liveRecord(stack[i])
    if (!record || record.id === ignoreId || record.closing) continue
    const bounds = contentBoundsOf(record)
    if (!inTabStrip(bounds, point)) continue
    if (point.x >= bounds.x + bounds.width - captionWidth(record)) continue
    return { record, x: point.x - bounds.x }
  }
  return null
}

function adoptView(contents, host) {
  hosts.set(contents.id, host)
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
}

function createPage(kind, windowId) {
  const view = new WebContentsView({ webPreferences: viewPreferences() })
  view.setBackgroundColor('#00000000')
  const page = { id: kind, view, windowId }
  pages.set(kind, page)
  const contents = view.webContents
  adoptView(contents, { kind: 'page', pageId: kind })
  contents.on('did-finish-load', () => {
    sendAppearance(contents)
    const current = pages.get(kind)
    if (!current?.view) return
    try { current.view.setBackgroundColor('#00000000') } catch { /* view already released */ }
    const host = liveRecord(current.windowId)
    if (host) syncWindowSurface(host)
    if (kind === 'water') emitMetricsFor(current)
  })
  contents.loadURL(pageUrl(kind))
  return page
}

function closePage(pageId, { closingWindow = false } = {}) {
  const page = pages.get(pageId)
  if (!page) return
  const record = windows.get(page.windowId)
  pages.delete(pageId)
  const contents = page.view.webContents
  hosts.delete(contents.id)
  forgetContents(contents)
  if (record && !record.win.isDestroyed()) {
    record.tabs = record.tabs.filter((id) => id !== pageId)
    if (record.active === pageId) record.active = record.tabs[record.tabs.length - 1] || null
    record.win.contentView.removeChildView(page.view)
  }
  if (!contents.isDestroyed()) contents.close({ waitForBeforeUnload: false })
  page.view = null
  if (!record || closingWindow || record.win.isDestroyed()) return
  if (record.tabs.length === 0) {
    record.win.close()
    pushAllChrome()
    return
  }
  layout(record)
  pushAllChrome()
}

function movePage(page, record, insertAt) {
  const from = windows.get(page.windowId)
  if (from && from !== record && !from.win.isDestroyed()) {
    from.tabs = from.tabs.filter((id) => id !== page.id)
    if (from.active === page.id) from.active = from.tabs[from.tabs.length - 1] || null
    from.win.contentView.removeChildView(page.view)
  }
  page.windowId = record.id
  if (!record.tabs.includes(page.id)) {
    const at = Number.isInteger(insertAt)
      ? Math.min(record.tabs.length, Math.max(0, insertAt))
      : record.tabs.length
    record.tabs.splice(at, 0, page.id)
  }
  record.active = page.id
  record.win.contentView.addChildView(page.view)
  record.win.contentView.addChildView(record.chrome)
  layout(record)
  if (from && from !== record && !from.win.isDestroyed()) {
    if (from.tabs.length === 0) from.win.close()
    else layout(from)
  }
  pushAllChrome()
}

function attachNew(record, kind) {
  const page = createPage(kind, record.id)
  record.tabs.push(kind)
  record.active = kind
  record.win.contentView.addChildView(page.view)
  record.win.contentView.addChildView(record.chrome)
  layout(record)
  pushAllChrome()
}

function openWindow(options) {
  if (!menuCleared) {
    menuCleared = true
    Menu.setApplicationMenu(null)
  }
  if (!loggedMetrics) {
    loggedMetrics = true
    const factor = screen.getPrimaryDisplay().scaleFactor
    const physical = Math.round(LOGICAL_SIZE * factor)
    console.log(`[demo] logical=${LOGICAL_SIZE}x${LOGICAL_SIZE} scaleFactor=${factor} physical≈${physical}x${physical}`)
  }

  const transparent = usesTransparentWindow()
  const material = startupMaterial()
  const win = new BaseWindow({
    width: options.width,
    height: options.height,
    x: options.x,
    y: options.y,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    center: options.center === true,
    useContentSize: true,
    frame: false,
    thickFrame: true,
    transparent,
    backgroundColor: transparent || appearance().glass ? '#00000000' : SOLID[appearance().theme],
    ...(material ? { backgroundMaterial: material } : {}),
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
  })

  const chrome = new WebContentsView({ webPreferences: viewPreferences() })
  chrome.setBackgroundColor('#00000000')
  const record = {
    id: nextWindowId,
    win,
    chrome,
    tabs: [],
    active: null,
    overlay: false,
    closing: false,
    onMetrics: () => {},
  }
  nextWindowId += 1
  windows.set(record.id, record)
  win.contentView.addChildView(chrome)
  adoptView(chrome.webContents, { kind: 'chrome', windowId: record.id })
  chrome.webContents.loadURL(pageUrl('chrome'))
  paintAppearance(win)
  win.removeMenu()
  raise(record.id)

  chrome.webContents.on('did-finish-load', () => {
    if (win.isDestroyed()) return
    layout(record)
    sendAppearance(chrome.webContents)
    pushChrome(record)
    emitMaximized(record)
    if (!win.isVisible()) win.show()
  })
  win.on('show', () => {
    raise(record.id)
    layout(record)
    syncWindowSurface(record)
  })
  win.on('focus', () => {
    raise(record.id)
    syncWindowSurface(record)
  })

  record.onMetrics = () => {
    const water = pages.get('water')
    if (water && water.windowId === record.id) emitMetricsFor(water)
  }
  screen.on('display-metrics-changed', record.onMetrics)

  const dismiss = () => {
    if (record.overlay) {
      record.overlay = false
      layout(record)
    }
    dismissContents(windowContents(record))
  }
  win.on('maximize', () => {
    emitMaximized(record)
    layout(record)
    dismiss()
  })
  win.on('unmaximize', () => {
    emitMaximized(record)
    layout(record)
    dismiss()
  })
  win.on('resize', () => layout(record))
  for (const name of ['will-move', 'will-resize', 'move', 'resize', 'minimize']) {
    win.on(name, dismiss)
  }
  win.on('blur', () => {
    dismiss()
    syncWindowSurface(record)
    setImmediate(() => syncWindowSurface(record))
  })
  win.on('will-move', () => {
    if (record.closing || record.tabs.length !== 1 || !record.win.isFocused()) return
    record.slide = true
  })
  win.on('move', () => {
    if (record.slide) queueSlide(record)
  })
  win.on('moved', () => {
    if (!record.slide) return
    finishSlide(record)
  })

  win.on('close', () => {
    if (record.closing) return
    record.closing = true
    record.slide = false
    if (visual && (visual.targetId === record.id || pages.get(visual.pageId)?.windowId === record.id)) {
      applyVisual(null)
    }
    for (const id of [...record.tabs]) closePage(id, { closingWindow: true })
    const chromeContents = chrome.webContents
    forgetContents(chromeContents)
    hosts.delete(chromeContents.id)
    if (!chromeContents.isDestroyed()) chromeContents.close({ waitForBeforeUnload: false })
    record.chrome = null
  })
  win.on('closed', () => {
    screen.removeListener('display-metrics-changed', record.onMetrics)
    record.onMetrics = () => {}
    windows.delete(record.id)
    unstack(record.id)
    if (windows.size === 0) destroyHint()
    pushAllChrome()
  })

  return record
}

function createWindow() {
  const record = openWindow({
    width: LOGICAL_SIZE,
    height: LOGICAL_SIZE,
    center: true,
  })
  attachNew(record, 'water')
  return record.win
}

function reveal(record) {
  if (record.win.isMinimized()) record.win.restore()
  record.win.show()
  record.win.focus()
}

function addPageFrom(contents, kind) {
  const record = recordFromChrome(contents)
  if (!record || !PAGE_ORDER.includes(kind)) return
  const existing = pages.get(kind)
  if (existing) {
    const owner = liveRecord(existing.windowId)
    if (!owner) return
    owner.active = kind
    layout(owner)
    pushChrome(owner)
    reveal(owner)
    return
  }
  attachNew(record, kind)
}

function activateFrom(contents, pageId) {
  const record = recordFromChrome(contents)
  if (!record || !record.tabs.includes(pageId)) return
  record.active = pageId
  layout(record)
  pushChrome(record)
}

function closeTabFrom(contents, pageId) {
  const record = recordFromChrome(contents)
  if (!record || !record.tabs.includes(pageId)) return
  closePage(pageId)
}

function applyVisual(next) {
  if (next && next.mode === 'merge' && visual && visual.mode === 'merge' && visual.targetId === next.targetId) {
    next.insertAt = visual.insertAt
  }
  const prev = visual
  const prevId = prev && prev.mode === 'merge' ? prev.targetId : null
  const nextId = next && next.mode === 'merge' ? next.targetId : null
  visual = next
  if (prevId && prevId !== nextId) {
    const previous = windows.get(prevId)
    if (previous) pushChrome(previous)
  }
  if (next && nextId && (nextId !== prevId || !prev || prev.x !== next.x || prev.pageId !== next.pageId)) {
    const target = windows.get(nextId)
    if (target) pushChrome(target)
  }
  if (next && next.mode === 'split') showHint(next.pageId, next.point, 'split')
  else if (next && next.cue) showHint(next.pageId, next.point, 'merge')
  else hideSplit()
}

function queueSlide(record) {
  if (slideQueued) return
  slideQueued = true
  setImmediate(() => {
    slideQueued = false
    if (!record.slide || record.closing || record.win.isDestroyed() || record.tabs.length !== 1) return
    const point = screen.getCursorScreenPoint()
    const hit = stripTarget(point, record.id)
    if (!hit) applyVisual(null)
    else applyVisual({
      mode: 'merge',
      targetId: hit.record.id,
      pageId: record.tabs[0],
      x: hit.x,
      cue: true,
      point,
    })
  })
}

function finishSlide(record) {
  record.slide = false
  if (record.closing || record.win.isDestroyed() || record.tabs.length !== 1) {
    applyVisual(null)
    return
  }
  const pageId = record.tabs[0]
  const point = screen.getCursorScreenPoint()
  const hit = stripTarget(point, record.id)
  const insertAt = visual && visual.mode === 'merge' && hit && visual.targetId === hit.record.id
    ? visual.insertAt
    : undefined
  applyVisual(null)
  const page = pages.get(pageId)
  if (!hit || !page) return
  const target = hit.record
  setImmediate(() => {
    if (!page.view || target.win.isDestroyed()) return
    movePage(page, target, insertAt)
    reveal(target)
  })
}

function ensureHint() {
  if (hint && !hint.win.isDestroyed()) return hint
  try {
    const width = 188
    const height = 72
    const win = new BaseWindow({
      width,
      height,
      frame: false,
      thickFrame: false,
      transparent: true,
      backgroundColor: '#00000000',
      focusable: false,
      resizable: false,
      movable: true,
      minimizable: false,
      maximizable: false,
      closable: false,
      show: false,
      hasShadow: true,
      roundedCorners: true,
      alwaysOnTop: true,
      title: 'Electron Demo',
    })
    win.setIgnoreMouseEvents(true)
    const view = new WebContentsView({ webPreferences: viewPreferences() })
    view.setBackgroundColor('#00000000')
    win.contentView.addChildView(view)
    view.setBounds({ x: 0, y: 0, width, height })
    const created = { win, view, ready: false, title: '', mode: 'split' }
    hint = created
    view.webContents.on('did-finish-load', () => {
      if (!hint || hint.win.isDestroyed()) return
      hint.ready = true
      view.setBounds({ x: 0, y: 0, width, height })
      sendAppearance(view.webContents)
      view.webContents.send('shell:hint', { title: hint.title, mode: hint.mode || 'split' })
    })
    view.webContents.loadURL(pageUrl('drag-hint'))
    return hint
  } catch (error) {
    console.warn('[demo] drag hint', error && error.message)
    return null
  }
}

function showHint(pageId, point, mode) {
  const preview = ensureHint()
  if (!preview || preview.win.isDestroyed() || !point) return
  const title = TITLES[pageId] || ''
  const changed = preview.title !== title || preview.mode !== mode
  preview.title = title
  preview.mode = mode
  if (changed && preview.ready && !preview.view.webContents.isDestroyed()) {
    preview.view.webContents.send('shell:hint', { title, mode })
  }
  const width = mode === 'merge' ? 148 : 188
  const height = mode === 'merge' ? 40 : 72
  preview.view.setBounds({ x: 0, y: 0, width, height })
  const area = screen.getDisplayNearestPoint(point).workArea
  let x = Math.round(point.x + 14)
  let y = Math.round(point.y + 14)
  if (x + width > area.x + area.width) x = Math.round(point.x - width - 8)
  if (y + height > area.y + area.height) y = Math.round(point.y - height - 8)
  preview.win.setBounds({ x, y, width, height })
  if (!preview.win.isVisible()) preview.win.showInactive()
}

function hideSplit() {
  if (hint && !hint.win.isDestroyed() && hint.win.isVisible()) hint.win.hide()
}

function destroyHint() {
  hideSplit()
  if (!hint || hint.win.isDestroyed()) {
    hint = null
    return
  }
  const win = hint.win
  hint = null
  win.destroy()
}

function hoverDragFrom(contents, pageId) {
  const record = recordFromChrome(contents)
  if (!record || record.closing || typeof pageId !== 'string') return
  if (!record.tabs.includes(pageId) || record.tabs.length < 2) return
  const point = screen.getCursorScreenPoint()
  if (inTabStrip(contentBoundsOf(record), point)) {
    applyVisual(null)
    return
  }
  const hit = stripTarget(point, record.id)
  if (hit) applyVisual({ mode: 'merge', targetId: hit.record.id, pageId, x: hit.x })
  else applyVisual({ mode: 'split', targetId: null, pageId, x: 0, point })
}

function cancelDragFrom(contents) {
  const record = recordFromChrome(contents)
  if (!record || !visual) return
  if (!record.tabs.includes(visual.pageId)) return
  record.slide = false
  applyVisual(null)
}

function insertAtFrom(contents, index) {
  const record = recordFromChrome(contents)
  if (!record || !visual || visual.mode !== 'merge' || visual.targetId !== record.id) return
  const at = Number(index)
  if (!Number.isInteger(at) || at < 0 || at > record.tabs.length) return
  visual.insertAt = at
}

function dropTabFrom(contents, payload) {
  const record = recordFromChrome(contents)
  const insertAt = visual && visual.mode === 'merge' ? visual.insertAt : undefined
  const mergeId = visual && visual.mode === 'merge' ? visual.targetId : null
  applyVisual(null)
  if (!record || record.tabs.length < 2) return
  const pageId = payload && typeof payload.pageId === 'string' ? payload.pageId : ''
  if (!record.tabs.includes(pageId)) return
  if (sameOrder(payload.order, record.tabs)) record.tabs = payload.order.slice()
  const point = screen.getCursorScreenPoint()
  if (inTabStrip(contentBoundsOf(record), point)) {
    record.active = pageId
    layout(record)
    pushChrome(record)
    return
  }
  const hit = stripTarget(point, record.id)
  if (hit) {
    movePage(pages.get(pageId), hit.record, hit.record.id === mergeId ? insertAt : undefined)
    reveal(hit.record)
    return
  }
  const bounds = record.win.getBounds()
  const spot = placeNear(point, bounds.width, bounds.height)
  const next = openWindow({
    x: spot.x,
    y: spot.y,
    width: bounds.width,
    height: bounds.height,
  })
  movePage(pages.get(pageId), next)
}

function setOverlayFrom(contents, open) {
  const record = recordFromChrome(contents)
  if (!record) return
  record.overlay = open === true
  if (record.overlay) record.win.contentView.addChildView(record.chrome)
  layout(record)
}

function shellState(contents) {
  const record = recordFromChrome(contents)
  if (!record) return null
  return chromePayload(record)
}

function frameControlAllowed() {
  return loneWindow()
}

function readPoint(payload) {
  if (!payload || typeof payload !== 'object') return null
  const x = Number(payload.x)
  const y = Number(payload.y)
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  if (x < 0 || y < 0 || x > 10000 || y > 10000) return null
  return { x: Math.round(x), y: Math.round(y) }
}

function reportDropFrom(contents, payload) {
  if (pageIdOf(contents) !== 'water') return
  const point = readPoint(payload)
  const coords = pages.get('coords')
  if (!point || !coords || coords.view.webContents.isDestroyed()) return
  coords.view.webContents.send('drops:point', point)
}

function setAppearanceFrom(contents, next) {
  if (pageIdOf(contents) !== 'water') return appearance()
  commitAppearance(next)
  for (const record of windows.values()) syncWindowSurface(record)
  broadcastAppearance()
  return appearance()
}

module.exports = {
  createWindow,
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
  appearance,
}
