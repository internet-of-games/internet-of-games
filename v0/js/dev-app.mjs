#!/usr/bin/env node
// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// A practice Carryfile app (EXPERIMENTAL), for building and testing a game without the real app.
// It keeps keys in a plain file, so use it with made-up players only.
//
//   node dev-app.mjs --file me.json            asks yes or no in the terminal
//   node dev-app.mjs --file me.json --yes      says yes to everything (for automatic tests)
//   node dev-app.mjs --file me.json --show     prints everything in the file and what each game was shown

import { randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { pathToFileURL } from 'node:url'
import { makeCard, newKey, playerId, showClaim } from './carryfile.mjs'
import { serveLink } from './link-server.mjs'
import { PORTS } from './link.mjs'

const COPIES = 4
const empty = () => ({ carryfile: 0, me: { name: 'Practice Player', look: {}, portrait: null }, games: {}, claims: [], shown: [] })
const newToken = () => randomBytes(32).toString('base64url')

/** Start the app. `decide(question)` answers yes or no for the player. */
export async function startApp({ port = PORTS[0], state = empty(), save = () => {}, decide = async () => true } = {}) {
  /** One unused copy of each claim per game, and the same one each time that game asks again. */
  const pick = (game) => state.claims.filter((c) => c.issuer !== game.id).flatMap((c) => {
    const copy = c.copies.find((x) => x.game === game.id) ?? c.copies.find((x) => !x.game)
    if (!copy) return []
    copy.game = game.id
    return [copy]
  })

  const player = {
    game: (token) => {
      const got = Buffer.from(token)
      return Object.values(state.games).find((g) => { const t = Buffer.from(g.token); return t.length === got.length && timingSafeEqual(t, got) })
    },
    async link({ manifest: { id, name }, code }) {
      if (!await decide(`Link "${name}"? It should show the code ${code}.`)) return null
      const key = state.games[id]?.key ?? await newKey()
      const token = newToken()
      state.games[id] = { id, name, key, token }
      save(state)
      return { token, player: playerId(key) }
    },
    unlink(game) { game.token = newToken(); save(state) }, // the old token stops working
    async show(game, { nonce, want, why }) {
      if (!await decide(`Show ${game.name} your ${want.join(', ')}? It says: "${why}"`)) return null
      const to = { aud: game.id, nonce }
      const copies = want.includes('claims') ? pick(game) : []
      const claims = await Promise.all(copies.map((c) => showClaim(c.token, c.key, to)))
      const has = (w) => want.includes(w) && state.me[w] ? state.me[w] : undefined
      const card = await makeCard({ player: game.key, ...to, name: has('name'), look: has('look'), portrait: has('portrait'), claims })
      state.shown.push({ game: game.name, at: new Date().toISOString(), what: want, claims: copies.map((c) => c.id) })
      save(state)
      return card
    },
    async offer(game, claims) {
      if (!await decide(`Keep these from ${game.name}: ${claims.map((c) => c.name).join(', ')}?`)) return null
      return Promise.all(claims.map(() => Promise.all(Array.from({ length: COPIES }, newKey))))
    },
    keep(game, claims, keys, copies) {
      let kept = 0
      claims.forEach((c, i) => {
        if (!copies[i]) return
        state.claims = state.claims.filter((x) => !(x.issuer === game.id && x.id === c.id))
        state.claims.push({ issuer: game.id, from: game.name, id: c.id, name: c.name, mark: c.mark, copies: copies[i].map((token, j) => ({ id: c.id, token, key: keys[i][j] })) })
        kept++
      })
      save(state)
      return kept
    },
  }
  const server = await serveLink({ ports: [port], app: { name: 'Practice Carryfile app', version: '0' }, player })
  return { ...server, state }
}

/** Everything the player carries, and what each game was shown (ADR-0011), as plain text. */
export function wholeYou(s) {
  const lines = [`You: ${s.me.name}`, '', 'What you carry:']
  for (const c of s.claims) lines.push(`  ${c.name || c.id} (${c.from}${c.mark ? `, mark ${c.mark}` : ''})`)
  if (!s.claims.length) lines.push('  nothing yet')
  lines.push('', 'What each game was shown:')
  for (const x of s.shown) lines.push(`  ${x.at.slice(0, 16).replace('T', ' ')}  ${x.game}: ${x.what.join(', ')}${x.claims.length ? ` (${x.claims.join(', ')})` : ''}`)
  if (!s.shown.length) lines.push('  nothing yet')
  return lines.join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined }
  const file = arg('--file') ?? 'practice-carryfile.json'
  const state = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : empty()
  if (process.argv.includes('--show')) console.log(wholeYou(state))
  else {
    const io = process.argv.includes('--yes') ? null : createInterface({ input: process.stdin, output: process.stdout })
    let turn = Promise.resolve() // one question at a time
    const decide = (q) => (turn = turn.then(async () => {
      if (io) return /^y/i.test(await io.question(`${q} [y/n] `))
      console.log(`${q} yes`)
      return true
    }))
    const save = (s) => { writeFileSync(`${file}.new`, JSON.stringify(s, null, 1), { mode: 0o600 }); renameSync(`${file}.new`, file) }
    const app = await startApp({ port: Number(arg('--port') ?? PORTS[0]), state, save, decide })
    console.log(`Practice Carryfile app on ${app.base}, keeping ${file}. Made-up players only.`)
  }
}
