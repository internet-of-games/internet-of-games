#!/usr/bin/env node
// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Writes ../vectors/*.json: made-up keys, games and players that every implementation must agree on.
// Signatures are random, so running this again changes the files. Only do that when the format changes.

import { writeFileSync } from 'node:fs'
import { makeCard, makeClaim, newKey, playerId, publicOf, showClaim, toB64u } from './carryfile.mjs'

const now = 1_798_761_600 // 1 January 2027, noon is not needed: any fixed second will do
const aud = 'https://reef.example/game'
const nonce = 'bm9uY2UtZm9yLXRlc3Rz'
const to = { aud, nonce, now }
const [gameKey, oldKey, stolenKey, strangerKey, holder, thief, player] = await Promise.all(Array.from({ length: 7 }, newKey))
const ballpark = {
  carryfile_game: 0, id: 'https://ballpark.example/game', name: 'Example Ballpark', maker: 'Example Studio',
  keys: [
    { kid: 'k2', jwk: publicOf(gameKey), trust: 'device-signed', from: '2026-12-01' },
    { kid: 'k1', jwk: publicOf(oldKey), trust: 'device-signed', from: '2026-01-01', until: '2026-11-30' },
    { kid: 'k0', jwk: publicOf(stolenKey), trust: 'device-signed', from: '2026-01-01', revoked: true },
  ],
}
const claim = { id: 'head-of-facilities', category: 'mastered-a-role', tags: ['caretaker', 'leader'], name: { en: 'Head of facilities' }, about: { en: 'Rose from janitor to running the building' }, mark: 5 }
const good = (over = {}) => makeClaim({ game: ballpark.id, kid: 'k2', key: gameKey, holder, claim, now, ...over })
const re = (token, i, f) => { const p = token.split('.'); p[i] = toB64u(new TextEncoder().encode(JSON.stringify(f(JSON.parse(Buffer.from(p[i], 'base64url')))))); return p.join('.') }
const base = await good()
const shown = await showClaim(base, holder, to)

const cases = [
  ['a good claim', shown, 'ok'],
  ['a claim that hides its mark counts as mark 1', await showClaim(base, holder, { ...to, show: ['name'] }), 'ok'],
  ['a claim that shows nothing but its kind', await showClaim(base, holder, { ...to, show: [] }), 'ok'],
  ['an old key, used while it was good', await showClaim(await good({ kid: 'k1', key: oldKey, now: Date.parse('2026-06-01') / 1000 }), holder, to), 'ok'],
  ['an old key, used after it ended', await showClaim(await good({ kid: 'k1', key: oldKey }), holder, to), 'outside-key-dates'],
  ['a key that leaked and was revoked', await showClaim(await good({ kid: 'k0', key: stolenKey }), holder, to), 'key-revoked'],
  ['a key the game never had', await showClaim(await good({ kid: 'k9', key: strangerKey }), holder, to), 'unknown-key'],
  ['a forged claim using a real key name', await showClaim(await good({ key: strangerKey }), holder, to), 'bad-signature'],
  ['a game nobody trusts', await showClaim(await good({ game: 'https://mill.example/game' }), holder, to), 'unknown-issuer'],
  ['a changed category', await showClaim(base.replace(/^[^~]+/, (j) => re(j, 1, (p) => ({ ...p, category: 'won-a-season' }))), holder, to), 'bad-signature'],
  ['no signature at all (alg none)', await showClaim(base.replace(/^[^~]+/, (j) => `${re(j, 0, (h) => ({ ...h, alg: 'none' })).split('.').slice(0, 2).join('.')}.`), holder, to), 'wrong-algorithm'],
  ['a shared-secret algorithm (HS256)', await showClaim(base.replace(/^[^~]+/, (j) => re(j, 0, (h) => ({ ...h, alg: 'HS256' }))), holder, to), 'wrong-algorithm'],
  ['a detail nobody signed', `${base}${toB64u(new TextEncoder().encode(JSON.stringify(['c2FsdA', 'mark', 99])))}~${(await showClaim(base, holder, to)).split('~').pop()}`, 'bad-disclosure'],
  ['someone else’s claim', await showClaim(base, thief, to), 'wrong-holder'],
  ['no proof from the player', base, 'wrong-holder'],
  ['a proof made for another game', await showClaim(base, holder, { ...to, aud: 'https://other.example/game' }), 'wrong-audience'],
  ['a proof made for an earlier question', await showClaim(base, holder, { ...to, nonce: 'b2xk' }), 'wrong-nonce'],
  ['a proof from an hour ago', await showClaim(base, holder, { ...to, now: now - 3600 }), 'stale'],
  ['a detail added after the player signed', shown.replace(/~([^~]+)~([^~]+)$/, '~$2'), 'wrong-holder'],
  ['far too long', `${shown}${'A'.repeat(9000)}`, 'too-big'],
  ['not a claim', 'hello', 'wrong-holder'],
]
const look = { figure: 'feminine', height: 'tall', build: 'athletic', skin: 6, hair: 'curly', hairColor: '#2e1f17', colors: ['#0b3d2e', '#ffbf1f'], extras: ['glasses'], power: 9000, eyeColor: 'red' }
const cards = [
  ['a full card', await makeCard({ player, ...to, name: 'Robin', look, claims: [shown] }), 'ok'],
  ['a card with one good claim and one bad one', await makeCard({ player, ...to, name: 'Robin', claims: [shown, cases[7][1]] }), 'ok'],
  ['a card that shares nothing', await makeCard({ player, ...to }), 'ok'],
  ['a name full of invisible characters', await makeCard({ player, ...to, name: '\u202eRo\u200bbin\n\u0007 the   Great and Terrible, Ruler of All' }), 'ok'],
  ['a Persian name that needs its invisible joiner', await makeCard({ player, ...to, name: '\u0646\u06cc\u06a9\u200c\u0646\u0627\u0645' }), 'ok'],
  ['a card for another game', await makeCard({ player, ...to, aud: 'https://other.example/game' }), 'wrong-audience'],
  ['a card with a changed name', re(await makeCard({ player, ...to, name: 'Robin' }), 1, (p) => ({ ...p, name: 'Admin' })), 'bad-signature'],
]
const out = (name, v) => writeFileSync(new URL(`../vectors/${name}.json`, import.meta.url), `${JSON.stringify(v, null, 1)}\n`)
const rows = (list) => list.map(([name, input, expect]) => ({ name, input, expect }))
out('claims', { note: 'Synthetic test data, CC0. Keys here are public on purpose: never use them.', trusted: [ballpark], aud, nonce, now, cases: rows(cases) })
out('cards', { note: 'Synthetic test data, CC0.', trusted: [ballpark], aud, nonce, now, player: { jwk: publicOf(player), id: playerId(player) }, cases: rows(cards) })
out('issue', { note: 'Synthetic test data, CC0. For testing that your engine can sign: the private key is public on purpose.', game: ballpark.id, kid: 'k2', key: gameKey, holder: publicOf(holder), holder_key: holder, claim, now })
console.log(`${cases.length} claims, ${cards.length} cards`)
