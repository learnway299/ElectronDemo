const { spawn } = require('child_process')
const http = require('http')
const path = require('path')

const root = path.join(__dirname, '..')
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')

const vite = spawn(process.execPath, [viteBin, '--host', '127.0.0.1', '--port', '5173', '--strictPort'], {
  cwd: root,
  stdio: 'inherit',
})

let electron = null
let shuttingDown = false

function waitFor(url, timeoutMs) {
  const started = Date.now()
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(url, (res) => {
        res.resume()
        if (res.statusCode && res.statusCode < 500) resolve()
        else retry()
      })
      req.on('error', retry)
    }
    const retry = () => {
      if (Date.now() - started > timeoutMs) reject(new Error('Vite 未在 30 秒内启动'))
      else setTimeout(attempt, 200)
    }
    attempt()
  })
}

function killTree(child) {
  if (!child || child.killed) return
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' })
    return
  }
  child.kill('SIGTERM')
}

function shutdown(code) {
  if (shuttingDown) return
  shuttingDown = true
  killTree(electron)
  killTree(vite)
  setTimeout(() => process.exit(code), 400)
}

waitFor('http://127.0.0.1:5173/', 30000)
  .then(() => {
    electron = spawn('electron .', {
      cwd: root,
      stdio: 'inherit',
      shell: true,
      env: process.env,
    })
    electron.on('exit', (code) => shutdown(code ?? 0))
  })
  .catch((error) => {
    console.error(error)
    shutdown(1)
  })

vite.on('exit', (code) => {
  if (!shuttingDown) {
    console.error('Vite 已退出', code)
    shutdown(code ?? 1)
  }
})

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))
