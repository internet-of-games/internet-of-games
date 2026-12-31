// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Two pretend games in one window. Each one draws only what the app chose to tell it.

import { h, svg } from './parts.js'
import { drawFigure, mix } from './figure.js'

const root = document.getElementById('app')
const INK = '#1e1b4b'
const run = (game) => window.carryfile.do('practice', { game })
const answerThere = 'Answer in your Carryfile window.'

const PARK = `<rect width="900" height="300" fill="#7dd3fc"/><circle cx="780" cy="62" r="34" fill="#fde047"/>
<path d="M0 150 L900 150 L900 118 L820 96 L640 112 L450 92 L260 112 L80 96 L0 118 Z" fill="#334155"/>${Array.from({ length: 220 }, (_, i) => `<circle cx="${(i * 127) % 900 + (i % 4) * 2}" cy="${113 + (i % 5) * 7}" r="4.5" fill="${['#f472b6', '#fbbf24', '#e2e8f0', '#22d3ee', '#fb923c'][i % 5]}"/>`).join('')}
<rect y="148" width="900" height="152" fill="#22c55e"/>${[0, 2, 4, 6, 8].map((i) => `<path d="M${450 + (i - 4.5) * 60} 148 L${450 + (i - 3.5) * 60} 148 L${450 + (i - 3.5) * 230} 300 L${450 + (i - 4.5) * 230} 300 Z" fill="#16a34a"/>`).join('')}
<path d="M450 176 L640 232 L450 300 L260 232 Z" fill="#d6a068" stroke="#b27d45" stroke-width="3"/><path d="M450 194 L584 232 L450 280 L316 232 Z" fill="#22c55e"/>
<g fill="#fff" stroke="${INK}" stroke-width="2.5"><path d="M443 178h14v9h-14Z"/><path d="M618 227h14v9h-14Z"/><path d="M268 227h14v9h-14Z"/></g>`
const fish = (a, b) => `<g class="swim"><g transform="translate(300 178)"><path d="M58 0 C74 -22 92 -28 100 -26 C92 -8 92 8 100 26 C92 28 74 22 58 0 Z" fill="${b}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-66 0 C-46 -44 30 -50 64 0 C30 50 -46 44 -66 0 Z" fill="${a}" stroke="${INK}" stroke-width="5"/><path d="M-6 -36 C6 -14 6 14 -6 36 M22 -30 C34 -10 34 10 22 30" fill="none" stroke="${b}" stroke-width="11"/><path d="M-10 -38 C-4 -58 20 -58 30 -34 Z" fill="${b}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="-38" cy="-8" r="10" fill="#fff" stroke="${INK}" stroke-width="3.5"/><circle cx="-40" cy="-7" r="4.5" fill="${INK}"/><path d="M-60 12 C-54 18 -48 18 -44 14" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g></g>`
const reef = (colors) => `<rect width="900" height="300" fill="#0e7490"/><rect width="900" height="130" fill="#0891b2"/><path d="M120 0 L200 0 L90 300 L-60 300 Z M420 0 L470 0 L430 300 L320 300 Z" fill="#67e8f9" opacity=".14"/>
<path d="M0 262 C150 236 260 280 430 258 C600 238 720 282 900 252 L900 300 L0 300 Z" fill="#eab676"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M80 268 V206 M80 236 L56 212 M80 228 L106 200" stroke="${INK}" stroke-width="23"/><path d="M80 268 V206 M80 236 L56 212 M80 228 L106 200" stroke="#f472b6" stroke-width="14"/><path d="M500 268 V226 M500 250 L482 232 M500 246 L520 224" stroke="${INK}" stroke-width="20"/><path d="M500 268 V226 M500 250 L482 232 M500 246 L520 224" stroke="#fbbf24" stroke-width="12"/></g>
${[[150, 70, 7], [168, 44, 5], [540, 90, 6], [556, 58, 9], [430, 40, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#cffafe" stroke-width="3" opacity=".8"/>`).join('')}
${fish(...colors)}
<g transform="translate(700 150)">${[[-62, 104], [-40, 118], [-14, 122], [14, 122], [40, 118], [62, 104]].map(([x, y], i) => `<path d="M${x * 0.55} 40 C${x * 1.1} 60 ${x * 0.8} 90 ${x + (i % 2 ? 12 : -12)} ${y}" fill="none" stroke="${INK}" stroke-width="27" stroke-linecap="round"/><path d="M${x * 0.55} 40 C${x * 1.1} 60 ${x * 0.8} 90 ${x + (i % 2 ? 12 : -12)} ${y}" fill="none" stroke="#a78bfa" stroke-width="18" stroke-linecap="round"/>`).join('')}
<path d="M-58 20 C-74 -80 74 -80 58 20 C52 62 -52 62 -58 20 Z" fill="#a78bfa" stroke="${INK}" stroke-width="5"/><circle cx="-22" cy="-4" r="13" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="22" cy="-4" r="13" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="-26" cy="-2" r="6" fill="${INK}"/><circle cx="18" cy="-2" r="6" fill="${INK}"/><path d="M-16 24 C-8 34 8 34 16 24" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M-36 -24 C-30 -31 -20 -32 -12 -27 M36 -24 C30 -31 20 -32 12 -27" fill="none" stroke="#ede9fe" stroke-width="6" stroke-linecap="round"/></g>`

const waiting = (code) => [code && h('div.code', h('p', 'Your Carryfile window should show this code:'), h('strong', code)), h('p', h('strong', answerThere))]

function parkText({ step, code }) {
  const go = (text) => h('button.main', { onclick: () => run('park') }, text)
  switch (step) {
    case 'code': return waiting(code)
    case 'offered': return [h('p', 'The ballpark offers you what you earned.'), ...waiting()]
    case 'kept': return [h('p', h('strong', 'It’s yours now. '), 'You’re still head groundskeeper here, and it’s in your Carryfile too. Try the reef next.')]
    case 'no': return [h('p', 'You said no, and nothing changed here. You’re still head groundskeeper.'), go('Link my Carryfile')]
    case 'not-kept': return [h('p', 'You didn’t keep it, and that’s fine. The ballpark can offer it again.'), go('Offer it again')]
    case 'gone': return [h('p', 'The Carryfile app isn’t answering. The game carries on without it.'), go('Try again')]
    default: return [h('p', 'You’ve looked after the grass for six seasons, and worked your way up to head groundskeeper.'), go('Link my Carryfile')]
  }
}

function reefText({ step, code, got }) {
  const go = (text) => h('button.main', { onclick: () => run('reef') }, text)
  switch (step) {
    case 'code': return waiting(code)
    case 'asked': return [h('p', 'The reef asks to see your name, look and achievements.'), ...waiting()]
    case 'no': case 'not-shown': return [h('p.say', '“Welcome! Swim wherever you like,” says the octopus.'), h('p', 'You showed nothing, so the reef treats you like any new player. Nothing is missing.'), go(step === 'no' ? 'Link my Carryfile' : 'Ask me again')]
    case 'gone': return [h('p', 'The Carryfile app isn’t answering. The reef is open all the same.'), go('Try again')]
    case 'met': return met(got, go)
    default: return [h('p', 'You’re new here: a small gray fish nobody knows.'), go('Link my Carryfile')]
  }
}
function met({ name, look, claims, effects }, go) {
  const effect = (k) => effects.find((e) => e.kind === k)
  const hello = effect('narrative') ? `“You’ve looked after a place before${name ? `, ${name}` : ''}. I can always tell.”` : `“Welcome${name ? `, ${name}` : ''}! Swim wherever you like.”`
  const told = [name && `Your name: ${name}`, Object.keys(look).length > 0 && 'Your look', ...claims.map((c) => `${c.name}, mark ${c.mark}, from ${c.game}`)].filter(Boolean)
  const boost = effect('boost')
  const did = [look.colors && 'Painted your fish in your colors', effect('title') && `Gave you a title: ${effect('title').item}`, boost && `Made your ${boost.item} ${Math.round(boost.amount * 100)}% faster. New players earn the same by tidying 20 tide pools.`].filter(Boolean)
  return [h('p.say', hello, h('span.soft', ' says the octopus.')),
    h('div.told', h('div', h('h3', 'What the reef was told'), h('ul', (told.length ? told : ['Nothing']).map((t) => h('li', t)))), h('div', h('h3', 'What it did with that'), h('ul', (did.length ? did : ['Nothing. You play like any new player.']).map((t) => h('li', t)))), Object.keys(look).length > 0 && h('div', h('h3', 'How it could draw you in a game with people'), drawFigure(look, { crop: 'head', label: 'Your drawn figure' }))),
    go('Ask me again')]
}

function draw({ practice, reachable }) {
  if (!practice) return
  const colors = practice.reef.step === 'met' && practice.reef.got.look.colors
  const [a, b] = colors ? [colors[0], colors[1] ?? mix(colors[0], '#ffffff', 0.6)] : ['#94a3b8', '#cbd5e1']
  const top = root.scrollTop
  root.replaceChildren(h('main.pretend',
    !reachable && h('p.warn', 'Your Carryfile app can’t be reached right now.'),
    h('section.scene', svg('0 0 900 300', PARK), h('div.under', h('h2', '1. Pretend Ballpark'), parkText(practice.park))),
    h('section.scene', svg('0 0 900 300', reef([a, b])), h('div.under', h('h2', '2. Pretend Reef'), reefText(practice.reef))),
    h('div.row', h('p.soft', 'These games are made up, but the questions are real: they use the same link and the same checks as any other game.'), h('button', { onclick: () => window.carryfile.do('endPractice') }, 'Clear the pretend games'))))
  root.scrollTop = top
}
let last = ''
const hear = (v) => { const t = JSON.stringify([v.practice, v.reachable]); if (t !== last) { last = t; draw(v) } }
window.carryfile.onChange(hear)
hear((await window.carryfile.do('view')).ok)
