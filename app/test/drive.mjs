// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Opens the real app and works it from outside, through Chromium's DevTools connection. No extra packages.
import { spawn } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'

const APP = fileURLToPath(new URL('..', import.meta.url))

export async function openApp({ folder, env = {}, args = [], port = 9333, keyStore = false, binary, quiet = true }) {
  const clean = { ...process.env, ...env }
  for (const k of ['ELECTRON_RUN_AS_NODE', 'NODE_OPTIONS']) delete clean[k]
  if (!keyStore) delete clean.DBUS_SESSION_BUS_ADDRESS // no key store and no pop-up messages on the desktop
  const start = binary ? [binary, []] : [createRequire(import.meta.url)('electron'), [APP]]
  const p = spawn(start[0], [...start[1], `--user-data-dir=${folder}`, `--remote-debugging-port=${port}`, ...(binary ? [] : [`--inspect=${port + 1}`]), '--disable-gpu', ...args], { env: clean, stdio: ['ignore', 'pipe', 'pipe'] })
  let log = ''
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { log += d; if (!quiet) process.stderr.write(d) })
  const gone = new Promise((r) => { p.on('exit', r) })

  async function page(path = '/') {
    for (let i = 0; i < 100; i++) {
      const all = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).catch(() => [])
      const t = all.find((x) => x.type === 'page' && x.url === `app://carryfile${path}`)
      if (t) return connect(t.webSocketDebuggerUrl)
      if (p.exitCode !== null) throw new Error(`the app closed:\n${log}`)
      await sleep(100)
    }
    throw new Error(`no page ${path}\n${log}`)
  }
  /** Run something in the app's main program, as the desktop would: `electron` is Electron's module. */
  async function main(js) {
    const [t] = await fetch(`http://127.0.0.1:${port + 1}/json`).then((r) => r.json())
    const c = await connect(t.webSocketDebuggerUrl, false)
    const r = await c.send('Runtime.evaluate', { expression: `(() => { const electron = require('electron'); return ${js} })()`, includeCommandLineAPI: true, returnByValue: true })
    c.close()
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description)
    return r.result.value
  }
  return { p, page, main, log: () => log, gone, async close() { p.kill(); await Promise.race([gone, sleep(4000).then(() => p.kill('SIGKILL'))]) } }
}

async function connect(url, isPage = true) {
  const ws = new WebSocket(url)
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no })
  let n = 0
  const open = new Map()
  const errors = []
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.id) { open.get(m.id)?.(m); open.delete(m.id) }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text)
  }
  const send = (method, params = {}) => new Promise((ok, no) => { const id = ++n; open.set(id, (m) => (m.error ? no(new Error(m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id, method, params })) })
  if (isPage) { await send('Runtime.enable'); await send('Log.enable') }
  const run = async (js) => {
    const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true, userGesture: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  const until = async (js, what = js) => { for (let i = 0; i < 80; i++) { const v = await run(js); if (v) return v; await sleep(75) } throw new Error(`waited too long for: ${what}\nThe page says: ${await run('document.body.innerText.slice(0, 900)')}`) }
  if (isPage) while (!(await run("document.readyState === 'complete' && Boolean(document.body)").catch(() => false))) await sleep(20) // a new window has no page for a moment
  /** The front-most thing with this text, the way a player would find it. */
  const find = (text, sel) => `[...(document.querySelector('dialog[open]:last-of-type') ?? document).querySelectorAll(${JSON.stringify(sel)})].find((e) => (e.getAttribute('aria-label') === ${JSON.stringify(text)} || e.innerText?.trim().startsWith(${JSON.stringify(text)})) && e.offsetParent !== null && !e.disabled)`
  return {
    send, run, until, errors,
    has: (text) => until(`document.body.innerText.includes(${JSON.stringify(text)})`, text),
    hasNot: (text) => until(`!document.body.innerText.includes(${JSON.stringify(text)})`, `no "${text}"`),
    async click(text, sel = 'button, label, input') { await until(`Boolean(${find(text, sel)})`, `a button "${text}"`); await run(`${find(text, sel)}.click()`) },
    async type(sel, text) { await until(`Boolean(document.querySelector(${JSON.stringify(sel)}))`); await run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.focus(); e.value = ''; })()`); await send('Input.insertText', { text }) },
    async key(key, code = key) { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: { Escape: 27, Tab: 9, Enter: 13 }[key] }) },
    async shot(file) { const { data } = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(file, Buffer.from(data, 'base64')) },
    size: (width, height, deviceScaleFactor = 1) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false }),
    media: (features) => send('Emulation.setEmulatedMedia', { features }),
    close: () => ws.close(),
  }
}
