#!/usr/bin/env node
// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// A practice Carryfile app (EXPERIMENTAL), for building and testing a game before the real app exists.
// It keeps keys in a plain file, so use it with made-up players only.
//
//   node dev-app.mjs --file me.json            asks yes or no in the terminal
//   node dev-app.mjs --file me.json --yes      says yes to everything (for automatic tests)
//   node dev-app.mjs --file me.json --show     prints everything in the file and what each game was shown

import { createServer } from 'node:http'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { pathToFileURL } from 'node:url'
import { cleanText, makeCard, newKey, playerId, publicOf, showClaim } from './carryfile.mjs'
import { PORTS } from './link.mjs'

const COPIES = 4
const WANT = ['name', 'look', 'portrait', 'claims']
const empty = () => ({ carryfile: 0, me: { name: 'Practice Player', look: {}, portrait: null }, games: {}, claims: [], shown: [] })

/** Start the app. `decide(question)` answers yes or no for the player. */
export async function startApp({ port = PORTS[0], state = empty(), save = () => {}, decide = async () => true } = {}) {
  const open = new Map() // things waiting for the player: id -> { state, token?, ... }
  const id = () => randomBytes(12).toString('base64url')
  const later = (rec, question, onYes) => {
    const key = id()
    open.set(key, { state: 'waiting', ...rec })
    if (open.size > 200) open.delete(open.keys().next().value)
    Promise.resolve(decide(question)).then(async (yes) => {
      const r = open.get(key)
      if (r) Object.assign(r, yes ? { ...(await onYes()), state: 'yes' } : { state: 'no' })
      save(state)
    }).catch(() => { const r = open.get(key); if (r) r.state = 'no' })
    return key
  }
  const gameFor = (req) => {
    const got = Buffer.from((req.headers.authorization ?? '').replace(/^Bearer /, ''))
    return Object.values(state.games).find((g) => { const t = Buffer.from(g.token); return t.length === got.length && timingSafeEqual(t, got) })
  }

  /** One unused copy of each claim per game, and the same one each time that game asks again. */
  const pick = (game) => state.claims.filter((c) => c.issuer !== game.id).flatMap((c) => {
    const copy = c.copies.find((x) => x.game === game.id) ?? c.copies.find((x) => !x.game)
    if (!copy) return []
    copy.game = game.id
    return [copy]
  })

  async function handle(req, body) {
    const [, what, key] = req.url.split('/')
    const route = `${req.method} /${what}`
    if (route === 'GET /carryfile') return { carryfile_link: 0, app: { name: 'Practice Carryfile app', version: '0' } }
    if (route === 'POST /pair') {
      const g = body.game ?? {}
      const name = cleanText(g.name, 60)
      if (typeof g.id !== 'string' || !/^https:\/\/\S{3,200}$/.test(g.id) || !name) throw 400
      const old = state.games[g.id]
      return { pair: later({}, `Link "${name}"? It should show the code ${cleanText(body.code, 7)}.`, async () => {
        const player = old?.key ?? await newKey()
        const token = randomBytes(32).toString('base64url')
        state.games[g.id] = { id: g.id, name, key: player, token }
        return { token, player: playerId(player) }
      }) }
    }
    if (route === 'GET /pair' && key) return answer(open.get(key))
    const game = gameFor(req)
    if (!game) throw 401
    if (route === 'DELETE /pair') { game.token = id() + id(); save(state); return {} } // the old token stops working
    if (req.method === 'GET') { const r = open.get(key); if (r?.game !== game.id) throw 404; return answer(r) }
    if (route === 'POST /ask') {
      const want = WANT.filter((w) => (body.want ?? []).includes(w))
      if (typeof body.nonce !== 'string' || !want.length) throw 400
      return { ask: later({ game: game.id }, `Show ${game.name} your ${want.join(', ')}? It says: "${cleanText(body.why, 160)}"`, async () => {
        const to = { aud: game.id, nonce: body.nonce }
        const copies = want.includes('claims') ? pick(game) : []
        const claims = await Promise.all(copies.map((c) => showClaim(c.token, c.key, to)))
        const has = (w) => want.includes(w) && state.me[w] ? state.me[w] : undefined
        const card = await makeCard({ player: game.key, ...to, name: has('name'), look: has('look'), portrait: has('portrait'), claims })
        state.shown.push({ game: game.name, at: new Date().toISOString(), what: want, claims: copies.map((c) => c.id) })
        return { card }
      }) }
    }
    if (route === 'POST /give') {
      const list = Array.isArray(body.claims) ? body.claims.slice(0, 64) : []
      if (!list.length) throw 400
      const names = list.map((c) => cleanText(c?.name?.en, 60)).join(', ')
      return { give: later({ game: game.id, list }, `Keep these from ${game.name}: ${names}?`, async () => {
        const secret = await Promise.all(list.map(() => Promise.all(Array.from({ length: COPIES }, newKey))))
        return { secret, keys: secret.map((k) => k.map(publicOf)) }
      }) }
    }
    if (route === 'PUT /give') {
      const r = open.get(key)
      if (r?.game !== game.id || r.state !== 'yes' || r.done) throw 404
      r.done = true
      let kept = 0
      r.list.forEach((c, i) => {
        const tokens = body.claims?.[i]
        if (!Array.isArray(tokens) || tokens.length !== COPIES || tokens.some((t) => typeof t !== 'string' || t.length > 8192)) return
        state.claims = state.claims.filter((x) => !(x.issuer === game.id && x.id === c.id))
        state.claims.push({ issuer: game.id, from: game.name, id: c.id, name: cleanText(c.name?.en, 60), mark: c.mark, copies: tokens.map((token, j) => ({ id: c.id, token, key: r.secret[i][j] })) })
        kept++
      })
      save(state)
      return { kept }
    }
    throw 404
  }
  const answer = (r) => {
    if (!r) throw 404
    const { state: s, token, player, card, keys } = r
    return s === 'yes' ? { state: s, token, player, card, keys } : { state: s }
  }

  const server = createServer((req, res) => {
    const send = (code, v) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(v)) }
    // Web pages can reach 127.0.0.1 too. A browser always sends one of these headers; an installed game never does.
    if (req.headers.origin !== undefined || req.headers['sec-fetch-site'] !== undefined) return send(403, { error: 'installed games only' })
    if (!/^(127\.0\.0\.1|localhost):\d+$/.test(req.headers.host ?? '') || req.headers['carryfile-link'] !== '0') return send(400, { error: 'not a Carryfile Link request' })
    const parts = []
    let size = 0
    req.on('data', (d) => { size += d.length; if (size > 1_000_000) req.destroy(); else parts.push(d) })
    req.on('end', async () => {
      try { send(200, await handle(req, parts.length ? JSON.parse(Buffer.concat(parts).toString('utf8')) : {})) } catch (e) {
        send(typeof e === 'number' ? e : 400, { error: 'refused' })
      }
    })
  })
  await new Promise((ok, no) => { server.once('error', no); server.listen(port, '127.0.0.1', ok) })
  return { port: server.address().port, base: `http://127.0.0.1:${server.address().port}`, state, stop: () => new Promise((r) => { server.close(r); server.closeAllConnections() }) }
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
