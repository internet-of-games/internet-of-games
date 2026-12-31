// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fromBackup, newState } from '../core/player.mjs'
import { createVault, makeBackup, newPassphrase, openBackup, openVault } from '../core/vault.mjs'
import { all, caretaker, headless, madeUpGame } from './helpers.mjs'

const folder = async (t) => { const d = await mkdtemp(join(tmpdir(), 'carryfile-')); t.after(() => rm(d, { recursive: true })); return join(d, 'me.carryfile') }
/** Stands in for the computer's key store. */
const store = { wrap: async (s) => Buffer.from(s).reverse(), unwrap: async (b) => ({ text: Buffer.from(b).reverse().toString(), stale: false }) }

for (const [how, unlock] of [['the computer’s key store', { store }], ['a passphrase', { phrase: 'correct horse' }]]) {
  test(`the file opens again with ${how}, and shows nothing without it`, async (t) => {
    const file = await folder(t)
    const vault = await createVault(file, unlock)
    const state = { ...newState(), me: { name: 'Robin Example', look: {}, portrait: null } }
    await vault.save(state)
    assert.doesNotMatch(await readFile(file, 'utf8'), /Robin|games/)
    const again = await openVault(file, unlock)
    assert.deepEqual(again.state, state)
    state.me.name = 'New name'
    await Promise.all([again.vault.save({ ...state, me: { name: 'old' } }), again.vault.save({ ...state, me: { name: 'older' } }), again.vault.save(state)])
    assert.equal((await openVault(file, unlock)).state.me.name, 'New name', 'the newest save wins')
    if (unlock.phrase) await assert.rejects(openVault(file, { phrase: 'wrong' }), { code: 'wrong-passphrase' })
  })
}

test('a damaged file is noticed and never overwritten', async (t) => {
  const file = await folder(t)
  const vault = await createVault(file, { store })
  await vault.save(newState())
  const f = JSON.parse(await readFile(file, 'utf8'))
  f.data = `AAAA${f.data.slice(4)}`
  const bad = JSON.stringify(f)
  await writeFile(file, bad)
  await assert.rejects(openVault(file, { store }), { code: 'damaged' })
  assert.equal(await readFile(file, 'utf8'), bad)
  await writeFile(file, JSON.stringify({ ...f, data: 'x' }))
  await assert.rejects(openVault(file, { store: { unwrap: async () => { throw new Error('locked') } } }), { code: 'no-key' })
  await assert.rejects(openVault(file, {}), { code: 'no-key' })
  await writeFile(file, '{ half a fi')
  await assert.rejects(openVault(file, { store }), { code: 'damaged' })
})

test('backup, wipe, restore: every achievement still checks out, and the player is the same person', async (t) => {
  const phrase = newPassphrase()
  assert.match(phrase, /^([a-z2-9]{4}-){4}[a-z2-9]{4}$/)
  const one = await headless({ reply: all })
  await one.player.acts.setMe({ name: 'Robin' })
  const [park, reef] = [await madeUpGame('Park', one.base), await madeUpGame('Reef', one.base)]
  await park.pair(); await reef.pair(); await park.give([caretaker(4)])
  const before = await reef.ask(['name', 'claims'], [park.manifest])
  const text = await makeBackup(one.state, phrase)
  const port = one.server.port
  await one.stop()
  assert.doesNotMatch(text, /Robin|Park|groundskeeper/)
  await assert.rejects(openBackup(text, 'not it'), { code: 'wrong-passphrase' })
  await assert.rejects(openBackup('{"hello":1}', phrase), { code: 'not-ours' })
  assert.ok(Object.values(one.state.games).every((g) => g.token), 'making a backup changes nothing')

  const state = fromBackup(await openBackup(text, phrase))
  const two = await headless({ state, reply: all, port })
  t.after(() => two.stop())
  await assert.rejects(reef.ask(['name']), { status: 401 }, 'links stay on the old computer')
  const id = reef.linked.player
  assert.equal((await reef.pair()).player, id)
  assert.deepEqual(await reef.ask(['name', 'claims'], [park.manifest]), before)
})

test('a backup that somebody else made can’t bring a linked game or a remembered choice', () => {
  const id = 'https://sly.example/game'
  const sly = { ...newState(), me: { name: 'Robin\u202e', look: { hair: 'locs', hairColor: '"/><image href="x"/>' }, portrait: 'not a picture' }, settings: { stayOpen: true },
    games: { [id]: { id, name: 'Sly', token: 'known', share: { name: true, claims: 'all' }, keep: 'always' } } }
  const state = fromBackup(sly)
  assert.deepEqual(state.games[id], { id, name: 'Sly', token: null, share: {}, keep: 'ask' })
  assert.deepEqual(state.me, { name: 'Robin', look: { hair: 'locs' }, portrait: null })
  assert.equal(state.settings.stayOpen, false)
})
