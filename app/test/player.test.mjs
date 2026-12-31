// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import * as c from '../../v0/js/carryfile.mjs'
import { newState } from '../core/player.mjs'
import { all, caretaker, headless, madeUpGame } from './helpers.mjs'

const start = async (t, o) => { const h = await headless({ reply: all, ...o }); t.after(() => h.stop()); return h }
const signature = (token) => token.split('~')[0].split('.')[2]
const claimsIn = (card) => JSON.parse(Buffer.from(card.split('.')[1], 'base64url')).claims

test('a game sees only the parts the player picked', async (t) => {
  const h = await start(t)
  await h.player.acts.setMe({ name: 'Robin', look: { hair: 'locs', colors: ['#112233'], power: 9 } })
  const [park, reef] = [await madeUpGame('Park', h.base), await madeUpGame('Reef', h.base)]
  await park.pair(); await reef.pair()
  assert.equal(await park.give([caretaker(3), caretaker(1, { id: 'opening-day', name: { en: 'Opening day' } })]), 2)

  h.reply = () => ({ yes: true, parts: ['name'], claims: 'all' })
  let card = await reef.ask(['name', 'look', 'claims'], [park.manifest])
  assert.deepEqual([card.name, card.look, card.claims.length], ['Robin', {}, 0])

  const ref = `${park.manifest.id}|opening-day`
  h.reply = () => ({ yes: true, parts: ['look', 'claims'], claims: [ref, 'https://made-up.example|nothing'] })
  card = await reef.ask(['look', 'claims'], [park.manifest])
  assert.deepEqual([card.name, card.look, card.claims.map((x) => x.id)], ['', { hair: 'locs', colors: ['#112233'] }, ['opening-day']])

  h.reply = () => ({ yes: true, parts: ['name', 'portrait', 'claims'], claims: 'all' })
  card = await reef.ask(['look'], [park.manifest])
  assert.deepEqual([card.name, card.look], ['', {}], 'a part the game did not ask for is never sent')
  assert.deepEqual(h.state.shown.map((s) => [s.what, s.claims.length]), [[['name'], 0], [['look'], 1], [[], 0]])
})

test('remembered choices answer the next question, and only that one', async (t) => {
  const h = await start(t)
  await h.player.acts.setMe({ name: 'Robin' })
  const reef = await madeUpGame('Reef', h.base)
  await reef.pair()
  h.reply = () => ({ yes: true, parts: ['name'], remember: true })
  await reef.ask(['name', 'look'])
  const before = h.asked.length
  assert.equal((await reef.ask(['name'])).name, 'Robin')
  await reef.ask(['name'])
  assert.equal(h.asked.length, before, 'no new question')
  assert.deepEqual(h.state.shown.map((s) => [s.remembered, s.times]), [[false, undefined], [true, 2]])
  await reef.ask(['name', 'claims'])
  assert.equal(h.asked.length, before + 1, 'asking for something new asks the player')

  await h.player.acts.setShare({ id: reef.manifest.id, part: 'name', value: false })
  assert.equal((await reef.ask(['name'])).name, '', 'the next request follows a changed choice')

  h.reply = all
  await h.player.acts.setShare({ id: reef.manifest.id, part: 'name', value: true })
  await reef.pair()
  assert.deepEqual(h.state.games[reef.manifest.id].share, {}, 'linking again forgets what was remembered')
  assert.equal(h.asked.at(-1).again, true)
})

test('two games never get the same signature, and one game always gets the same one', async (t) => {
  const h = await start(t)
  const park = await madeUpGame('Park', h.base)
  await park.pair(); await park.give([caretaker(3)])
  const games = await Promise.all(['A', 'B', 'C', 'D', 'E'].map((n) => madeUpGame(`Game ${n}`, h.base)))
  const seen = []
  for (const g of games) {
    await g.pair()
    await h.player.acts.setShare({ id: g.manifest.id, part: 'claims', value: 'all' })
    await g.ask(['claims'])
    const first = claimsIn(g.card)
    await g.ask(['claims'])
    assert.deepEqual(claimsIn(g.card).map(signature), first.map(signature))
    seen.push(first.map(signature)[0])
  }
  assert.equal(new Set(seen.slice(0, 4)).size, 4)
  assert.equal(seen[4], undefined, 'the fifth game has no copy left')
  const v = h.player.view()
  assert.deepEqual(v.games.find((g) => g.name === 'Game E').noCopy, ['Head groundskeeper'])
  assert.equal(new Set(games.map((g) => g.linked.player)).size, 5, 'a different player ID in every game')
  await park.give([caretaker(3)])
  await games[4].ask(['claims'])
  assert.equal(claimsIn(games[4].card).length, 1, 'offering it again makes new copies')
})

test('a mark goes up, and never down', async (t) => {
  const h = await start(t)
  const park = await madeUpGame('Park', h.base)
  await park.pair()
  for (const mark of [3, 5, 1]) assert.equal(await park.give([caretaker(mark)]), 1)
  assert.deepEqual(h.state.claims.map((x) => x.mark), [5])
  assert.equal(h.asked.filter((q) => q.kind === 'keep')[1].claims[0].had, 3, 'the question shows what changes')
})

test('what a game hands over must be what the player said yes to', async (t) => {
  const h = await start(t)
  const park = await madeUpGame('Park', h.base)
  await park.pair()
  const sign = (over) => (claim, holder) => c.makeClaim({ game: park.manifest.id, kid: 'k1', key: park.key, holder, claim: { ...claim, ...over } })
  const other = await c.newKey()
  assert.equal(await park.give([caretaker(1)], sign({ mark: 9 })), 0, 'a higher mark')
  assert.equal(await park.give([caretaker(1)], sign({ name: { en: 'King of everything' } })), 0, 'another name')
  assert.equal(await park.give([caretaker(1)], (claim) => c.makeClaim({ game: park.manifest.id, kid: 'k1', key: park.key, holder: other, claim })), 0, 'someone else’s key')
  assert.equal(await park.give([caretaker(1)], (claim, holder) => c.makeClaim({ game: park.manifest.id, kid: 'k1', key: other, holder, claim })), 0, 'a bad signature')
  assert.equal(await park.give([caretaker(1)], () => 'nonsense'), 0)
  assert.equal(h.state.claims.length, 0)
  assert.equal(await park.give([caretaker(1)], (claim, holder) => c.makeClaim({ game: park.manifest.id, kid: 'next-release', key: other, holder, claim })), 1, 'a new release can have a new key')
})

test('three times “Not now” and the game is quiet until tomorrow', async (t) => {
  let day = Date.parse('2027-03-01T12:00:00')
  const h = await start(t, { now: () => day })
  const park = await madeUpGame('Park', h.base)
  h.reply = () => ({ yes: false })
  for (let i = 0; i < 5; i++) assert.equal(await park.pair(), null)
  assert.equal(h.asked.length, 3)
  assert.deepEqual(h.player.view().quiet, [park.manifest.id])
  day += 86_400_000
  h.reply = all
  assert.ok(await park.pair())
  assert.equal(h.asked.length, 4)
})

test('questions wait in line, the newest from each game counts, and floods are turned away', async (t) => {
  const h = await start(t, { reply: () => null })
  const park = await madeUpGame('Park', h.base)
  const [a, b] = [park.pair(), sleep(80).then(() => park.pair())]
  assert.equal(await a, null, 'the older question is replaced')
  const many = await Promise.all(Array.from({ length: 12 }, (_, i) => madeUpGame(`Flood ${i}`, h.base)))
  const flood = many.map((g) => g.pair())
  await sleep(300)
  assert.equal(h.player.view().questions.length, 8)
  h.player.stop()
  assert.equal(await b, null)
  await Promise.all(flood)
})

test('a question disappears when its game stops waiting', async (t) => {
  const h = await start(t, { reply: () => null, patience: 150 })
  await fetch(`${h.base}/pair`, { method: 'POST', headers: { 'carryfile-link': '0' }, body: JSON.stringify({ game: { id: 'https://park.example/game', name: 'Park' }, code: '123-456' }) })
  await sleep(50)
  assert.equal(h.player.view().questions.length, 1)
  await sleep(500)
  assert.equal(h.player.view().questions.length, 0)
})

test('the screen never gets a key or a token', async (t) => {
  const h = await start(t)
  const park = await madeUpGame('Park', h.base)
  await park.pair(); await park.give([caretaker(3)])
  const text = JSON.stringify(h.player.view())
  for (const secret of [h.state.games[park.manifest.id].key.d, h.state.claims[0].copies[0].key.d, h.state.claims[0].copies[0].token, park.linked.token, h.state.games[park.manifest.id].token]) assert.ok(!text.includes(secret))
  assert.ok(!JSON.stringify(h.state).includes(park.linked.token), 'the file keeps only a hash of the token')
})

test('unlinking keeps achievements', async (t) => {
  const h = await start(t)
  const [park, reef] = [await madeUpGame('Park', h.base), await madeUpGame('Reef', h.base)]
  await park.pair(); await reef.pair(); await park.give([caretaker(3)])
  await h.player.acts.unlinkGame({ id: park.manifest.id })
  await assert.rejects(park.ask(['name']), { status: 401 })
  assert.equal((await reef.ask(['claims'], [park.manifest])).claims.length, 1)
  const id = park.linked.player
  assert.equal((await park.pair()).player, id, 'linking again keeps the player ID')
  await h.player.acts.clearPractice()
  assert.equal(h.state.claims.length, 1, 'a developer’s own test game is left alone')
})

test('text from games is cleaned before anyone sees it', async (t) => {
  const h = await start(t)
  const park = await madeUpGame('Park\u202e\u0007 of <b>Doom</b>', h.base)
  park.manifest.id = 'https://park.example/game'
  await park.pair()
  assert.equal(h.asked[0].game.name, 'Park of <b>Doom</b>')
  await assert.rejects(park.give([caretaker(1, { id: '../../etc' })]), /needs an id/)
  await assert.rejects(park.give([caretaker(0)]), /mark/)
  park.manifest.id = 'https://park\u202eelpmaxe.example/game'
  await assert.rejects(park.pair(), /https address/)
})

test('a full card always fits', async (t) => {
  const state = newState()
  const png = new Uint8Array(262_000); png.set([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 2, 0, 0, 0, 2, 0])
  const h = await start(t, { state })
  await h.player.acts.setPortrait({ png: c.toB64u(png) })
  const [park, reef] = [await madeUpGame('Park', h.base), await madeUpGame('Reef', h.base)]
  await park.pair(); await reef.pair()
  await park.give(Array.from({ length: 64 }, (_, i) => caretaker(i + 1, { id: `thing-${i}`, name: { en: `Thing ${i}` }, about: { en: 'é'.repeat(160) } })))
  const card = await reef.ask(['name', 'portrait', 'claims'], [park.manifest])
  assert.ok(reef.card.length <= c.LIMITS.cardBytes, `${reef.card.length} bytes`)
  assert.ok(card.portrait && card.claims.length > 30, `${card.claims.length} claims fit`)
  assert.throws(() => h.player.acts.setPortrait({ png: 'PHN2Zz4' }))
})
