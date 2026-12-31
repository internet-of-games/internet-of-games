// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// The Carryfile app: one window, one encrypted file, and a door for games on this computer (127.0.0.1).
// It never goes online. The page can't either: it only gets the files listed in PAGES.

import { app, BrowserWindow, dialog, ipcMain, Menu, Notification, protocol, safeStorage, session } from 'electron'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serveLink } from '../v0/js/link-server.mjs'
import { createPlayer, fromBackup, newState } from './core/player.mjs'
import { createPractice } from './core/practice.mjs'
import { createVault, makeBackup, newPassphrase, openBackup, openVault, readEnvelope } from './core/vault.mjs'

const ORIGIN = 'app://carryfile'
const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const PAGES = {
  '/': ['ui/index.html', 'text/html'],
  '/practice': ['ui/practice.html', 'text/html'],
  '/app.js': ['ui/app.js', 'text/javascript'],
  '/practice.js': ['ui/practice.js', 'text/javascript'],
  '/parts.js': ['ui/parts.js', 'text/javascript'],
  '/figure.js': ['ui/figure.js', 'text/javascript'],
  '/style.css': ['ui/style.css', 'text/css'],
}
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

// Automatic tests say yes to everything. A packaged app ignores this, whatever the computer's settings say.
const SAY_YES = !app.isPackaged && process.env.CARRYFILE_TEST_YES === '1'
const TEST_FILE = !app.isPackaged && process.env.CARRYFILE_TEST_FILE // stands in for the open and save windows

// Chromium's own errands stay off: no look-ups, no update checks, no connections made ahead of time.
for (const [k, v] of [['host-resolver-rules', 'MAP * ~NOTFOUND'], ['disable-background-networking'], ['disable-component-update'], ['disable-domain-reliability'], ['no-pings'], ['dns-prefetch-disable']]) app.commandLine.appendSwitch(k, v)
// Chromium can hand its controls to another program. Useful in tests, never in a packaged app.
if (app.isPackaged && ['remote-debugging-port', 'remote-debugging-pipe'].some((s) => app.commandLine.hasSwitch(s))) app.exit(1)
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true } }])

let win = null
let practiceWin = null
let quitting = false
let stage = { name: 'starting' } // starting, new-passphrase, locked, broken or open
let store = null
let storeName = ''
let vault = null
let player = null
let server = null
let practice = null
let picked = null // a backup file the player chose
let unsaved = false
const file = () => join(app.getPath('userData'), 'me.carryfile')

// ---------------------------------------------------------------- the player's file

/** The computer's key store, or null if it has none that protects anything. */
async function keyStore() {
  try {
    if (!await safeStorage.isAsyncEncryptionAvailable()) return null
    // On Linux without a key store, Chromium uses a password that everyone knows and marks the result v10.
    if (process.platform === 'linux' && (safeStorage.getSelectedStorageBackend() === 'basic_text' || (await safeStorage.encryptStringAsync('test')).subarray(0, 3).toString() === 'v10')) return null
  } catch { return null }
  return {
    wrap: (text) => safeStorage.encryptStringAsync(text),
    unwrap: async (bytes) => { const r = await safeStorage.decryptStringAsync(bytes); return { text: r.result, stale: r.shouldReEncrypt } },
  }
}

async function begin() {
  store = await keyStore()
  storeName = { darwin: 'Keychain', win32: 'Windows', linux: 'your desktop’s password store' }[process.platform] ?? 'this computer'
  if (!existsSync(file())) {
    if (store) return open(newState(), await createVault(file(), { store }))
    return setStage({ name: 'new-passphrase' })
  }
  try {
    if (readEnvelope(await readFile(file(), 'utf8'), 'vault').lock?.by === 'passphrase') return setStage({ name: 'locked' })
    const r = await openVault(file(), { store })
    return open(r.state, r.vault)
  } catch (e) { return setStage({ name: 'broken', why: e.code ?? 'damaged' }) }
}

async function open(state, v) {
  vault = v
  player = createPlayer({ state, save, changed })
  await vault.save(state)
  await listen()
  setStage({ name: 'open' })
}

/** A full disk must not lose changes in silence: the page says so until a save works again. */
async function save() {
  try { await vault.save(player.state); unsaved = false } catch (e) { unsaved = true; tell(); throw e }
}

async function listen() {
  practice = createPractice({ base: () => server?.base, changed: tell })
  try {
    server = await serveLink({ app: { name: 'Carryfile', version: app.getVersion() }, player: player.link })
  } catch { server = null } // the page says that games can't reach the app
}

async function close() {
  player?.stop()
  practice?.reset()
  await server?.stop()
  server = null
}

/** Put a file aside instead of deleting it. */
async function setAside() {
  if (existsSync(file())) await rename(file(), `${file()}.old-${new Date().toISOString().replace(/[:.]/g, '-')}`)
}

// ---------------------------------------------------------------- the window

const view = () => ({
  stage,
  ...(player ? player.view() : {}),
  reachable: Boolean(server),
  unsaved,
  lock: vault?.lock,
  storeName,
  version: app.getVersion(),
  folder: app.getPath('userData'),
  practice: practice?.view(),
})
let telling = false
/** Draw the screen again soon. Many changes at once become one. */
function tell() {
  if (telling) return
  telling = true
  setImmediate(() => {
    telling = false
    const v = view()
    for (const w of [win, practiceWin]) if (w && !w.isDestroyed()) w.webContents.send('changed', w === win ? v : { ...v, notes: [] })
  })
}
const setStage = (s) => { stage = s; tell() }

function changed(why) {
  tell()
  if (why !== 'question') return
  if (SAY_YES) return sayYes()
  const q = player.view().questions.at(-1)
  if (!win || win.isDestroyed()) makeWindow()
  const front = win.isFocused()
  win.show()
  win.moveTop()
  win.focus()
  if (!front) {
    win.flashFrame(true)
    if (Notification.isSupported() && q && !q.game.practice) {
      const n = new Notification({ title: `${q.game.name} has a question`, body: 'Open Carryfile to answer it. Nothing is shared until you say yes.' })
      n.on('click', () => { win?.show(); win?.focus() })
      n.show()
    }
  }
}
function sayYes() {
  for (const q of player.view().questions) player.acts.answer({ id: q.id, reply: { yes: true, parts: q.want, claims: 'all' } })
}

function lockDown(w) {
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  w.webContents.on('will-navigate', (e) => e.preventDefault())
  w.webContents.on('will-attach-webview', (e) => e.preventDefault())
}
const prefs = { preload: here('preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false, devTools: !app.isPackaged }

function makeWindow() {
  win = new BrowserWindow({ width: 1180, height: 800, minWidth: 420, minHeight: 480, backgroundColor: '#0b1026', title: 'Carryfile', icon: here('icon.png'), webPreferences: prefs })
  lockDown(win)
  win.loadURL(`${ORIGIN}/`)
  win.on('focus', () => win.flashFrame(false))
  win.on('close', (e) => {
    if (quitting || !player?.state.settings.stayOpen) return
    e.preventDefault()
    win.hide()
    if (Notification.isSupported()) new Notification({ title: 'Carryfile is still open', body: 'Games can still reach it. Open it again to quit, in Settings.' }).show()
  })
  win.on('closed', () => { win = null; if (!quitting) app.quit() })
}
function openPractice() {
  if (practiceWin && !practiceWin.isDestroyed()) return practiceWin.show()
  practiceWin = new BrowserWindow({ width: 940, height: 760, minWidth: 420, minHeight: 480, backgroundColor: '#0e3b43', title: 'Pretend games', icon: here('icon.png'), webPreferences: prefs })
  lockDown(practiceWin)
  practiceWin.loadURL(`${ORIGIN}/practice`)
  practiceWin.on('closed', () => { practiceWin = null })
}

// ---------------------------------------------------------------- what the page may ask for

const words = (v) => (typeof v === 'string' && v.length <= 200 ? v : '')
const strong = (phrase) => { if (phrase.trim().length < 12) throw Object.assign(new Error('too short'), { code: 'too-short' }); return phrase }

const does = {
  view,
  newPassphrase,
  async create({ phrase }) {
    if (stage.name !== 'new-passphrase') return
    await open(newState(), await createVault(file(), { phrase: strong(words(phrase)) }))
  },
  async unlock({ phrase }) {
    if (stage.name !== 'locked') return
    const r = await openVault(file(), { phrase: words(phrase) })
    await open(r.state, r.vault)
  },
  async startFresh() {
    if (stage.name !== 'broken' && stage.name !== 'locked') return
    await setAside()
    await begin()
  },
  async backup({ phrase }) {
    if (!player) return false
    const text = await makeBackup(player.state, strong(words(phrase)))
    const day = new Date().toLocaleDateString('sv')
    const r = TEST_FILE ? { filePath: TEST_FILE } : await dialog.showSaveDialog(win, { title: 'Save your backup', defaultPath: join(app.getPath('documents'), `Carryfile backup ${day}.carryfile`), filters: [{ name: 'Carryfile backup', extensions: ['carryfile'] }] })
    if (r.canceled || !r.filePath) return false
    await writeFile(r.filePath, text, { mode: 0o600 })
    player.state.backedUp = Date.now()
    await save()
    tell()
    return true
  },
  async pickBackup() {
    const r = TEST_FILE ? { filePaths: [TEST_FILE] } : await dialog.showOpenDialog(win, { title: 'Choose a backup', properties: ['openFile'], filters: [{ name: 'Carryfile backup', extensions: ['carryfile'] }] })
    if (r.canceled || !r.filePaths[0]) return null
    if ((await stat(r.filePaths[0])).size > 50_000_000) throw Object.assign(new Error('not ours'), { code: 'not-ours' })
    const text = await readFile(r.filePaths[0], 'utf8')
    readEnvelope(text, 'backup')
    picked = { text }
    return true
  },
  /** Open the chosen backup and say what's in it, before anything is replaced. */
  async readBackup({ phrase }) {
    if (!picked) return null
    picked.phrase = words(phrase)
    picked.state = fromBackup(await openBackup(picked.text, picked.phrase))
    return { name: picked.state.me.name, claims: picked.state.claims.length, games: Object.keys(picked.state.games).length }
  },
  async useBackup({ phrase }) {
    if (!picked?.state) return
    const { state } = picked
    const mine = store ? { store } : { phrase: strong(words(phrase) || picked.phrase) }
    await close()
    await setAside()
    picked = null
    await open(state, await createVault(file(), mine))
  },
  openPractice,
  practice({ game }) { if (server) practice?.run(game === 'reef' ? 'reef' : 'park') },
  async endPractice() {
    practice?.reset()
    await player?.acts.clearPractice()
    if (practiceWin && !practiceWin.isDestroyed()) practiceWin.close()
  },
  quit() { app.quit() },
}

ipcMain.handle('do', async (e, what, args) => {
  if (e.senderFrame?.origin !== ORIGIN) return { error: 'refused' }
  const act = Object.hasOwn(does, what) ? does[what] : player && Object.hasOwn(player.acts, what) ? player.acts[what] : null
  if (!act) return { error: 'refused' }
  try { return { ok: await act(typeof args === 'object' && args !== null ? args : {}) } } catch (err) { return { error: err.code ?? 'failed' } }
})

// ---------------------------------------------------------------- starting and stopping

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (!win) makeWindow(); win.show(); win.focus() })
  app.on('window-all-closed', () => app.quit())
  app.on('before-quit', (e) => {
    if (quitting) return
    quitting = true
    if (!player) return
    e.preventDefault() // finish writing first
    save().catch(() => {}).then(() => app.quit())
  })
  app.on('will-quit', () => { player?.stop() })
  app.whenReady().then(start)
}

async function start() {
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null)
  const net = session.defaultSession
  // Turning the spelling checker off for a window isn't enough: Chromium would still fetch a dictionary.
  net.setSpellCheckerLanguages([])
  net.setSpellCheckerEnabled(false)
  net.setPermissionRequestHandler((_w, _p, answer) => answer(false))
  net.setPermissionCheckHandler(() => false)
  net.webRequest.onBeforeRequest((d, answer) => answer({ cancel: !/^(app:\/\/carryfile\/|data:|devtools:)/.test(d.url) }))
  protocol.handle('app', async (req) => {
    const u = new URL(req.url)
    const page = u.host === 'carryfile' && Object.hasOwn(PAGES, u.pathname) ? PAGES[u.pathname] : null
    if (!page) return new Response('', { status: 404 })
    return new Response(await readFile(here(page[0])), { headers: { 'content-type': `${page[1]}; charset=utf-8`, 'content-security-policy': CSP, 'x-content-type-options': 'nosniff' } })
  })
  await mkdir(app.getPath('userData'), { recursive: true, mode: 0o700 })
  makeWindow()
  await begin()
}
