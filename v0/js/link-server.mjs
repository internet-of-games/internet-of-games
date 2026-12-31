// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// The app's side of Carryfile Link v0 (EXPERIMENTAL): it listens on this computer only, turns web pages away and
// passes each question on. For people who make a Carryfile app; a game needs link.mjs instead.
//
// `player` answers for the person. Each question gets a `signal`, aborted when the game stops waiting.
//   link({ manifest, code }, signal)            -> { token, player } or null for no
//   game(token)                                 -> the linked game, or nothing
//   show(game, { nonce, want, why }, signal)    -> a card or null
//   offer(game, claims, signal)                 -> private holder keys, one list for each claim, or null
//   keep(game, claims, keys, copies)            -> how many claims were kept
//   unlink(game)

import { randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { cleanText, publicOf } from './carryfile.mjs'
import { PORTS } from './link.mjs'

export const WANT = ['name', 'look', 'portrait', 'claims']
const MAX = { body: 1_000_000, open: 200, claims: 64, copy: 8192 }
const ID = /^[a-z0-9][a-z0-9-]{0,47}$/
const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const refuse = (status, error) => { throw Object.assign(new Error(error), { status }) }

/** What a game says about itself, cleaned. The code that calls this gets a 400 with the reason. */
export function cleanManifest(m) {
  if (!isObj(m) || typeof m.id !== 'string' || !/^https:\/\/[!-.0-~]{3,200}(\/[!-~]{0,200})?$/.test(m.id)) refuse(400, 'game.id must be an https address')
  const name = cleanText(m.name, 60)
  if (!name) refuse(400, 'game.name is missing')
  const keys = (Array.isArray(m.keys) ? m.keys : []).filter((k) => isObj(k) && isObj(k.jwk) && typeof k.kid === 'string').slice(0, 32)
    .map(({ kid, jwk, trust, from, until, revoked }) => ({ kid, jwk: publicOf(jwk), trust, from, until, revoked: revoked === true }))
  return { id: m.id, name, maker: cleanText(m.maker, 60), keys }
}

/** One achievement a game offers, before it's signed. */
export function cleanOffer(c, i = 0) {
  const at = `claim ${i + 1}`
  if (!isObj(c) || !ID.test(c.id) || !ID.test(c.category)) refuse(400, `${at} needs an id and a category in lowercase words and dashes`)
  const name = cleanText(c.name?.en, 60)
  if (!name) refuse(400, `${at} needs a name in English (name.en)`)
  if (c.mark !== undefined && !(Number.isInteger(c.mark) && c.mark >= 1)) refuse(400, `${at} has a mark that isn't a whole number from 1`)
  const tags = (Array.isArray(c.tags) ? c.tags : []).filter((t) => typeof t === 'string' && ID.test(t)).slice(0, 8)
  return { id: c.id, category: c.category, tags, name, about: cleanText(c.about?.en, 160), mark: c.mark ?? 1 }
}

/** Start listening on the first free port. `patience` is how long a question lives after the game last asked about it. */
export async function serveLink({ ports = PORTS, app, player, patience = 60_000 }) {
  const open = new Map() // questions: id -> { state, seen, stop, game?, ...what the game gets on a yes }
  const later = (rec, run) => {
    if (open.size >= MAX.open) refuse(429, 'too many questions')
    const id = randomBytes(12).toString('base64url')
    const r = { state: 'waiting', seen: Date.now(), stop: new AbortController(), ...rec }
    open.set(id, r)
    Promise.resolve().then(() => run(r.stop.signal, r)).then((v) => Object.assign(r, v ? { ...v, state: 'yes' } : { state: 'no' }), () => { r.state = 'no' })
    return id
  }
  const sweep = setInterval(() => {
    for (const [id, r] of open) if (Date.now() - r.seen > patience) { r.stop.abort(); open.delete(id) }
  }, Math.min(patience, 5000))
  sweep.unref()
  const answer = (r) => {
    if (!r) refuse(404, 'no such question')
    r.seen = Date.now()
    const { state, token, player: who, card, keys } = r
    return state === 'yes' ? { state, token, player: who, card, keys } : { state }
  }

  async function handle(req, body) {
    const [, what, id] = req.url.split('/')
    const route = `${req.method} /${what}`
    if (route === 'GET /carryfile') return { carryfile_link: 0, app }
    if (route === 'POST /pair') {
      const manifest = cleanManifest(body.game)
      const code = cleanText(body.code, 7)
      return { pair: later({}, (signal) => player.link({ manifest, code }, signal)) }
    }
    if (route === 'GET /pair' && id) return answer(open.get(id))
    const game = await player.game((req.headers.authorization ?? '').replace(/^Bearer /, ''))
    if (!game) refuse(401, 'not linked')
    if (route === 'DELETE /pair') { await player.unlink(game); return {} }
    const mine = id && open.get(id)?.game === game.id ? open.get(id) : undefined
    if (req.method === 'GET') return answer(mine)
    if (route === 'POST /ask') {
      const want = WANT.filter((w) => Array.isArray(body.want) && body.want.includes(w))
      if (typeof body.nonce !== 'string' || !body.nonce || body.nonce.length > 256) refuse(400, 'nonce is missing or too long')
      if (!want.length) refuse(400, `want needs at least one of ${WANT.join(', ')}`)
      const why = cleanText(body.why, 160)
      return { ask: later({ game: game.id }, async (signal) => {
        const card = await player.show(game, { nonce: body.nonce, want, why }, signal)
        return card && { card }
      }) }
    }
    if (route === 'POST /give') {
      if (!Array.isArray(body.claims) || !body.claims.length || body.claims.length > MAX.claims) refuse(400, `claims needs 1 to ${MAX.claims} claims`)
      const claims = body.claims.map(cleanOffer)
      if (new Set(claims.map((c) => c.id)).size !== claims.length) refuse(400, 'two claims have the same id')
      return { give: later({ game: game.id, claims }, async (signal) => {
        const secret = await player.offer(game, claims, signal)
        return secret && { secret, keys: secret.map((list) => list.map(publicOf)) }
      }) }
    }
    if (route === 'PUT /give' && mine?.state === 'yes' && mine.secret && !mine.done) {
      mine.done = true
      const copies = mine.secret.map((keys, i) => {
        const got = body.claims?.[i]
        return Array.isArray(got) && got.length === keys.length && got.every((t) => typeof t === 'string' && t.length <= MAX.copy) ? got : null
      })
      const kept = await player.keep(game, mine.claims, mine.secret, copies)
      open.delete(id)
      return { kept }
    }
    return refuse(404, 'no such request')
  }

  let port = 0
  const server = createServer((req, res) => {
    const send = (code, v) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(v)) }
    // Web pages can reach 127.0.0.1 too. A browser always sends one of these headers; an installed game never does.
    if (req.headers.origin !== undefined || req.headers['sec-fetch-site'] !== undefined) return send(403, { error: 'installed games only' })
    // A page that points its own name at this computer still sends that name here.
    if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host) || req.headers['carryfile-link'] !== '0') return send(400, { error: 'not a Carryfile Link request' })
    const parts = []
    let size = 0
    req.on('data', (d) => { size += d.length; if (size > MAX.body) req.destroy(); else parts.push(d) })
    req.on('end', async () => {
      try {
        const body = parts.length ? JSON.parse(Buffer.concat(parts).toString('utf8')) : {}
        send(200, await handle(req, isObj(body) ? body : {}))
      } catch (e) { send(e.status ?? 400, { error: e.status ? e.message : 'not understood' }) }
    })
  })
  for (const [i, p] of ports.entries()) {
    try {
      await new Promise((ok, no) => { server.once('error', no); server.listen(p, '127.0.0.1', () => { server.off('error', no); ok() }) })
      break
    } catch (e) { if (e.code !== 'EADDRINUSE' || i === ports.length - 1) { clearInterval(sweep); throw e } }
  }
  port = server.address().port
  return {
    port,
    base: `http://127.0.0.1:${port}`,
    stop: () => new Promise((done) => {
      clearInterval(sweep)
      for (const r of open.values()) r.stop.abort()
      server.close(done)
      server.closeAllConnections()
    }),
  }
}
