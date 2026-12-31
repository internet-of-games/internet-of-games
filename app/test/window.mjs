// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Works the real app the way a player does. Needs `npm install` and a screen: npm run test:window
// CARRYFILE_ARGS adds options for Electron, such as --ozone-platform=wayland.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmod, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { findApp } from '../../v0/js/link.mjs'
import { openApp } from './drive.mjs'
import { caretaker, madeUpGame } from './helpers.mjs'

const args = (process.env.CARRYFILE_ARGS ?? '').split(' ').filter(Boolean)
const PHRASE = 'grass and tide pools'
let folder
let app
let page
const logs = []
const start = async (o = {}) => {
  logs.push(join(folder, `net-${logs.length}.json`))
  app = await openApp({ folder: join(folder, 'data'), args: [...args, `--log-net-log=${logs.at(-1)}`, '--net-log-capture-mode=Everything'], env: { CARRYFILE_TEST_FILE: join(folder, 'backup.carryfile') }, ...o })
  page = await app.page()
}
const goTo = (name) => page.click(name, 'nav button')
before(async () => {
  assert.equal(await findApp(), null, 'close other Carryfile apps first')
  folder = await mkdtemp(join(tmpdir(), 'carryfile-window-'))
})
after(async () => { await app?.close(); await rm(folder, { recursive: true, force: true }) })

test('a player links a game, shares, looks back, unlinks, backs up, loses everything and gets it back', { timeout: 120_000 }, async (t) => {
  await start()
  await page.has('Write this one down')
  await page.type('input.big', 'short'); await page.click('Start'); await page.has('at least 12')
  await page.type('input.big', PHRASE); await page.click('Start')
  await page.has('No name yet')
  await page.type('#name', 'Robin'); await page.click('Locs')
  await page.until("document.querySelector('.nameplate strong').textContent === 'Robin'")

  const base = await findApp()
  assert.ok(base, 'games can find the app')
  const [park, reef] = [await madeUpGame('Test Park', base), await madeUpGame('Test Reef', base)]
  let wait = park.pair()
  await page.has('Link Test Park?')
  assert.equal(await page.run("document.activeElement.tagName"), 'H2', 'no answer is ready under the player’s finger')
  await page.click('Yes, link it'); await wait
  wait = park.give([caretaker(3), caretaker(1, { id: 'opening-day', name: { en: 'Opening day' } })])
  await page.has('Keep these 2 achievements?'); await page.click('Keep them')
  assert.equal(await wait, 2)

  wait = reef.pair(); await page.click('Yes, link it'); await wait
  wait = reef.ask(['name', 'look', 'claims'], [park.manifest])
  await page.has('Test Reef would like to see'); await page.click('Let me choose')
  assert.equal(await page.run("[...document.querySelectorAll('dialog input')].filter((x) => x.checked).length"), 0, 'nothing is ticked for the player')
  await page.click('Show your name'); await page.click('Opening day')
  await page.click('Show the ones I picked')
  const card = await wait
  assert.deepEqual([card.name, card.look, card.claims.map((c) => c.id)], ['Robin', {}, ['opening-day']])

  await t.test('closing a question answers nothing, and it can be answered later', async () => {
    const later = reef.ask(['name'])
    await page.has('would like to see'); await page.key('Escape')
    await page.has('1 question waiting for you')
    await page.click('Answer'); await page.click('Not now')
    assert.equal(await later, null)
  })
  await t.test('it says who saw what', async () => {
    await goTo('Who saw what'); await page.has('Test Reef saw your name and 1 achievement'); await page.has('Opening day (mark 1)')
  })
  await t.test('choices for one game are followed the next time it asks', async () => {
    await goTo('Games'); await page.run("[...document.querySelectorAll('[data-k$=\"name:Show\"]')].find((b) => b.dataset.k.includes('test-reef')).click()"); await sleep(200)
    assert.equal((await reef.ask(['name'])).name, 'Robin')
  })
  await t.test('unlinking works, and achievements stay', async () => {
    await page.run("[...document.querySelectorAll('.game')].find((g) => g.innerText.includes('Test Park')).querySelector('.danger').click()")
    await page.has('Unlink Test Park?'); await page.click('Unlink it')
    await page.has('Not linked')
    await assert.rejects(park.ask(['name']), { status: 401 })
    await goTo('Achievements'); await page.has('Head groundskeeper')
  })

  await t.test('backup, wipe, restore', async () => {
    await goTo('Settings'); await page.click('Make a backup…')
    await page.until("document.querySelector('dialog input').value.length === 24"); await page.type('dialog input', PHRASE)
    await page.click('Save the backup'); await page.has('Your last backup was today')
    assert.doesNotMatch(await readFile(join(folder, 'backup.carryfile'), 'utf8'), /Robin|Park|groundskeeper/)
    await app.close()
    await rm(join(folder, 'data'), { recursive: true })
    await start()
    await page.has('Write this one down')
    await page.click('Use a backup…'); await page.type('dialog input', 'wrong passphrase'); await page.click('Open it'); await page.has('doesn’t fit')
    await page.type('dialog input', PHRASE); await page.click('Open it')
    await page.has('Robin’s Carryfile, with 2 achievements and 2 games'); await page.click('Use the backup')
    await page.has('2 achievements')
    await assert.rejects(reef.ask(['name']), { status: 401 })
    const id = reef.linked.player
    wait = reef.pair(); await page.click('Yes, link it')
    assert.equal((await wait).player, id, 'the game knows the same player')
    wait = reef.ask(['claims'], [park.manifest]); await page.click('Show all of this')
    assert.equal((await wait).claims.length, 2, 'every achievement still checks out')
  })
  await t.test('it asks for the passphrase when it opens again', async () => {
    await app.close(); await start()
    await page.has('Welcome back'); await page.type('input.big', 'not this one at all'); await page.click('Open'); await page.has('doesn’t fit')
    await page.type('input.big', PHRASE); await page.click('Open'); await page.has('Robin')
  })
  await t.test('every control has a name that a screen reader can say', async () => {
    for (const name of ['You', 'Achievements', 'Games', 'Who saw what', 'Settings']) {
      await goTo(name)
      const { nodes } = await page.send('Accessibility.getFullAXTree')
      const controls = nodes.filter((n) => !n.ignored && ['button', 'checkbox', 'switch', 'textbox', 'ColorWell', 'image', 'img'].includes(n.role?.value))
      assert.ok(controls.length > 4)
      assert.deepEqual(controls.filter((n) => !n.name?.value).map((n) => n.role.value), [], name)
    }
  })
  await t.test('it can stay open for games after its window is closed', async () => {
    await goTo('Settings'); await page.run("document.getElementById('stay').click()"); await sleep(200)
    const shown = () => app.main("electron.BrowserWindow.getAllWindows().map((w) => w.isVisible()).join()")
    await app.main('electron.BrowserWindow.getAllWindows()[0].close()'); await sleep(400)
    assert.equal(await shown(), 'false')
    assert.ok(await findApp(), 'games still reach it')
    wait = reef.ask(['look']); await page.has('would like to see')
    assert.equal(await shown(), 'true', 'a question brings the window back'); await page.click('Not now')
    assert.equal(await wait, null)
  })
  await t.test('a save that fails is never silent', { skip: process.getuid?.() === 0 }, async () => {
    await chmod(join(folder, 'data'), 0o500)
    try { await page.run("document.getElementById('stay').click()"); await page.has('couldn’t be saved') } finally { await chmod(join(folder, 'data'), 0o700) }
    await page.run("document.getElementById('stay').click()"); await page.hasNot('couldn’t be saved')
  })
  await t.test('the page can’t leave the app or go online', async () => {
    assert.equal(await page.run("fetch('https://example.com').then(() => 'online', () => 'blocked')"), 'blocked')
    assert.equal(await page.run("window.open('https://example.com') === null"), true)
    await page.run("location.href = 'https://example.com'"); await sleep(300)
    assert.equal(await page.run('location.href'), 'app://carryfile/')
    assert.equal(await page.run('typeof require + typeof process'), 'undefinedundefined')
    assert.deepEqual(await page.run("window.carryfile.do('constructor')"), { error: 'refused' })
  })
  await t.test('the pretend games run and leave nothing behind', async () => {
    await goTo('Settings'); await page.click('Open the pretend games')
    const games = await app.page('/practice')
    await games.click('Link my Carryfile'); await page.click('Yes, link it'); await page.click('Keep it'); await games.has('yours now')
    await games.click('Link my Carryfile'); await page.click('Yes, link it'); await page.click('Show all of this')
    await games.has('looked after a place before, Robin')
    await page.click('Clear them'); await goTo('Games'); await page.hasNot('Pretend Reef'); await page.has('Test Reef')
    assert.deepEqual(games.errors, [])
  })
})

test('it never tries to reach the internet', async () => {
  // Every connection the app's programs have right now, and everything Chromium did since it started.
  if (process.platform === 'linux') {
    const far = execFileSync('ss', ['-Htunp']).toString().split('\n').filter((l) => l.includes(`pid=${app.p.pid},`) && !/\s(127\.0\.0\.1|\[::1\]):\d+\s+(127\.0\.0\.1|\[::1\]):\d+/.test(l))
    assert.deepEqual(far, [])
  }
  await app.close()
  for (const log of logs) assert.deepEqual(await tries(log), [[], []])
  assert.deepEqual((await readdir(join(folder, 'data'))).filter((f) => f.endsWith('.new')), [], 'no half-written files')
})

test('a sudden stop loses nothing', async () => {
  // Like a power cut: no warning, and no chance to finish. Half a second is far less than anyone needs to reach for the plug.
  const data = join(folder, 'sudden')
  const open = async () => { app = await openApp({ folder: data, args }); page = await app.page() }
  await open()
  await page.has('Write this one down'); await page.type('input.big', PHRASE); await page.click('Start'); await page.has('No name yet')
  for (const name of ['Robin', 'Wren', 'Heron']) {
    await page.type('#name', name); await page.until(`document.querySelector('.nameplate strong').textContent === '${name}'`)
    await sleep(500)
    app.p.kill('SIGKILL'); await app.gone
    await open()
    await page.has('Welcome back'); await page.type('input.big', PHRASE); await page.click('Open'); await page.has(name)
  }
  await app.close()
})

/** What Chromium tried to connect to or look up, from the log it keeps itself. */
async function tries(log) {
  const net = JSON.parse(await readFile(log, 'utf8').then((s) => (/\]\s*,?\s*("polledData"[^]*)?}\s*$/.test(s) ? s : `${s.replace(/,\s*$/, '')}]}`)))
  const names = Object.fromEntries(Object.entries(net.constants.logEventTypes).map(([k, v]) => [v, k]))
  const tried = net.events.filter((e) => ['TCP_CONNECT_ATTEMPT', 'UDP_CONNECT', 'HOST_RESOLVER_MANAGER_JOB', 'HOST_RESOLVER_SYSTEM_TASK'].includes(names[e.type]))
  const asked = net.events.map((e) => e.params?.url).filter((u) => /^(https?|wss?|ftp):/.test(u ?? ''))
  assert.ok(net.events.length > 0, 'the log has something in it')
  return [tried.map((e) => [names[e.type], e.params]), [...new Set(asked)]]
}
