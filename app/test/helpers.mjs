// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
import * as c from '../../v0/js/carryfile.mjs'
import * as link from '../../v0/js/link.mjs'
import { serveLink } from '../../v0/js/link-server.mjs'
import { createPlayer, newState } from '../core/player.mjs'

/** The real app without its window. `reply(question)` answers for the player; return nothing to leave a question open. */
export async function headless({ state = newState(), reply = () => ({ yes: true }), now, patience, port = 0, save } = {}) {
  const asked = []
  const h = { asked, reply }
  h.player = createPlayer({ state, now, save, changed: () => queueMicrotask(() => {
    for (const q of h.player.view().questions) {
      if (asked.some((x) => x.id === q.id)) continue
      asked.push(q)
      const r = h.reply(q)
      if (r) h.player.acts.answer({ id: q.id, reply: r })
    }
  }) })
  h.server = await serveLink({ ports: [port], app: { name: 'Carryfile', version: 'test' }, player: h.player.link, patience })
  h.stop = () => { h.player.stop(); return h.server.stop() }
  h.base = h.server.base
  h.state = state
  return h
}

/** A made-up game that can sign, link, give and ask. */
export async function madeUpGame(name, base, { kid = 'k1', manifestKeys } = {}) {
  const key = await c.newKey()
  const manifest = { carryfile_game: 0, id: `https://${name.toLowerCase().replaceAll(' ', '-')}.example/game`, name, maker: 'Example Studio', keys: manifestKeys ?? [{ kid, jwk: c.publicOf(key), trust: 'device-signed', from: '2026-01-01' }] }
  const g = { key, manifest }
  g.pair = async () => { g.linked = await link.pair(base, manifest, link.pairingCode()); return g.linked }
  g.give = (claims, make = (claim, holder) => c.makeClaim({ game: manifest.id, kid, key, holder, claim })) => link.give(base, g.linked.token, claims, make)
  g.ask = async (want, trusted = []) => {
    const nonce = c.newNonce()
    g.card = await link.ask(base, g.linked.token, { nonce, want, why: 'To greet you' })
    return g.card && c.checkCard(g.card, { trusted, aud: manifest.id, nonce })
  }
  return g
}
export const caretaker = (mark = 1, over = {}) => ({ id: 'head-groundskeeper', category: 'mastered-a-role', tags: ['caretaker'], name: { en: 'Head groundskeeper' }, about: { en: 'Kept the grass green' }, mark, ...over })
export const all = (q) => (q.kind === 'show' ? { yes: true, parts: q.want, claims: 'all' } : { yes: true })
