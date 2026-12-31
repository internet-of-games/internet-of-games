// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Checks the finished program in dist/ (run pack.mjs first): npm run test:packaged
// It uses this computer's real key store, so it needs a normal desktop session.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { findApp } from '../../v0/js/link.mjs'
import { madeUpGame } from './helpers.mjs'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const args = (process.env.CARRYFILE_ARGS ?? '').split(' ').filter(Boolean)
const program = { linux: ['Carryfile-linux-', 'carryfile'], win32: ['Carryfile-win32-', 'Carryfile.exe'], darwin: ['Carryfile-darwin-', 'Carryfile.app/Contents/MacOS/Carryfile'] }[process.platform]

test('the packaged app opens its file with the computer’s key store, and nothing can answer for the player', { timeout: 60_000 }, async (t) => {
  assert.equal(await findApp(), null, 'close other Carryfile apps first')
  const folder = await mkdtemp(join(tmpdir(), 'carryfile-packed-'))
  const binary = join(dist, (await readdir(dist)).find((f) => f.startsWith(program[0] + process.arch)), program[1])
  const running = []
  const run = (extra = [], env = {}) => {
    const p = spawn(binary, [`--user-data-dir=${folder}`, '--disable-gpu', ...args, ...extra], { env: { ...process.env, ...env }, stdio: 'ignore' })
    const it = { p, gone: new Promise((r) => { p.on('exit', r) }) }
    running.push(it)
    return it
  }
  t.after(async () => { for (const { p, gone } of running) { p.kill(); await gone } await rm(folder, { recursive: true, force: true }) })
  const reached = async () => { for (let i = 0; i < 80; i++) { const a = await findApp(); if (a) return a; await sleep(150) } return null }

  assert.equal(await Promise.race([run(['--remote-debugging-port=9444']).gone, sleep(8000)]), 1, 'it won’t start with its controls handed over')

  // Everything that opens the app up in tests, switched on together.
  const first = run([], { CARRYFILE_TEST_YES: '1', CARRYFILE_TEST_FILE: '/tmp/x', ELECTRON_RUN_AS_NODE: '1', NODE_OPTIONS: '--inspect=9445' })
  const base = await reached()
  assert.ok(base, 'games can reach it')
  assert.equal(await fetch('http://127.0.0.1:9445/json').then(() => 'open', () => 'closed'), 'closed')
  const game = await madeUpGame('Packed Park', base)
  assert.equal(await Promise.race([game.pair().catch(() => 'cut off'), sleep(3000).then(() => 'still waiting')]), 'still waiting')

  const file = join(folder, 'me.carryfile')
  const before = JSON.parse(await readFile(file, 'utf8'))
  assert.equal(before.lock.by, 'system')
  first.p.kill(); await first.gone
  run()
  assert.ok(await reached(), 'it opens the same file again')
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')).lock, before.lock)
})
