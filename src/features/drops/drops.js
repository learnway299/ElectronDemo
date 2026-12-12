export function createDrops(canvas) {
  const ctx = canvas.getContext('2d')
  let drops = []
  let raf = 0
  let last = 0
  let width = 1
  let height = 1
  let reach = 1

  function colors() {
    const styles = getComputedStyle(canvas)
    return {
      drop: styles.getPropertyValue('--drop').trim() || 'rgba(176, 214, 255, 0.9)',
      splash: styles.getPropertyValue('--drop-splash').trim() || 'rgba(186, 220, 255, 0.85)',
    }
  }

  function layout() {
    const rect = canvas.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    width = Math.max(1, rect.width)
    height = Math.max(1, rect.height)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    reach = Math.hypot(width, height)
  }

  function spawn(x, y) {
    const targetY = y
    const from = Math.max(8, targetY - 72)
    drops.push({
      x,
      y: from,
      targetY,
      vy: 20,
      r: 4.2 + Math.random() * 1.8,
      phase: from >= targetY - 4 ? 'ripple' : 'fall',
      t: 0,
      life: 1.6,
    })
    publish()
    if (!raf) {
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }

  function publish() {
    canvas.dataset.drops = String(drops.length)
    canvas.dataset.ripples = String(drops.filter((drop) => drop.phase === 'ripple').length)
  }

  function frame(now) {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016)
    last = now
    ctx.clearRect(0, 0, width, height)
    const palette = colors()
    drops.forEach((drop) => step(drop, dt))
    drops = drops.filter((drop) => drop.phase === 'fall' || drop.t < drop.life)
    drops.forEach((drop) => draw(drop, palette))
    publish()
    if (drops.length) raf = requestAnimationFrame(frame)
    else raf = 0
  }

  function step(drop, dt) {
    if (drop.phase !== 'fall') {
      drop.t += dt
      return
    }
    drop.vy += 2800 * dt
    drop.y += drop.vy * dt
    if (drop.y >= drop.targetY) {
      drop.y = drop.targetY
      drop.phase = 'ripple'
      drop.t = 0
    }
  }

  function draw(drop, palette) {
    if (drop.phase === 'fall') drawDrop(drop, palette.drop)
    else drawLake(drop, palette.splash)
  }

  function drawDrop(drop, color) {
    const stretch = 1 + Math.min(drop.vy / 800, 1.5)
    const r = drop.r
    ctx.save()
    ctx.translate(drop.x, drop.y)
    ctx.scale(1, stretch)
    ctx.beginPath()
    ctx.moveTo(0, -r * 2.15)
    ctx.bezierCurveTo(r * 1.15, -r * 0.35, r, r * 0.5, 0, r * 0.2)
    ctx.bezierCurveTo(-r, r * 0.5, -r * 1.15, -r * 0.35, 0, -r * 2.15)
    ctx.fillStyle = color
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(-r * 0.28, -r * 0.55, r * 0.16, r * 0.32, -0.6, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.fill()
    ctx.restore()
  }

  function drawLake(drop, color) {
    const u = drop.t / drop.life
    if (u >= 1) return
    const radius = 6 + u * reach * 0.9
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(drop.x, drop.y, radius, radius * 0.62, 0, 0, Math.PI * 2)
    ctx.globalAlpha = 1 - u
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.restore()
  }

  function dispose() {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    drops = []
  }

  return { layout, spawn, dispose }
}
