// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as c from '../carryfile.mjs'
import * as link from '../link.mjs'
// CARRYFILE_APP runs the same tests against another app, such as the real one (app/test/as-dev-app.mjs).
const { startApp, wholeYou } = await import(process.env.CARRYFILE_APP ?? '../dev-app.mjs')

const vectors = (n) => JSON.parse(readFileSync(new URL(`../../vectors/${n}.json`, import.meta.url), 'utf8'))
const outcome = async (p) => { try { return { ok: await p } } catch (e) { if (!(e instanceof c.Refused)) throw e; return { reason: e.reason } } }

test('claims: every vector gives the expected answer', async () => {
  const v = vectors('claims')
  for (const x of v.cases) {
    const r = await outcome(c.checkClaim(x.input, v))
    assert.equal(r.reason ?? 'ok', x.expect, x.name)
  }
  const { ok } = await outcome(c.checkClaim(v.cases[0].input, v))
  assert.deepEqual({ ...ok }, { issuer: 'https://ballpark.example/game', game: 'Example Ballpark', id: 'head-of-facilities', category: 'mastered-a-role', tags: ['caretaker', 'leader'], name: 'Head of facilities', about: 'Rose from janitor to running the building', mark: 5, trust: 'device-signed', day: '2027-01-01' })
  assert.equal((await outcome(c.checkClaim(v.cases[1].input, v))).ok.mark, 1)
  assert.ok(v.cases[0].input.length < 1700, `a shown claim is ${v.cases[0].input.length} bytes`)
})

test('cards: a bad claim never keeps a player out, and text is cleaned', async () => {
  const v = vectors('cards')
  const got = []
  for (const x of v.cases) {
    const r = await outcome(c.checkCard(x.input, v))
    assert.equal(r.reason ?? 'ok', x.expect, x.name)
    got.push(r.ok)
  }
  assert.equal(got[0].player, v.player.id)
  assert.deepEqual(got[0].look, { figure: 'feminine', height: 'tall', build: 'athletic', hair: 'curly', skin: 6, hairColor: '#2e1f17', colors: ['#0b3d2e', '#ffbf1f'], extras: ['glasses'] })
  assert.deepEqual([got[1].claims.length, got[1].refused], [1, ['bad-signature']])
  assert.deepEqual([got[2].name, got[2].claims.length, got[2].portrait], ['', 0, null])
  assert.equal(got[3].name, 'Ro bin the Great and Terrible, R')
  assert.equal([...got[4].name].length, 7, 'the joiner stays')
  await assert.rejects(c.checkCard(v.cases[0].input, { ...v, nonce: undefined }), TypeError)
  await assert.rejects(c.checkCard(v.cases[0].input, { ...v, aud: '' }), TypeError)
})

test('player ids match other did:key libraries', () => {
  // A P-256 example that other did:key libraries test against, such as decentralized-identity/did-key.rs (src/p256.rs).
  assert.equal(c.playerId({ kty: 'EC', crv: 'P-256', x: 'fyNYMN0976ci7xqiSdag3buk-ZCwgXU4kz9XNkBlNUI', y: 'hW2ojTNfH7Jbi8--CJUo3OCbH3y5n91g-IMA9MLMbTU' }), 'did:key:zDnaerDaTF5BXEavCrfRZEk316dpbLsfPDZ3WJ5hRTPFU2169')
})

test('marks never top out, and never show an exact count', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 8, 1000, 1_000_000].map(c.markFor), [0, 1, 2, 2, 3, 4, 10, 20])
})

test('portraits: only small PNGs get in', () => {
  const png = (w, h) => { const b = new Uint8Array(40); b.set([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, w >> 24, w >> 16, w >> 8, w, h >> 24, h >> 16, h >> 8, h]); return c.toB64u(b) }
  assert.ok(c.cleanPortrait(png(512, 512)))
  assert.equal(c.cleanPortrait(png(5000, 10)), null)
  assert.equal(c.cleanPortrait(c.toB64u(new TextEncoder().encode('<svg onload=alert(1)>'.repeat(3)))), null)
})

const rules = {
  version: 0, single_player: true,
  rules: [
    { id: 'caretaker-title', when: { tag: 'caretaker' }, then: [{ kind: 'title', item: 'keeper-of-the-reef' }, { kind: 'narrative', item: 'octopus-greets' }] },
    { id: 'caretaker-head-start', when: { tag: 'caretaker', category: 'mastered-a-role' }, then: [{ kind: 'boost', item: 'cleaning-speed', per_mark: 0.01, cap: 0.08, earn_here: 'Tidy 20 tide pools' }] },
    { id: 'leader-head-start', when: { tag: 'leader' }, then: [{ kind: 'boost', item: 'cleaning-speed', per_mark: 0.005, cap: 0.05, earn_here: 'Tidy 20 tide pools' }] },
  ],
}

test('rules: mistakes are found before a player is', () => {
  assert.deepEqual(c.checkRules(rules), [])
  const boost = (e, single = true) => c.checkRules({ version: 0, single_player: single, rules: [{ id: 'x', when: { tag: 'leader' }, then: [{ kind: 'boost', item: 'speed', per_mark: 0.01, cap: 0.05, earn_here: 'Play', ...e }] }] })
  assert.match(boost({ cap: 0.5 })[0], /cap of at most/)
  assert.match(boost({ earn_here: '' })[0], /first-time player/)
  assert.match(boost({}, false)[0], /single-player/)
  assert.match(c.checkRules({ version: 0, rules: [{ id: 'x', when: { claim: 'champion' }, then: [{ kind: 'title', item: 't' }] }] })[0], /issuer/)
})

test('rules: a very long history still gets a small, capped boost', () => {
  const claim = (mark) => ({ issuer: 'https://ballpark.example/game', game: 'Example Ballpark', id: 'head-of-facilities', category: 'mastered-a-role', tags: ['caretaker', 'leader'], mark, trust: 'device-signed' })
  const boostOf = (list, o) => c.applyRules(rules, list, o).filter((e) => e.kind === 'boost').map((e) => e.amount)
  assert.deepEqual(boostOf([]), [])
  assert.deepEqual(boostOf([claim(3)]), [0.03])
  assert.deepEqual(boostOf([claim(40)]), [0.08])
  assert.deepEqual(boostOf([claim(40)], { boosts: false }), [])
  assert.deepEqual(c.applyRules(rules, [{ ...claim(3), trust: 'self-asserted' }]), [])
})

/** The whole trip: a job well done in one game means something in another, with no server anywhere. */
test('two games and the player’s app, end to end', async (t) => {
  const asked = []
  const answers = { next: true }
  const app = await startApp({ port: 0, decide: async (q) => { asked.push(q); return answers.next } })
  t.after(() => app.stop())
  assert.equal(await link.findApp([app.port]), app.base)
  assert.equal(await link.findApp([1]), null, 'no app is not an error')

  const key = await c.newKey()
  const ballpark = { carryfile_game: 0, id: 'https://ballpark.example/game', name: 'Example Ballpark', keys: [{ kid: 'k1', jwk: c.publicOf(key), trust: 'device-signed', from: '2026-01-01' }] }
  const reef = { carryfile_game: 0, id: 'https://reef.example/game', name: 'Example Reef', keys: [] }

  const a = await link.pair(app.base, ballpark, link.pairingCode())
  const claims = [{ id: 'head-of-facilities', category: 'mastered-a-role', tags: ['caretaker'], name: { en: 'Head of facilities' }, mark: c.markFor(20) }]
  const make = (claim, holder) => c.makeClaim({ game: ballpark.id, kid: 'k1', key, holder, claim })
  assert.equal(await link.give(app.base, a.token, claims, make), 1)

  const b = await link.pair(app.base, reef, link.pairingCode())
  assert.notEqual(a.player.id ?? a.player, b.player.id ?? b.player, 'each game knows the player by a different id')
  const askReef = async () => {
    const nonce = c.newNonce()
    const card = await link.ask(app.base, b.token, { nonce, want: ['name', 'claims'], why: 'To greet you' })
    return card && c.checkCard(card, { trusted: [ballpark], aud: reef.id, nonce })
  }
  const card = await askReef()
  assert.equal(card.name, 'Practice Player')
  assert.deepEqual(c.applyRules(rules, card.claims).map((e) => [e.kind, e.item, e.amount]), [['title', 'keeper-of-the-reef', undefined], ['narrative', 'octopus-greets', undefined], ['boost', 'cleaning-speed', 0.05]])
  assert.match(wholeYou(app.state), /Head of facilities \(Example Ballpark, mark 5\)[\s\S]*Example Reef: name, claims/)

  const copies = app.state.claims[0].copies.map((x) => x.token.split('~')[0])
  assert.equal(new Set(copies.map((x) => x.split('.')[2])).size, 4, 'every copy is different')

  answers.next = false
  assert.equal(await askReef(), null, 'no means no, and it is not an error')
  answers.next = true
  await link.unlink(app.base, b.token)
  await assert.rejects(askReef(), { status: 401 })
  assert.equal(app.state.claims.length, 1, 'unlinking a game never takes away what the player carries')
  assert.match(asked[0], /code \d{3}-\d{3}/)
})

test('the app turns web pages away', async (t) => {
  const app = await startApp({ port: 0 })
  t.after(() => app.stop())
  const get = (headers) => fetch(`${app.base}/carryfile`, { headers }).then((r) => r.status)
  assert.equal(await get({ 'carryfile-link': '0' }), 200)
  assert.equal(await get({ 'carryfile-link': '0', origin: 'https://evil.example' }), 403)
  assert.equal(await get({}), 400)
})
