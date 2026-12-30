// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Carryfile v0 (EXPERIMENTAL): make and check achievement claims and player cards.
// One file, no dependencies. Runs in Node 20+, Electron and current browsers (Web Crypto).
// What it does is described in ../formats.md; every refusal reason is listed there too.

export const VERSION = 0
/** The type of every v0 achievement claim (the SD-JWT `vct`). A name, never fetched. */
export const CLAIM_TYPE = 'https://github.com/internet-of-games#achievement-v0'
export const LIMITS = { claimBytes: 8192, cardBytes: 600_000, portraitBytes: 262_144, claims: 64, disclosures: 16, nameChars: 32, boost: 0.1 }
const DAY = 86_400
const TRUST = ['self-asserted', 'device-signed', 'server-signed']

/** Thrown when something doesn't check out. `reason` is one of the short codes in formats.md. */
export class Refused extends Error {
  constructor(reason, detail = '') {
    super(detail ? `${reason}: ${detail}` : reason)
    this.name = 'Refused'
    this.reason = reason
  }
}
const refuse = (reason, detail) => { throw new Refused(reason, detail) }

// ---------------------------------------------------------------- bytes

const enc = new TextEncoder()
const dec = new TextDecoder('utf-8', { fatal: true })
const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)

export function toB64u(bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}
export function fromB64u(text) {
  if (typeof text !== 'string' || !/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) refuse('malformed', 'not base64url')
  return Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
}
const jsonB64u = (v) => toB64u(enc.encode(JSON.stringify(v)))
function readJson(b64u, what) {
  let v
  try { v = JSON.parse(dec.decode(fromB64u(b64u))) } catch { refuse('malformed', what) }
  return v
}
const hash = async (text) => toB64u(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text))))

// ---------------------------------------------------------------- keys

const ES256 = { name: 'ECDSA', namedCurve: 'P-256' }
const SIGN = { name: 'ECDSA', hash: 'SHA-256' }
const COORD = /^[A-Za-z0-9_-]{43}$/

/** Only the public half, in one fixed shape. */
export const publicOf = (jwk) => ({ kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y })
const isPublic = (k) => isObj(k) && k.kty === 'EC' && k.crv === 'P-256' && COORD.test(k.x) && COORD.test(k.y) && !('d' in k)

/** A new key pair. Keep `d` secret; share `publicOf(key)`. */
export async function newKey() {
  const pair = await crypto.subtle.generateKey(ES256, true, ['sign', 'verify'])
  const { kty, crv, x, y, d } = await crypto.subtle.exportKey('jwk', pair.privateKey)
  return { kty, crv, x, y, d }
}

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
/** The did:key name of a P-256 public key (multicodec 0x1200, compressed point, base58btc). */
export function playerId(jwk) {
  const y = fromB64u(jwk.y)
  const bytes = [0x80, 0x24, 2 + (y[y.length - 1] & 1), ...fromB64u(jwk.x)]
  const digits = [0]
  for (const byte of bytes) {
    let carry = byte
    for (let i = 0; i < digits.length; i++) {
      carry += digits[i] * 256
      digits[i] = carry % 58
      carry = Math.floor(carry / 58)
    }
    while (carry) { digits.push(carry % 58); carry = Math.floor(carry / 58) }
  }
  return `did:key:z${digits.reverse().map((d) => B58[d]).join('')}`
}

async function sign(header, payload, key) {
  const body = `${jsonB64u(header)}.${jsonB64u(payload)}`
  const k = await crypto.subtle.importKey('jwk', { ...publicOf(key), d: key.d }, ES256, false, ['sign'])
  return `${body}.${toB64u(new Uint8Array(await crypto.subtle.sign(SIGN, k, enc.encode(body))))}`
}

/** Split a compact JWS and check its header. The signature is checked by `verify`. */
function openJws(text, type) {
  const parts = text.split('.')
  if (parts.length !== 3) refuse('malformed', 'expected three parts')
  const header = readJson(parts[0], 'header')
  const payload = readJson(parts[1], 'payload')
  if (!isObj(header) || !isObj(payload)) refuse('malformed', 'not an object')
  if (header.alg !== 'ES256' || 'crit' in header) refuse('wrong-algorithm')
  if (header.typ !== type) refuse('wrong-type')
  return { header, payload, signed: `${parts[0]}.${parts[1]}`, signature: parts[2] }
}
async function verify(jws, jwk) {
  const sig = fromB64u(jws.signature)
  if (sig.length !== 64) refuse('bad-signature')
  let ok = false
  try {
    const k = await crypto.subtle.importKey('jwk', publicOf(jwk), ES256, false, ['verify'])
    ok = await crypto.subtle.verify(SIGN, k, sig, enc.encode(jws.signed))
  } catch { ok = false }
  if (!ok) refuse('bad-signature')
}

/** Forgetting your ID or the nonce would let old or stolen cards through, so it's an error in your code, not a refusal. */
function checkCaller({ aud, nonce, now }) {
  if (!aud || !nonce || typeof aud !== 'string' || typeof nonce !== 'string' || !Number.isFinite(now)) throw new TypeError('aud, nonce and now are required')
}
function checkTime(p, { aud, nonce, now, maxAge }) {
  if (p.aud !== aud) refuse('wrong-audience')
  if (p.nonce !== nonce) refuse('wrong-nonce')
  if (!Number.isFinite(p.iat) || p.iat > now + 600 || p.iat < now - maxAge) refuse('stale')
}
const seconds = () => Math.floor(Date.now() / 1000)
export const newNonce = () => toB64u(crypto.getRandomValues(new Uint8Array(16)))

// ---------------------------------------------------------------- marks: progress with no top

/**
 * How far along, as a whole number with no highest value. Each mark takes twice as much as the one before:
 * 1 time is mark 1, 2 is mark 2, 4 is mark 3, 8 is mark 4, 1,000 is mark 10. Exact counts never leave the game.
 */
export const markFor = (times) => (times >= 1 ? Math.floor(Math.log2(times)) + 1 : 0)

// ---------------------------------------------------------------- claims (SD-JWT credentials)

const ID = /^[a-z0-9][a-z0-9-]{0,47}$/

/**
 * Make one copy of a claim for one holder key. Make a separate copy for every key the player's app sends,
 * so two games that compare notes can't tell they saw the same claim.
 * claim: { id, category, tags?, name: { en: '…' }, about?: { en: '…' }, mark? }
 */
export async function makeClaim({ game, kid, key, holder, claim, now = seconds() }) {
  if (!ID.test(claim.id) || !ID.test(claim.category)) refuse('malformed', 'claim id or category')
  const hidden = { name: claim.name, about: claim.about, mark: claim.mark }
  const disclosures = []
  for (const [k, v] of Object.entries(hidden)) if (v !== undefined) disclosures.push(jsonB64u([newNonce(), k, v]))
  const payload = {
    iss: game,
    iat: Math.floor(now / DAY) * DAY, // the day, not the second: a timestamp would link copies
    vct: CLAIM_TYPE,
    claim: claim.id,
    category: claim.category,
    tags: [...(claim.tags ?? [])],
    cnf: { jwk: publicOf(holder) },
    _sd_alg: 'sha-256',
    _sd: (await Promise.all(disclosures.map(hash))).sort(),
  }
  return `${await sign({ alg: 'ES256', typ: 'dc+sd-jwt', kid }, payload, key)}~${disclosures.map((d) => `${d}~`).join('')}`
}

/** The player's app shows a claim to one game: keep only the details in `show`, and prove it holds the key. */
export async function showClaim(token, holderKey, { aud, nonce, now = seconds(), show = ['name', 'about', 'mark'] }) {
  const [jws, ...rest] = token.split('~')
  const kept = rest.filter((d) => d && show.includes(readJson(d, 'disclosure')[1]))
  const shown = `${jws}~${kept.map((d) => `${d}~`).join('')}`
  return shown + await sign({ alg: 'ES256', typ: 'kb+jwt' }, { iat: now, aud, nonce, sd_hash: await hash(shown) }, holderKey)
}

/**
 * Check a claim another game made. Uses no network: `trusted` is the list of game manifests you ship.
 * Returns { issuer, game, id, category, tags, name, about, mark, trust, day } or throws Refused.
 */
export async function checkClaim(shown, { trusted, aud, nonce, now = seconds(), maxAge = 600 }) {
  checkCaller({ aud, nonce, now })
  if (typeof shown !== 'string') refuse('malformed')
  if (shown.length > LIMITS.claimBytes) refuse('too-big')
  const parts = shown.split('~')
  if (parts.length < 2 || !parts.at(-1)) refuse('wrong-holder', 'no proof from the player')
  const proof = parts.pop()
  const [head, ...disclosures] = parts
  if (disclosures.length > LIMITS.disclosures) refuse('too-big')

  const jws = openJws(head, 'dc+sd-jwt')
  const p = jws.payload
  if (p.vct !== CLAIM_TYPE) refuse('wrong-type')
  const maker = trusted.find((m) => m.id === p.iss) ?? refuse('unknown-issuer')
  const k = (maker.keys ?? []).find((x) => x.kid === jws.header.kid) ?? refuse('unknown-key')
  if (k.revoked) refuse('key-revoked')
  if (!Number.isFinite(p.iat) || p.iat > now + DAY) refuse('stale')
  if (!(p.iat >= Date.parse(k.from) / 1000) || (k.until && !(p.iat < Date.parse(k.until) / 1000 + DAY))) refuse('outside-key-dates')
  await verify(jws, k.jwk)

  if (p._sd_alg !== 'sha-256' || !Array.isArray(p._sd)) refuse('bad-disclosure')
  const open = {}
  for (const d of disclosures) {
    const v = readJson(d, 'disclosure')
    if (!Array.isArray(v) || v.length !== 3 || !['name', 'about', 'mark'].includes(v[1]) || v[1] in open) refuse('bad-disclosure')
    if (!p._sd.includes(await hash(d))) refuse('bad-disclosure')
    open[v[1]] = v[2]
  }

  if (!isPublic(p.cnf?.jwk)) refuse('no-holder-key')
  let kb
  try { kb = openJws(proof, 'kb+jwt'); await verify(kb, p.cnf.jwk) } catch { refuse('wrong-holder') }
  checkTime(kb.payload, { aud, nonce, now, maxAge })
  if (kb.payload.sd_hash !== await hash(`${parts.join('~')}~`)) refuse('wrong-holder')

  if (!ID.test(p.claim) || !ID.test(p.category)) refuse('malformed', 'claim id or category')
  return {
    issuer: maker.id,
    game: cleanText(maker.name, 60),
    id: p.claim,
    category: p.category,
    tags: (Array.isArray(p.tags) ? p.tags : []).filter((t) => typeof t === 'string' && ID.test(t)).slice(0, 8),
    name: isObj(open.name) ? cleanText(open.name.en, 60) : '',
    about: isObj(open.about) ? cleanText(open.about.en, 160) : '',
    mark: Number.isInteger(open.mark) && open.mark >= 1 ? open.mark : 1,
    trust: TRUST.includes(k.trust) ? k.trust : 'self-asserted',
    day: new Date(p.iat * 1000).toISOString().slice(0, 10),
  }
}

// ---------------------------------------------------------------- the card: what one game is shown

/** The player's app makes a card for one game. `player` is the key this player uses with that game only. */
export function makeCard({ player, aud, nonce, now = seconds(), name, look, portrait, claims = [], keys = [] }) {
  const payload = { v: VERSION, aud, nonce, iat: now, player: playerId(player), name, look, portrait, claims, keys: keys.map(publicOf) }
  return sign({ alg: 'ES256', typ: 'carryfile-card+jwt', jwk: publicOf(player) }, payload, player)
}

/**
 * Check a card. A bad card throws; a bad claim inside a good card is dropped and listed in `refused`,
 * so one stale achievement never keeps a player out.
 */
export async function checkCard(card, { trusted = [], aud, nonce, now = seconds(), maxAge = 600 }) {
  checkCaller({ aud, nonce, now })
  if (typeof card !== 'string') refuse('malformed')
  if (card.length > LIMITS.cardBytes) refuse('too-big')
  const jws = openJws(card, 'carryfile-card+jwt')
  const { jwk } = jws.header
  if (!isPublic(jwk)) refuse('no-holder-key')
  await verify(jws, jwk)
  const p = jws.payload
  if (p.v !== VERSION) refuse('wrong-type', 'version')
  if (p.player !== playerId(jwk)) refuse('wrong-holder')
  checkTime(p, { aud, nonce, now, maxAge })
  const claims = []
  const refused = []
  for (const c of (Array.isArray(p.claims) ? p.claims : []).slice(0, LIMITS.claims)) {
    try { claims.push(await checkClaim(c, { trusted, aud, nonce, now, maxAge })) } catch (e) {
      if (!(e instanceof Refused)) throw e
      refused.push(e.reason)
    }
  }
  return {
    player: p.player,
    name: cleanText(p.name, LIMITS.nameChars),
    look: cleanLook(p.look),
    portrait: cleanPortrait(p.portrait),
    claims,
    refused,
    keys: (Array.isArray(p.keys) ? p.keys : []).filter(isPublic).slice(0, 256).map(publicOf),
  }
}

// ---------------------------------------------------------------- cleaning what other people wrote

/**
 * Text from outside is data: no control, invisible or direction-changing characters, and a length limit.
 * Two invisible joiners (U+200C and U+200D) stay after a non-ASCII letter, because Persian, Hindi and others need them.
 */
export function cleanText(v, max) {
  if (typeof v !== 'string') return ''
  const plain = v.normalize('NFC').replace(/(?<![^\x00-\x7f\p{C}\p{Z}])[\u200c\u200d]|(?![\u200c\u200d])[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/gu, ' ').trim()
  return [...plain].slice(0, max).join('').trim()
}

export const LOOK = {
  figure: ['feminine', 'masculine', 'neutral'],
  height: ['short', 'average', 'tall'],
  build: ['lean', 'athletic', 'stocky', 'big'],
  hair: ['bald', 'buzz', 'short', 'medium', 'long', 'curly', 'afro', 'locs', 'braids', 'mohawk', 'covered'],
  facialHair: ['none', 'stubble', 'mustache', 'goatee', 'beard'],
  extras: ['glasses', 'sunglasses', 'freckles', 'wheelchair', 'prosthetic-arm', 'prosthetic-leg', 'hearing-aid', 'cane'],
}
const HEX = /^#[0-9a-f]{6}$/

/** Keep only the look fields this version knows. Everything is optional; unknown values are dropped. */
export function cleanLook(v) {
  const out = {}
  if (!isObj(v)) return out
  for (const k of ['figure', 'height', 'build', 'hair', 'facialHair']) if (LOOK[k].includes(v[k])) out[k] = v[k]
  if (Number.isInteger(v.skin) && v.skin >= 0 && v.skin <= 9) out.skin = v.skin
  for (const k of ['hairColor', 'eyeColor']) if (HEX.test(v[k])) out[k] = v[k]
  const colors = (Array.isArray(v.colors) ? v.colors : []).filter((c) => HEX.test(c)).slice(0, 2)
  if (colors.length) out.colors = colors
  const extras = LOOK.extras.filter((e) => Array.isArray(v.extras) && v.extras.includes(e))
  if (extras.length) out.extras = extras
  return out
}

/** A portrait is a PNG of at most 1,024 by 1,024 pixels and 256 KB. Anything else is left out. */
export function cleanPortrait(b64u) {
  if (typeof b64u !== 'string' || b64u.length > Math.ceil(LIMITS.portraitBytes * 4 / 3)) return null
  let b
  try { b = fromB64u(b64u) } catch { return null }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (b.length < 33 || !png.every((x, i) => b[i] === x) || String.fromCharCode(...b.subarray(12, 16)) !== 'IHDR') return null
  const at = (i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0
  const [w, h] = [at(16), at(20)]
  return w >= 1 && h >= 1 && w <= 1024 && h <= 1024 ? b : null
}

// ---------------------------------------------------------------- rules: what a claim means in your game

const KINDS = ['title', 'cosmetic', 'narrative', 'social', 'boost']

/** Check a rules file when your game is built, not when a player is waiting. Returns a list of problems. */
export function checkRules(file) {
  const bad = []
  const say = (id, what) => bad.push(`${id}: ${what}`)
  if (!isObj(file) || file.version !== VERSION || !Array.isArray(file.rules)) return ['not a version 0 rules file']
  const seen = new Set()
  for (const r of file.rules) {
    const id = r?.id ?? '(no id)'
    if (!ID.test(r?.id)) { say(id, 'needs an id'); continue }
    if (seen.has(id)) say(id, 'used twice')
    seen.add(id)
    const w = r.when
    if (!isObj(w) || !(w.claim || w.category || w.tag)) say(id, 'when needs a claim, a category or a tag')
    if (w?.claim && !w.issuer) say(id, 'a rule for one claim must name its issuer')
    if (w?.min_trust && !TRUST.includes(w.min_trust)) say(id, 'unknown min_trust')
    if (!Array.isArray(r.then) || !r.then.length) { say(id, 'then is empty'); continue }
    for (const e of r.then) {
      if (!KINDS.includes(e?.kind)) say(id, `unknown kind ${e?.kind}`)
      if (typeof e?.item !== 'string' || !e.item) say(id, 'an effect needs an item')
      if (e?.kind !== 'boost') continue
      if (file.single_player !== true) say(id, 'boosts are for single-player games only')
      if (!(e.per_mark > 0) || !(e.cap > 0) || e.cap > LIMITS.boost) say(id, `a boost needs per_mark, and a cap of at most ${LIMITS.boost}`)
      if (typeof e.earn_here !== 'string' || !e.earn_here) say(id, 'a boost needs earn_here: how a first-time player gets the same thing in this game')
    }
  }
  return bad
}

const matches = (w, c) => (!w.issuer || w.issuer === c.issuer) && (!w.claim || w.claim === c.id) && (!w.category || w.category === c.category)
  && (!w.tag || c.tags.includes(w.tag)) && c.mark >= (w.min_mark ?? 1) && TRUST.indexOf(c.trust) >= TRUST.indexOf(w.min_trust ?? 'device-signed')

/**
 * What the checked claims mean here. Each rule gives its effects once, from the best claim that fits it.
 * Boosts to the same thing don't add up: the largest one counts. `boosts: false` is the player's off switch.
 */
export function applyRules(file, claims, { boosts = true } = {}) {
  const out = []
  const best = new Map()
  for (const r of file.rules) {
    const c = claims.filter((x) => matches(r.when, x)).sort((a, b) => b.mark - a.mark)[0]
    if (!c) continue
    for (const e of r.then) {
      if (e.kind !== 'boost') { out.push({ rule: r.id, kind: e.kind, item: e.item, from: c.game, mark: c.mark }); continue }
      if (!boosts || file.single_player !== true) continue
      const amount = Math.min(e.cap, LIMITS.boost, e.per_mark * c.mark)
      if (amount > (best.get(e.item)?.amount ?? 0)) best.set(e.item, { rule: r.id, kind: 'boost', item: e.item, amount, from: c.game, mark: c.mark })
    }
  }
  return [...out, ...best.values()]
}
