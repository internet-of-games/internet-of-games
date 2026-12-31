// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Lets the tests in v0/js/test run against the real app: CARRYFILE_APP=…/as-dev-app.mjs node --test v0/js/test/*.test.mjs
import { newState } from '../core/player.mjs'
import { all, headless } from './helpers.mjs'

export async function startApp({ port, decide = async () => true } = {}) {
  const state = newState()
  state.me.name = 'Practice Player'
  const h = await headless({ port, state, reply: (q) => {
    const text = q.kind === 'link' ? `Link "${q.game.name}"? It should show the code ${q.code}.` : q.kind
    Promise.resolve(decide(text)).then((yes) => h.player.acts.answer({ id: q.id, reply: yes ? all(q) : null }))
  } })
  return { base: h.base, port: h.server.port, state, stop: h.stop }
}
export function wholeYou(state) {
  const claims = state.claims.map((c) => `${c.name} (${c.from}, mark ${c.mark})`)
  const shown = state.shown.map((s) => `${s.game}: ${[...s.what, s.claims.length && 'claims'].filter(Boolean).join(', ')}`)
  return [...claims, ...shown].join('\n')
}
