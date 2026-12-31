// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// The player's file and every rule about sharing it. No windows and no files here, so all of it can be tested in Node.
// It answers the questions that v0/js/link-server.mjs passes on, and waits for the player whenever there's a choice.

import { createHash, randomBytes } from 'node:crypto'
import { LIMITS, Refused, checkClaim, cleanLook, cleanPortrait, cleanText, fromB64u, makeCard, newKey, newNonce, playerId, showClaim } from '../../v0/js/carryfile.mjs'
import { WANT } from '../../v0/js/link-server.mjs'

const COPIES = 4 // signed copies of each achievement: one for each game that sees it
const WAITING = 8 // questions at once, from all games together
const NOS = 3 // "Not now" answers in a day before a game goes quiet
const PER_GAME = 64 // achievements kept from one game
const RECORD = 5000 // lines in the sharing record

const hash = (token) => createHash('sha256').update(token).digest('base64url')
const refOf = (c) => `${c.issuer}|${c.id}`
/** The two games inside the app itself (practice.mjs). */
export const PRETEND = { park: 'https://ballpark.example/practice', reef: 'https://reef.example/practice' }
const isPretend = (id) => Object.values(PRETEND).includes(id)
/** Addresses under .example can never belong to anyone (RFC 2606), so games that use them are for practice. */
export const isPractice = (id) => { try { return new URL(id).hostname.endsWith('.example') } catch { return false } }

export const newState = () => ({ carryfile: 0, me: { name: '', look: {}, portrait: null }, games: {}, claims: [], shown: [], nos: {}, settings: { stayOpen: false }, backedUp: null })

/** What a backup may bring back. Somebody else could have made the file, so it never brings a linked game or a remembered choice. */
export const fromBackup = (b) => ({
  ...newState(), claims: b.claims, shown: b.shown, backedUp: b.backedUp ?? null,
  me: { name: cleanText(b.me?.name, LIMITS.nameChars), look: cleanLook(b.me?.look), portrait: cleanPortrait(b.me?.portrait) ? b.me.portrait : null },
  games: Object.fromEntries(Object.entries(b.games).map(([id, g]) => [id, { ...g, token: null, share: {}, keep: 'ask' }])),
})

/**
 * `save()` runs after every change that has to last. `changed(why)` runs whenever the screen should be drawn again;
 * why is 'question' when a new one is waiting.
 */
export function createPlayer({ state, save = async () => {}, changed = () => {}, now = Date.now }) {
  const waiting = new Map()
  const notes = [] // things to tell the player once
  const today = () => { const d = new Date(now()); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  const muted = (id) => state.nos[id]?.day === today() && state.nos[id].count >= NOS
  const done = async (why) => { await save(); changed(why) }

  // ---------------------------------------------------------------- questions

  const settle = (q, reply) => { if (waiting.delete(q.id)) { q.resolve(reply); changed('answer') } }

  function ask(q, signal) {
    if (muted(q.game.id)) return Promise.resolve(null)
    for (const old of waiting.values()) if (old.kind === q.kind && old.game.id === q.game.id) settle(old, null) // the newest one counts
    if (waiting.size >= WAITING) return Promise.resolve(null)
    return new Promise((resolve) => {
      const id = randomBytes(9).toString('base64url')
      const mine = { ...q, id, resolve }
      waiting.set(id, mine)
      signal?.addEventListener('abort', () => settle(mine, null)) // the game was closed or stopped waiting
      changed('question')
    })
  }

  /** The player's answer. reply: { yes, parts?, claims?, remember? }. Anything but yes: true is a no. */
  async function answer(id, reply) {
    const q = waiting.get(id)
    if (!q) return
    if (reply?.yes === true) return settle(q, reply)
    const n = state.nos[q.game.id]
    state.nos[q.game.id] = { day: today(), count: n?.day === today() ? n.count + 1 : 1 }
    if (muted(q.game.id)) notes.push({ kind: 'quiet', game: q.game.name })
    settle(q, null)
    await done()
  }

  // ---------------------------------------------------------------- what games ask, through the link

  const brief = (g) => ({ id: g.id, name: g.name, maker: g.maker, practice: isPractice(g.id), pretend: isPretend(g.id) })
  const sharable = (g) => state.claims.filter((c) => c.issuer !== g.id) // a game already knows what it gave
  /** The copy this game gets: the same one every time, or one nobody has seen yet. */
  const copyFor = (c, id) => c.copies.find((x) => x.game === id) ?? c.copies.find((x) => !x.game)

  const link = {
    game: (token) => { const h = hash(token); return Object.values(state.games).find((g) => g.token && g.token === h) },

    async link({ manifest, code }, signal) {
      const old = state.games[manifest.id]
      const reply = await ask({ kind: 'link', game: brief(manifest), code, again: Boolean(old?.token) }, signal)
      if (!reply) return null
      const token = randomBytes(32).toString('base64url')
      const key = old?.key ?? await newKey()
      // Linking again starts with no remembered choices: the program asking may not be the one that was linked before.
      state.games[manifest.id] = { ...manifest, key, token: hash(token), since: old?.since ?? now(), share: {}, keep: 'ask' }
      await done()
      return { token, player: playerId(key) }
    },

    async unlink(game) { game.token = null; await done() },

    async show(game, { nonce, want, why }, signal) {
      let choice = want.every((w) => w in game.share) ? game.share : null
      const remembered = Boolean(choice)
      if (!choice) {
        const reply = await ask({ kind: 'show', game: brief(game), want, why }, signal)
        if (!reply) return null
        const yes = (w) => want.includes(w) && Array.isArray(reply.parts) && reply.parts.includes(w)
        choice = Object.fromEntries(want.map((w) => [w, w === 'claims' ? (yes(w) ? cleanPick(reply.claims) : []) : yes(w)]))
        if (reply.remember === true) game.share = { ...game.share, ...choice }
      }
      if (!game.token) return null // unlinked while the question was open

      const to = { aud: game.id, nonce, now: Math.floor(now() / 1000) }
      const part = (w) => (want.includes(w) && choice[w] === true ? state.me[w] || undefined : undefined)
      const [name, look, portrait] = [part('name'), part('look'), part('portrait')]
      const claims = []
      const seen = []
      let room = LIMITS.cardBytes - 8000 - (portrait?.length ?? 0) * 4 / 3
      const pick = want.includes('claims') ? choice.claims : []
      for (const c of [...sharable(game)].sort((a, b) => b.got - a.got)) {
        if (pick !== 'all' && !pick.includes(refOf(c))) continue
        const copy = copyFor(c, game.id)
        if (!copy || claims.length >= LIMITS.claims) continue
        const shown = await showClaim(copy.token, copy.key, to)
        if ((room -= shown.length * 4 / 3 + 8) < 0) break
        copy.game = game.id
        claims.push(shown)
        seen.push({ ref: refOf(c), name: c.name, from: c.from, mark: c.mark })
      }
      const hasLook = look && Object.keys(look).length > 0
      const card = await makeCard({ player: game.key, ...to, name, look: hasLook ? look : undefined, portrait, claims })
      record(game, [name && 'name', hasLook && 'look', portrait && 'portrait'].filter(Boolean), seen, remembered)
      await done()
      return card
    },

    async offer(game, claims, signal) {
      if (game.keep !== 'always') {
        const list = claims.map((c) => ({ ...c, had: find(game, c.id)?.mark }))
        const reply = await ask({ kind: 'keep', game: brief(game), claims: list }, signal)
        if (!reply) return null
        if (reply.remember === true) game.keep = 'always'
      }
      return Promise.all(claims.map(() => Promise.all(Array.from({ length: COPIES }, newKey))))
    },

    async keep(game, claims, keys, copies) {
      let kept = 0
      const first = state.claims.length === 0
      for (const [i, offered] of claims.entries()) {
        const old = find(game, offered.id)
        if (old && old.mark > offered.mark) { kept++; continue } // a new save file never takes away what was earned
        if (!old && state.claims.filter((c) => c.issuer === game.id).length >= PER_GAME) continue
        const good = copies[i] && await Promise.all(copies[i].map((t, j) => matches(game, offered, t, keys[i][j])))
        if (!good?.every(Boolean)) { notes.push({ kind: 'refused', game: game.name, name: offered.name }); continue }
        state.claims = state.claims.filter((c) => c !== old)
        state.claims.push({ ...offered, issuer: game.id, from: game.name, day: good[0], got: now(), copies: copies[i].map((token, j) => ({ token, key: keys[i][j] })) })
        kept++
      }
      if (kept) notes.push({ kind: 'kept', game: game.name, count: kept, first })
      await done()
      return kept
    },
  }

  const find = (game, id) => state.claims.find((c) => c.issuer === game.id && c.id === id)
  const cleanPick = (v) => (v === 'all' ? 'all' : (Array.isArray(v) ? v : []).filter((r) => state.claims.some((c) => refOf(c) === r)))

  /** Is this signed copy really what the game offered, made for our key? Gives the day it was signed, or nothing. */
  async function matches(game, offered, token, key) {
    const to = { aud: 'https://self.example/check', nonce: newNonce(), now: Math.floor(now() / 1000) }
    let c
    try { c = await checkClaim(await showClaim(token, key, to), { ...to, trusted: [game] }) } catch (e) {
      // A game can start using a new key after it was linked. The games that read the claim still check that key themselves.
      if (!(e instanceof Refused) || e.reason !== 'unknown-key') return null
      c = readOnly(token, game)
      if (c?.holder.x !== key.x || c.holder.y !== key.y) return null
    }
    return c && c.id === offered.id && c.category === offered.category && c.name === offered.name && c.about === offered.about && c.mark === offered.mark ? c.day : null
  }

  function record(game, what, claims, remembered) {
    const at = now()
    const last = state.shown.at(-1)
    const same = last && last.id === game.id && last.remembered && remembered && new Date(last.at).toDateString() === new Date(at).toDateString()
      && JSON.stringify([last.what, last.claims]) === JSON.stringify([what, claims])
    if (same) { last.times = (last.times ?? 1) + 1; last.at = at } else state.shown.push({ at, id: game.id, game: game.name, what, claims, remembered })
    if (state.shown.length > RECORD) state.shown.splice(0, state.shown.length - RECORD)
  }

  // ---------------------------------------------------------------- what the player does in the app

  const acts = {
    answer: ({ id, reply }) => answer(id, reply),
    setMe({ name, look }) {
      if (name !== undefined) state.me.name = cleanText(name, LIMITS.nameChars)
      if (look !== undefined) state.me.look = cleanLook(look)
      return done()
    },
    setPortrait({ png }) {
      if (png !== null && !cleanPortrait(png)) throw new Error('not a small PNG')
      state.me.portrait = png
      return done()
    },
    /** part: name, look, portrait, claims or keep. value: null asks every time. */
    setShare({ id, part, value }) {
      const g = state.games[id]
      if (!g) return undefined
      if (part === 'keep') g.keep = value === 'always' ? 'always' : 'ask'
      else if (WANT.includes(part)) {
        if (value === null) delete g.share[part]
        else g.share[part] = part === 'claims' ? cleanPick(value) : value === true
      }
      return done()
    },
    async unlinkGame({ id }) { if (state.games[id]) await link.unlink(state.games[id]) },
    unmute({ id }) { delete state.nos[id]; return done() },
    removeClaim({ ref }) { state.claims = state.claims.filter((c) => refOf(c) !== ref); return done() },
    setStayOpen({ on }) { state.settings.stayOpen = on === true; return done() },
    /** Forget the pretend games, what they gave and what they saw. */
    clearPractice() {
      for (const q of [...waiting.values()]) if (q.game.pretend) settle(q, null)
      for (const id of Object.keys(state.games)) if (isPretend(id)) delete state.games[id]
      for (const id of Object.keys(state.nos)) if (isPretend(id)) delete state.nos[id]
      state.claims = state.claims.filter((c) => !isPretend(c.issuer))
      state.shown = state.shown.filter((s) => !isPretend(s.id))
      for (const c of state.claims) for (const x of c.copies) if (x.game && isPretend(x.game)) delete x.game
      return done()
    },
  }

  /** Everything the screen needs, and no keys or tokens. */
  function view() {
    for (const [id, n] of Object.entries(state.nos)) if (n.day !== today()) delete state.nos[id]
    return {
      me: state.me,
      claims: [...state.claims].sort((a, b) => b.got - a.got).map((c) => ({
        ref: refOf(c), issuer: c.issuer, from: c.from, practice: isPractice(c.issuer), pretend: isPretend(c.issuer), id: c.id, category: c.category, tags: c.tags, name: c.name, about: c.about, mark: c.mark, day: c.day,
        seenBy: [...new Set(state.shown.filter((s) => s.claims.some((x) => x.ref === refOf(c))).map((s) => s.game))],
        copiesLeft: c.copies.filter((x) => !x.game).length,
      })),
      games: Object.values(state.games).sort((a, b) => b.since - a.since).map((g) => ({
        ...brief(g), linked: Boolean(g.token), since: g.since, share: g.share, keep: g.keep, muted: muted(g.id),
        gave: state.claims.filter((c) => c.issuer === g.id).length,
        lastShown: state.shown.findLast((s) => s.id === g.id)?.at ?? null,
        // Achievements it may see, but that have no unused copy left for it.
        noCopy: sharable(g).filter((c) => !copyFor(c, g.id) && (g.share.claims === 'all' || g.share.claims?.includes(refOf(c)))).map((c) => c.name),
      })),
      quiet: Object.keys(state.nos).filter((id) => muted(id) && !state.games[id]),
      shown: [...state.shown].reverse().map((s) => ({ ...s, practice: isPractice(s.id) })),
      questions: [...waiting.values()].map(({ resolve, ...q }) => q),
      settings: state.settings,
      backedUp: state.backedUp,
      notes: notes.splice(0),
    }
  }

  return { link, acts, view, state, stop: () => { for (const q of [...waiting.values()]) settle(q, null) } }
}

/** Read a claim without checking its signature. Only for a key we haven't seen, and only to compare it with the offer. */
function readOnly(token, game) {
  try {
    const json = (t) => JSON.parse(new TextDecoder().decode(fromB64u(t)))
    const [jws, ...rest] = token.split('~')
    const p = json(jws.split('.')[1])
    if (p.iss !== game.id) return null
    const open = Object.fromEntries(rest.filter(Boolean).map((d) => json(d).slice(1)))
    return { holder: p.cnf.jwk, id: p.claim, category: p.category, name: cleanText(open.name?.en, 60), about: cleanText(open.about?.en, 160), mark: open.mark ?? 1, day: new Date(p.iat * 1000).toISOString().slice(0, 10) }
  } catch { return null }
}
