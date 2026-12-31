// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Small pieces both windows use. Text always goes in as text, never as HTML.

export const INK = '#1e1b4b'

/** h('button.big', { onclick }, 'Yes', otherNode). Attributes starting with "on" are listeners. */
export function h(tag, attrs, ...kids) {
  if (attrs === null || attrs === undefined || typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs)) { kids.unshift(attrs); attrs = {} }
  const [name, ...classes] = tag.split('.')
  const node = document.createElement(name)
  if (classes.length) node.className = classes.join(' ')
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v)
    else if (k === 'value' || k === 'checked' || k === 'disabled') node[k] = v
    else node.setAttribute(k, v === true ? '' : v)
  }
  node.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false))
  return node
}
/** Our own drawings only. Never pass text from a game or a file. */
export function svg(viewBox, inner, cls = '') {
  const node = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${inner}</svg>`, 'image/svg+xml').documentElement
  if (cls) node.setAttribute('class', cls)
  node.setAttribute('aria-hidden', 'true')
  return node
}
export const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
export const list = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)
const date = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })
export const dayName = (t) => {
  const d = new Date(t)
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 86_400_000)
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : date.format(d)
}
export const timeOf = (t) => clock.format(new Date(t))
/** A day like 2026-12-31, without letting time zones move it. */
export const signedDay = (day) => date.format(new Date(`${day}T12:00:00`))

// ---------------------------------------------------------------- icons

const s = (d, w = 3.4) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const ICONS = {
  you: s('M24 24a8 8 0 1 0 0-16a8 8 0 0 0 0 16ZM9 41c1-9 7-13 15-13s14 4 15 13'),
  done: s('M24 6l5 5 7-1 1 7 5 5-4 6 1 7-7 2-5 6-6-4-6 3-5-6-7-2 1-7-4-6 5-5 1-7 7 1Z') + s('M17 24l5 5 9-10'),
  games: s('M14 15h20c7 0 10 6 10 14 0 6-6 8-9 3l-3-4H16l-3 4c-3 5-9 3-9-3 0-8 3-14 10-14Z') + s('M15 19v7M11.5 22.5h7M32 20v.1M36 25v.1', 4),
  seen: s('M4 24c5-9 12-13 20-13s15 4 20 13c-5 9-12 13-20 13S9 33 4 24Z') + s('M24 30a6 6 0 1 0 0-12a6 6 0 0 0 0 12Z'),
  settings: s('M24 31a7 7 0 1 0 0-14a7 7 0 0 0 0 14Z') + s('M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2'),
  yes: s('M9 25l10 10 20-22', 5),
  dice: s('M10 10h28v28H10Z') + s('M18 18v.1M30 18v.1M24 24v.1M18 30v.1M30 30v.1', 5),
}
export const icon = (name) => svg('0 0 48 48', ICONS[name], 'icon')

// ---------------------------------------------------------------- achievements

/** What each shared word means to a player, with a color and a picture. */
export const CATEGORIES = {
  'finished-the-story': ['Finished the story', '#a78bfa', 'M12 13c5-3 9-3 12 0 3-3 7-3 12 0v22c-5-3-9-3-12 0-3-3-7-3-12 0ZM24 13v22'],
  'won-a-season': ['Won a season', '#fbbf24', 'M15 11h18v9c0 7-4 11-9 11s-9-4-9-11ZM15 14H9c0 7 3 10 7 10M33 14h6c0 7-3 10-7 10M24 31v5M17 38h14'],
  'won-a-contest': ['Won a contest', '#f472b6', 'M17 9l7 11 7-11M24 38a9 9 0 1 0 0-18a9 9 0 0 0 0 18ZM24 25v8'],
  'mastered-a-role': ['Mastered a role', '#34d399', 'M24 9l4.6 9.7 10.4 1.4-7.6 7.4 1.9 10.5L24 33l-9.3 5 1.9-10.5L9 20.1l10.4-1.4Z'],
  'built-something-great': ['Built something great', '#fb923c', 'M10 38V22l9-6 9 6v16ZM28 38V12h10v26M16 27h.1M22 27h.1M33 18h.1M33 25h.1M33 32h.1M8 38h32'],
  'set-a-record': ['Set a record', '#22d3ee', 'M24 40a13 13 0 1 0 0-26a13 13 0 0 0 0 26ZM20 8h8M24 8v6M24 27l5-6'],
  'long-service': ['Long service', '#60a5fa', 'M14 9h20M14 39h20M16 9c0 9 8 10 8 15s-8 6-8 15M32 9c0 9-8 10-8 15s8 6 8 15'],
  'helped-others': ['Helped others', '#f87171', 'M24 38C13 30 9 24 11 18c2-6 10-6 13 1 3-7 11-7 13-1 2 6-2 12-13 20Z'],
}
const words = (id) => { const t = id.replaceAll('-', ' '); return t[0].toUpperCase() + t.slice(1) }
export const categoryName = (id) => CATEGORIES[id]?.[0] ?? words(id)
export const tagName = words

/** A patch that grows a ring with every mark, like a tree. It never fills up. */
export function badge(claim) {
  const [, color, d] = CATEGORIES[claim.category] ?? ['', '#94a3b8', 'M24 12v16M24 35v.1']
  const rings = Math.min(claim.mark - 1, 7)
  let out = ''
  for (let i = rings; i >= 1; i--) out += `<circle cx="60" cy="60" r="${38 + i * 2.8}" fill="${i % 2 ? '#ffffff' : color}" stroke="${INK}" stroke-width="1.6"/>`
  const wave = Array.from({ length: 73 }, (_, i) => { const a = i * 5 * Math.PI / 180; const r = 38 + Math.cos(a * 12) * 2; return `${i ? 'L' : 'M'}${(60 + Math.cos(a) * r).toFixed(1)} ${(60 + Math.sin(a) * r).toFixed(1)}` }).join('')
  out += `<path d="${wave}Z" fill="${color}" stroke="${INK}" stroke-width="3.5"/><circle cx="60" cy="60" r="30" fill="#ffffff" fill-opacity=".28"/>`
  out += `<g transform="translate(60 60) scale(1.2) translate(-24 -24)"><path d="${d}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>`
  return svg('0 0 120 120', out, 'badge')
}

/** A colored tile with a game's initials: games send a name and no picture. */
export function gameTile(game) {
  let n = 7
  for (const ch of game.id) n = (n * 31 + ch.codePointAt(0)) >>> 0
  const t = h('span.tile', { 'aria-hidden': 'true' }, game.name.split(' ').slice(0, 2).map((w) => [...w][0] ?? '').join('').toUpperCase())
  t.style.background = ['#a78bfa', '#22d3ee', '#fbbf24', '#f472b6', '#34d399', '#fb923c', '#60a5fa'][n % 7]
  return t
}
export const practiceMark = (on) => (on ? h('span.pill.dim', 'Practice') : null)
export const stars = (w, hgt, n) => { let x = 9; const r = () => { x = (x * 16807) % 2147483647; return x / 2147483647 } ; r(); return Array.from({ length: n }, () => `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * hgt).toFixed(0)}" r="${(0.8 + r() * 1.6).toFixed(1)}" fill="#ffffff" opacity="${(0.25 + r() * 0.65).toFixed(2)}"/>`).join('') }
