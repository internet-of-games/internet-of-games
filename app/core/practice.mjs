// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Two pretend games, so a player can see how it all works before any real game does.
// They use the same link and the same checks as a real game: nothing here takes a shortcut into the player's file.

import { applyRules, checkCard, makeClaim, markFor, newKey, newNonce, publicOf } from '../../v0/js/carryfile.mjs'
import * as link from '../../v0/js/link.mjs'
import { PRETEND } from './player.mjs'

const SEASONS = 6
export const PARK = { id: PRETEND.park, name: 'Pretend Ballpark', maker: 'the Carryfile app' }
export const REEF = { id: PRETEND.reef, name: 'Pretend Reef', maker: 'the Carryfile app' }
export const CLAIM = { id: 'head-groundskeeper', category: 'mastered-a-role', tags: ['caretaker'], name: { en: 'Head groundskeeper' }, about: { en: `Looked after the grass for ${SEASONS} seasons` }, mark: markFor(SEASONS) }
/** What the reef does for people who come from other games. */
export const RULES = {
  version: 0, single_player: true,
  rules: [
    { id: 'caretaker-welcome', when: { tag: 'caretaker' }, then: [{ kind: 'title', item: 'Keeper of the reef' }, { kind: 'narrative', item: 'octopus-greets' }] },
    { id: 'caretaker-head-start', when: { category: 'mastered-a-role', tag: 'caretaker' }, then: [{ kind: 'boost', item: 'tidying speed', per_mark: 0.01, cap: 0.05, earn_here: 'Tidy 20 tide pools' }] },
  ],
}

export function createPractice({ base, changed }) {
  const fresh = () => ({ park: { step: 'new' }, reef: { step: 'new' } })
  let now = fresh()
  let key
  let stop = new AbortController()
  const set = (which, v) => { now = { ...now, [which]: { ...now[which], ...v } }; changed() }
  const manifest = async () => {
    key ??= await newKey()
    return { ...PARK, carryfile_game: 0, keys: [{ kid: 'practice', jwk: publicOf(key), trust: 'device-signed', from: '2026-01-01' }] }
  }
  async function pair(which, game) {
    const code = link.pairingCode()
    set(which, { step: 'code', code })
    const linked = await link.pair(base(), game, code, stop.signal)
    set(which, linked ? { step: 'linked', token: linked.token } : { step: 'no' })
    return linked
  }
  const steps = {
    async park() {
      const game = await manifest()
      if (!now.park.token && !await pair('park', game)) return
      set('park', { step: 'offered' })
      const kept = await link.give(base(), now.park.token, [CLAIM], (claim, holder) => makeClaim({ game: PARK.id, kid: 'practice', key, holder, claim }), stop.signal)
      set('park', { step: kept ? 'kept' : 'not-kept' })
    },
    async reef() {
      if (!now.reef.token && !await pair('reef', { ...REEF, carryfile_game: 0, keys: [] })) return
      set('reef', { step: 'asked', got: null })
      const nonce = newNonce()
      const card = await link.ask(base(), now.reef.token, { nonce, want: ['name', 'look', 'claims'], why: 'So the reef can greet you properly' }, stop.signal)
      if (!card) return set('reef', { step: 'not-shown' })
      const { name, look, claims } = await checkCard(card, { trusted: [await manifest()], aud: REEF.id, nonce })
      set('reef', { step: 'met', got: { name, look, claims: claims.map((c) => ({ name: c.name, game: c.game, mark: c.mark })), effects: applyRules(RULES, claims) } })
    },
  }
  return {
    view: () => ({ park: { step: now.park.step, code: now.park.code }, reef: { step: now.reef.step, code: now.reef.code, got: now.reef.got ?? null } }),
    async run(which) {
      if (['code', 'offered', 'asked'].includes(now[which]?.step)) return // already waiting for the player
      try { await steps[which]?.() } catch (e) { set(which, { step: e.status === 401 ? 'new' : 'gone', token: null }) }
    },
    reset() { stop.abort(); stop = new AbortController(); now = fresh(); changed() },
  }
}
