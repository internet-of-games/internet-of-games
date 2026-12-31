// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { checkRules } from '../../v0/js/carryfile.mjs'
import { RULES, createPractice } from '../core/practice.mjs'
import { all, caretaker, headless, madeUpGame } from './helpers.mjs'

const settled = async (p, which) => { for (let i = 0; i < 100 && ['code', 'linked', 'offered', 'asked'].includes(p.view()[which].step); i++) await sleep(50); return p.view()[which] }

test('the pretend games tell the whole story, and clearing them leaves everything else alone', async (t) => {
  assert.deepEqual(checkRules(RULES), [])
  const h = await headless({ reply: all })
  t.after(() => h.stop())
  await h.player.acts.setMe({ name: 'Robin', look: { colors: ['#dc2626', '#ffffff'] } })
  const mine = await madeUpGame('My own test game', h.base)
  await mine.pair(); await mine.give([caretaker(2)])
  const p = createPractice({ base: () => h.base, changed: () => {} })

  h.reply = () => ({ yes: false })
  await p.run('reef')
  assert.equal((await settled(p, 'reef')).step, 'no')
  h.reply = all
  await p.run('park')
  assert.equal((await settled(p, 'park')).step, 'kept')
  await p.run('reef')
  const { got } = await settled(p, 'reef')
  assert.deepEqual([got.name, got.look.colors, got.claims.map((c) => [c.name, c.mark])], ['Robin', ['#dc2626', '#ffffff'], [['Head groundskeeper', 3]]], 'only the game it trusts counts')
  assert.deepEqual(got.effects.map((e) => [e.kind, e.item, e.amount]), [['title', 'Keeper of the reef', undefined], ['narrative', 'octopus-greets', undefined], ['boost', 'tidying speed', 0.03]])
  assert.ok(!JSON.stringify(p.view()).includes('token'))

  p.reset()
  await h.player.acts.clearPractice()
  assert.deepEqual([Object.values(h.state.games).map((g) => g.name), h.state.claims.map((c) => c.from), h.state.shown, Object.keys(h.state.nos)], [['My own test game'], ['My own test game'], [], []])
})
