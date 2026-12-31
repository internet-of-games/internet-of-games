// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Carryfile Link v0 (EXPERIMENTAL): how an installed game talks to the player's Carryfile app.
// Everything stays on this computer (127.0.0.1). Run it outside the page: in Electron, the main process.
// null means there is no app, or the player said no: neither is an error. A call throws only when the app goes
// away halfway, or with status 401 when the player unlinked your game in the app: delete your token then.

export const PORTS = [47391, 47392, 47393, 47394]
const HEADERS = { 'carryfile-link': '0', 'content-type': 'application/json' }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

async function call(base, method, path, { body, token, ms = 2000 } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { ...HEADERS, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(ms),
  })
  if (!res.ok) {
    const why = await res.json().then((r) => `: ${r.error}`, () => '')
    throw Object.assign(new Error(`Carryfile app answered ${res.status}${why}`), { status: res.status })
  }
  return res.json()
}

/** Look for the app. Returns its address, or null. Takes a moment at most, so it's safe at startup. */
export async function findApp(ports = PORTS) {
  const tries = await Promise.all(ports.map(async (port) => {
    const base = `http://127.0.0.1:${port}`
    try { return (await call(base, 'GET', '/carryfile', { ms: 400 })).carryfile_link === 0 ? base : null } catch { return null }
  }))
  return tries.find(Boolean) ?? null
}

/** Ask, then wait for the player to decide in the app. `signal` lets your Cancel button stop the wait. */
async function decided(base, path, token, signal) {
  while (!signal?.aborted) {
    const r = await call(base, 'GET', path, { token })
    if (r.state === 'yes') return r
    if (r.state === 'no') return null
    await wait(500)
  }
  return null
}

/** A code to show in the game. The app shows it too, so the player knows which game is asking. */
export function pairingCode() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000
  return String(n).padStart(6, '0').replace(/(...)(...)/, '$1-$2')
}

/** Link this game. Keep the returned token on this computer only: never in cloud saves. */
export async function pair(base, manifest, code, signal) {
  const { pair: id } = await call(base, 'POST', '/pair', { body: { game: manifest, code } })
  const r = await decided(base, `/pair/${id}`, undefined, signal)
  return r && { token: r.token, player: r.player }
}

/** Ask to see something. `want`: name, look, portrait, claims. Check what comes back with checkCard. */
export async function ask(base, token, { nonce, want, why }, signal) {
  const { ask: id } = await call(base, 'POST', '/ask', { token, body: { nonce, want, why } })
  return (await decided(base, `/ask/${id}`, token, signal))?.card ?? null
}

/**
 * Offer the player new achievements. `make(claim, holderKey)` must return a signed copy (makeClaim).
 * Returns how many claims the player's app kept, or null.
 */
export async function give(base, token, claims, make, signal) {
  const { give: id } = await call(base, 'POST', '/give', { token, body: { claims } })
  const r = await decided(base, `/give/${id}`, token, signal)
  if (!r) return null
  const copies = await Promise.all(claims.map((c, i) => Promise.all((r.keys[i] ?? []).map((k) => make(c, k)))))
  return (await call(base, 'PUT', `/give/${id}`, { token, body: { claims: copies }, ms: 10_000 })).kept
}

/** Unlink. The app forgets the token; the player keeps every claim. Delete your own copy too. */
export const unlink = (base, token) => call(base, 'DELETE', '/pair', { token })
