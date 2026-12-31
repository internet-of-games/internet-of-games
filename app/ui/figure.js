// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Draws a person from the look words in v0/formats.md. Original artwork, made of code.
// Every value is checked first, so nothing a game or a file says ends up in the drawing as text.

const INK = '#1e1b4b'
export const SKIN = ['#ffe4d6', '#fbd0b2', '#f0b98f', '#dfa074', '#c98658', '#ae6c43', '#8f5533', '#724126', '#56301d', '#3d2216']
export const DEFAULTS = { figure: 'neutral', height: 'average', build: 'athletic', skin: 4, hair: 'short', facialHair: 'none', hairColor: '#3b2a20', eyeColor: '#5b3a1e', colors: ['#22d3ee', '#fbbf24'], extras: [] }

const hex = (v, or) => (/^#[0-9a-f]{6}$/.test(v) ? v : or)
/** Mix a color toward another: 0 keeps it, 1 replaces it. */
export function mix(a, b, t) {
  const n = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  const [x, y] = [n(a), n(b)]
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}
const el = (tag, a, inner = '') => `<${tag} ${Object.entries(a).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}="${v}"`).join(' ')}>${inner}</${tag}>`
const shape = (d, fill, o = {}) => el('path', { d, fill, stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...o })
const line = (d, stroke = INK, w = 3, o = {}) => el('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o })
const dot = (cx, cy, r, fill, o = {}) => el('circle', { cx, cy, r, fill, ...o })
/** A thick rounded line with an ink edge: arms, legs, locs. */
const tube = (d, color, w) => line(d, INK, w + 8) + line(d, color, w)
/** Many circles that share one ink edge: curls. */
const puffs = (list, color) => list.map(([x, y, r]) => dot(x, y, r + 4, INK)).join('') + list.map(([x, y, r]) => dot(x, y, r, color)).join('')
const ring = (n, from, to, rx, ry, r) => Array.from({ length: n }, (_, i) => { const a = (from + (to - from) * i / (n - 1)) * Math.PI / 180; return [Math.cos(a) * rx, Math.sin(a) * ry, r] })

// ---------------------------------------------------------------- head: drawn around 0,0

/** Hair in two layers: behind the head and in front of it. */
function hair(kind, color, scarf) {
  const dark = mix(color, '#000000', 0.28)
  const light = mix(color, '#ffffff', 0.2)
  const cap = (d) => shape(d, color)
  const tight = 'M-42,2 C-47,-34 -28,-51 0,-51 C28,-51 47,-34 42,2 C40,-10 37,-17 32,-23 C18,-30 -18,-30 -32,-23 C-37,-17 -40,-10 -42,2 Z'
  switch (kind) {
    case 'bald': return ['', line('M-20,-35 C-12,-41 -4,-43 3,-43', '#ffffff', 4, { opacity: 0.55 })]
    case 'buzz': return ['', shape(tight, color, { 'fill-opacity': 0.82 })]
    case 'medium': return [
      shape('M-46,-8 C-52,-50 -26,-62 0,-62 C26,-62 52,-50 46,-8 C50,14 50,30 44,42 C34,48 24,44 20,38 L-20,38 C-24,44 -34,48 -44,42 C-50,30 -50,14 -46,-8 Z', color),
      cap('M-44,6 C-50,-40 -28,-60 2,-60 C32,-60 50,-40 44,6 C42,-10 38,-20 30,-27 C14,-20 -6,-20 -20,-30 C-30,-22 -40,-12 -44,6 Z') + line('M-20,-30 C-14,-42 -6,-50 6,-54', dark)]
    case 'long': return [
      shape('M-46,-8 C-52,-52 -26,-62 0,-62 C26,-62 52,-52 46,-8 C52,24 58,60 52,92 C40,100 24,98 16,90 L-16,90 C-24,98 -40,100 -52,92 C-58,60 -52,24 -46,-8 Z', color) + line('M-44,30 C-46,54 -46,70 -42,84 M44,30 C46,54 46,70 42,84', dark),
      cap('M-44,10 C-51,-40 -28,-60 0,-60 C28,-60 51,-40 44,10 C41,-8 34,-24 0,-40 C-34,-24 -41,-8 -44,10 Z') + line('M0,-40 L0,-57', dark)]
    case 'curly': return [
      puffs([...ring(10, 150, 390, 45, 44, 15), [-46, 26, 13], [46, 26, 13]], color),
      puffs(ring(6, 200, 340, 35, 38, 13), color) + [[-24, -40], [2, -48], [27, -38], [-44, -12], [44, -12]].map(([x, y]) => line(`M${x - 5},${y + 2} a6,6 0 1 1 8,4`, light, 2.5)).join('')]
    case 'afro': return [
      puffs([[0, -22, 56], ...ring(15, 138, 402, 56, 52, 14).map(([x, y, r]) => [x, y - 22, r])], color),
      shape('M-41,-2 C-44,-30 -26,-42 0,-42 C26,-42 44,-30 41,-2 C38,-14 34,-20 28,-25 C14,-30 -14,-30 -28,-25 C-34,-20 -38,-14 -41,-2 Z', color, { stroke: 'none' }) + line('M-40,-6 C-37,-15 -33,-21 -28,-25 C-14,-30 14,-30 28,-25 C33,-21 37,-15 40,-6', dark) + [[-30, -58], [6, -68], [36, -52], [-52, -30], [54, -22]].map(([x, y]) => line(`M${x - 4},${y} a5,5 0 1 1 7,3`, light, 2.5)).join('')]
    case 'locs': return [
      [-48, -37, -26, 26, 37, 48].map((x, i) => tube(`M${x * 0.72},-34 C${x * 1.12},-10 ${x * 1.08},24 ${x * 1.02},${i % 2 ? 58 : 48}`, i % 2 ? dark : color, 10)).join(''),
      cap('M-44,2 C-50,-40 -28,-59 0,-59 C28,-59 50,-40 44,2 C42,-12 36,-22 28,-28 C12,-34 -12,-34 -28,-28 C-36,-22 -42,-12 -44,2 Z') + line('M-30,-28 C-27,-42 -20,-50 -12,-55 M-10,-32 C-9,-44 -5,-52 0,-57 M12,-32 C12,-44 13,-50 15,-55 M31,-27 C32,-38 31,-44 28,-49', dark)
        + tube('M-38,-20 C-47,-6 -47,14 -45,32', color, 8) + tube('M38,-20 C47,-6 47,14 45,32', color, 8)]
    case 'braids': {
      const braid = (s) => { const b = [[42, 14], [45, 28], [47, 42], [47, 56], [46, 69], [44, 81]]; return b.map(([x, y], i) => el('ellipse', { cx: s * x, cy: y, rx: 9.5 - i * 0.6, ry: 9, fill: i % 2 ? dark : color, stroke: INK, 'stroke-width': 3.5 })).join('') + shape(`M${s * 44 - 5},88 L${s * 44 + 5},88 L${s * 44 + 6},100 L${s * 44 - 6},100 Z`, color, { 'stroke-width': 3.5 }) + el('rect', { x: s * 44 - 7, y: 86, width: 14, height: 6, rx: 3, fill: scarf, stroke: INK, 'stroke-width': 3 }) }
      return ['', braid(-1) + braid(1) + cap('M-44,12 C-51,-40 -28,-59 0,-59 C28,-59 51,-40 44,12 C40,-8 32,-26 0,-38 C-32,-26 -40,-8 -44,12 Z') + line('M0,-38 L0,-56 M-20,-31 C-20,-42 -16,-50 -10,-55 M20,-31 C20,-42 16,-50 10,-55 M-35,-16 C-38,-30 -34,-40 -28,-46 M35,-16 C38,-30 34,-40 28,-46', dark)]
    }
    case 'mohawk': return ['', shape(tight, color, { 'fill-opacity': 0.28, stroke: 'none' })
      + shape('M-15,-34 C-20,-52 -24,-64 -20,-80 C-14,-76 -12,-74 -10,-70 C-8,-82 -4,-88 1,-94 C4,-86 6,-82 8,-74 C12,-80 15,-82 21,-84 C24,-66 20,-52 15,-34 C6,-40 -6,-40 -15,-34 Z', color) + line('M-7,-42 C-9,-54 -9,-60 -8,-66 M4,-44 C5,-58 4,-66 3,-78', dark)]
    case 'covered': return ['', el('path', { d: 'M0,-58 C36,-58 52,-32 50,4 C49,26 56,42 66,56 C44,74 -44,74 -66,56 C-56,42 -49,26 -50,4 C-52,-32 -36,-58 0,-58 Z M0,-34 C-22,-34 -34,-20 -34,4 C-34,28 -18,43 0,43 C18,43 34,28 34,4 C34,-20 22,-34 0,-34 Z', 'fill-rule': 'evenodd', fill: scarf, stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round' })
      + line('M-40,-22 C-30,-44 -12,-48 4,-47 M42,14 C36,40 16,54 -14,58 M46,34 C40,50 28,60 10,66', mix(scarf, '#000000', 0.3))]
    default: return ['', cap('M-44,4 C-51,-40 -28,-62 4,-60 C34,-60 51,-40 44,4 C42,-10 38,-19 31,-26 C24,-28 18,-32 14,-38 C2,-24 -18,-20 -34,-22 C-40,-14 -42,-6 -44,4 Z') + line('M14,-38 C8,-30 -2,-26 -12,-24 M20,-54 C10,-56 0,-55 -8,-52', dark)]
  }
}

function face(L) {
  const skin = SKIN[L.skin]
  const shade = mix(skin, '#7a2e1d', 0.3)
  const jaw = { feminine: 25, neutral: 29, masculine: 33 }[L.figure]
  const brow = L.skin > 6 && L.hair === 'bald' ? INK : mix(L.hairColor, INK, 0.35)
  const head = `M-41,-6 C-41,-34 -24,-48 0,-48 C24,-48 41,-34 41,-6 C41,14 ${jaw + 6},30 ${jaw - 5},39 C${jaw - 16},47 ${16 - jaw},47 ${5 - jaw},39 C${-jaw - 6},30 -41,14 -41,-6 Z`
  const eye = (s) => el('ellipse', { cx: s * 16, cy: 2, rx: 8.5, ry: 9.5, fill: '#ffffff', stroke: INK, 'stroke-width': 2.5 }) + el('g', { class: 'look' }, dot(s * 16, 3, 6.2, L.eyeColor) + dot(s * 16, 3, 3.6, '#0b1026') + dot(s * 16 + 2.2, 0.4, 2, '#ffffff'))
    + (L.figure === 'feminine' ? line(`M${s * 23},-4 L${s * 29},-8 M${s * 21},-7 L${s * 25},-12`, INK, 2.6) : '')
  const bw = { feminine: 3, neutral: 3.6, masculine: 5 }[L.figure]
  const beard = mix(L.hairColor, '#000000', 0.08)
  const dark = mix(L.hairColor, '#000000', 0.35)
  const stache = shape('M0,17 C-6,13 -14,15 -18,23 C-12,24 -5,24 0,21 C5,24 12,24 18,23 C14,15 6,13 0,17 Z', beard, { 'stroke-width': 2.5, stroke: dark })
  const smile = (y = 24) => line(`M-10,${y} C-5,${y + 7} 5,${y + 7} 10,${y}`, INK, 3.2)
  const mouth = {
    none: smile(),
    stubble: el('path', { d: `M-39,4 C-36,22 ${-jaw - 2},32 ${5 - jaw},39 C${16 - jaw},47 ${jaw - 16},47 ${jaw - 5},39 C${jaw + 2},32 36,22 39,4 C32,16 22,14 12,14 C4,12 -4,12 -12,14 C-22,14 -32,16 -39,4 Z`, fill: L.hairColor, opacity: 0.3 }) + smile(),
    mustache: smile(27) + stache,
    goatee: smile(25) + shape('M-10,37 C-6,34.5 6,34.5 10,37 C11,46 6,52.5 0,52.5 C-6,52.5 -11,46 -10,37 Z', beard, { 'stroke-width': 2.5, stroke: dark }) + stache,
    beard: shape(`M-41,-2 C-44,24 -36,46 -16,56 C-6,60 6,60 16,56 C36,46 44,24 41,-2 C38,12 30,17 20,16 C12,13 6,14 0,17 C-6,14 -12,13 -20,16 C-30,17 -38,12 -41,-2 Z`, beard) + shape('M-11,25 C-5,22 5,22 11,25 C8,33 -8,33 -11,25 Z', '#8c2f39', { 'stroke-width': 2.5 }),
  }[L.facialHair]
  const has = (x) => L.extras.includes(x)
  const ears = L.hair === 'covered' ? '' : [-1, 1].map((s) => dot(s * 42, 4, 8.5, skin, { stroke: INK, 'stroke-width': 4 }) + line(`M${s * 43},1 C${s * 46},3 ${s * 45},7 ${s * 42},8`, shade, 2.4)).join('')
  const [back, front] = hair(L.hair, L.hairColor, L.colors[1])
  const glasses = has('sunglasses')
    ? shape('M-32,-6 L-4,-6 C-4,10 -10,14 -18,14 C-27,14 -31,8 -32,-6 Z M32,-6 L4,-6 C4,10 10,14 18,14 C27,14 31,8 32,-6 Z', '#111827') + line('M-6,-5 L6,-5 M-32,-4 L-41,-1 M32,-4 L41,-1', INK, 4) + line('M-26,0 L-20,7 M10,0 L16,7', '#67e8f9', 3)
    : has('glasses') ? el('g', { fill: '#ffffff', 'fill-opacity': 0.22, stroke: INK, 'stroke-width': 3.6 }, '<rect x="-31" y="-11" width="27" height="25" rx="10"/><rect x="4" y="-11" width="27" height="25" rx="10"/>') + line('M-4,-1 C-2,-4 2,-4 4,-1 M-31,-2 L-41,0 M31,-2 L41,0', INK, 3.6) : ''
  // Drawn on the player's left ear, over any hair, in their second color.
  const aid = has('hearing-aid') ? line('M40,-6 C50,-10 55,-2 52,8', INK, 9) + line('M40,-6 C50,-10 55,-2 52,8', L.colors[1], 4.5) + line('M41,-5 C38,-1 38,2 40,5', '#e2e8f0', 2.6) + dot(40, 6, 3, '#e2e8f0', { stroke: INK, 'stroke-width': 1.6 }) : ''
  return { back, front: ears + shape(head, skin)
    + el('g', { fill: '#ff5d73', opacity: L.skin > 6 ? 0.24 : 0.2 }, dot(-25, 16, 7, '#ff5d73') + dot(25, 16, 7, '#ff5d73'))
    + (has('freckles') ? [[-27, 12], [-21, 15], [-15, 12], [15, 12], [21, 15], [27, 12], [-24, 19], [24, 19]].map(([x, y]) => dot(x, y, 1.7, mix(skin, '#5b2413', 0.55))).join('') : '')
    + eye(-1) + eye(1)
    + line('M-25,-14 C-20,-18 -13,-18 -9,-15 M25,-14 C20,-18 13,-18 9,-15', brow, bw)
    + line('M-3,13 C-1,15.5 2,15.5 4,13', shade, 3)
    + mouth + front + glasses + aid }
}

// ---------------------------------------------------------------- the whole person: 240 wide, feet at y 330

function body(L) {
  const skin = SKIN[L.skin]
  const [main, trim] = L.colors
  const has = (x) => L.extras.includes(x)
  const seated = has('wheelchair')
  const b = { lean: [32, 24, 25, 15], athletic: [42, 28, 27, 18], stocky: [42, 39, 37, 21], big: [49, 53, 48, 23] }[L.build]
  const f = { feminine: [-5, -3, 4], neutral: [0, 0, 0], masculine: [4, 1, -1] }[L.figure]
  const [s, w, h, t] = [b[0] + f[0], b[1] + f[1], b[2] + f[2], b[3]]
  const leg = seated ? 58 : { short: 56, average: 74, tall: 92 }[L.height]
  const torso = { short: 70, average: 78, tall: 86 }[L.height]
  const ground = 330
  const hip = ground - 14 - leg
  const top = hip - torso
  const cx = 120
  const X = (v) => cx + v
  const pants = '#4338ca'
  const steel = '#cbd5e1'
  const mainDark = mix(main, '#0b1026', 0.28)
  const out = { back: '', body: '', front: '' }

  // Legs and shoes
  const shoe = (x, y, s2) => shape(`M${x - 11 - (s2 < 0 ? 7 : 0)},${y + 14} C${x - 13 - (s2 < 0 ? 7 : 0)},${y + 2} ${x - 8},${y - 5} ${x},${y - 5} C${x + 8},${y - 5} ${x + 13 + (s2 > 0 ? 7 : 0)},${y + 2} ${x + 11 + (s2 > 0 ? 7 : 0)},${y + 14} Z`, '#ffffff') + line(`M${x - 9},${y + 8} L${x + 9},${y + 8}`, trim, 4)
  const lw = t + 3
  const lx = Math.max(h * 0.52, lw / 2 + 5)
  const legAt = (s2, metal) => {
    const x0 = X(s2 * lx)
    const x1 = X(s2 * (lx + (seated ? 3 : 2)))
    const knee = hip + leg * 0.46
    const foot = ground - 14
    if (!metal) return tube(`M${x0},${hip} L${x1},${foot - 4}`, pants, lw) + shoe(x1, foot, s2)
    return tube(`M${x1},${knee + 4} L${x1},${foot - 6}`, steel, 7) + dot(x1, knee + 8, 7, trim, { stroke: INK, 'stroke-width': 3.5 }) + tube(`M${x0},${hip} L${x1},${knee - 6}`, pants, lw) + line(`M${x1 - lw / 2},${knee + 1} L${x1 + lw / 2},${knee + 1}`, mix(pants, '#ffffff', 0.35), 4) + shoe(x1, foot, s2)
  }
  const legs = legAt(-1, false) + legAt(1, has('prosthetic-leg'))

  // Jacket
  const hem = hip + 8
  const mid = top + torso * 0.62
  const jacket = `M${X(-s + 12)},${top} C${X(-s)},${top} ${X(-s - 2)},${top + 10} ${X(-s)},${top + 20} C${X(-s + 2)},${mid - 12} ${X(-w)},${mid - 8} ${X(-w)},${mid} C${X(-w)},${mid + 10} ${X(-h - 3)},${hem - 14} ${X(-h - 3)},${hem} L${X(h + 3)},${hem} C${X(h + 3)},${hem - 14} ${X(w)},${mid + 10} ${X(w)},${mid} C${X(w)},${mid - 8} ${X(s - 2)},${mid - 12} ${X(s)},${top + 20} C${X(s + 2)},${top + 10} ${X(s)},${top} ${X(s - 12)},${top} Z`
  const neck = tube(`M${cx},${top - 12} L${cx},${top + 6}`, mix(skin, '#7a2e1d', 0.16), 20)
  const coat = shape(jacket, main)
    + line(`M${cx},${top + 12} L${cx},${hem - 6}`, mainDark, 3)
    + line(`M${X(-h + 1)},${hem - 5} L${X(h - 1)},${hem - 5}`, trim, 6)
    + shape(`M${X(-17)},${top - 2} C${X(-10)},${top + 14} ${X(10)},${top + 14} ${X(17)},${top - 2} L${X(11)},${top - 7} C${X(7)},${top + 3} ${X(-7)},${top + 3} ${X(-11)},${top - 7} Z`, trim, { 'stroke-width': 3.5 })
    + dot(X(s * 0.52), top + 30, 7, trim, { stroke: INK, 'stroke-width': 3 }) + dot(X(s * 0.52), top + 30, 2.4, INK)

  // Arms: one waves, or holds the cane. The other hangs, or rests on the wheel.
  const sh = top + 17
  const ax = s - t / 2 + 3
  const hand = (x, y, metal) => dot(x, y, t / 2 + 2, metal ? steel : skin, { stroke: INK, 'stroke-width': 4 })
  const down = seated ? [X(-ax - 20), sh + 30, X(-ax - 22), hip + 4] : [X(-ax - 12), sh + 30, X(-ax - 12), hip + 6]
  const [ex, ey, hx, hy] = down
  const left = has('prosthetic-arm')
    ? hand(hx, hy + 4, true) + tube(`M${ex},${ey + 2} L${hx},${hy - 4}`, steel, 9) + dot(ex, ey + 4, 7, trim, { stroke: INK, 'stroke-width': 3.5 }) + tube(`M${X(-ax)},${sh} L${ex},${ey - 6}`, main, t)
    : hand(hx, hy + 5) + tube(`M${X(-ax)},${sh} Q${ex},${ey} ${hx},${hy - 4}`, main, t) + line(`M${hx - t / 2},${hy - 2} L${hx + t / 2},${hy - 2}`, trim, 5)
  let right
  if (has('cane')) {
    const cxp = X(ax + 18)
    right = tube(`M${cxp + 10},${hip - 8} C${cxp + 9},${hip - 22} ${cxp - 9},${hip - 22} ${cxp - 8},${hip - 6} L${cxp - 8},${ground - 4}`, '#b45309', 5) + tube(`M${X(ax)},${sh} Q${X(ax + 16)},${sh + 26} ${cxp - 1},${hip - 24}`, main, t) + hand(cxp, hip - 16)
  } else {
    const [wx, wy] = [X(ax + 32), top - 24]
    right = el('g', { class: 'wave' }, hand(wx, wy - 4) + line(`M${wx - 5},${wy - 13} L${wx - 7},${wy - 19} M${wx + 1},${wy - 14} L${wx + 1},${wy - 21} M${wx + 7},${wy - 12} L${wx + 9},${wy - 17}`, INK, 9) + line(`M${wx - 5},${wy - 11} L${wx - 7},${wy - 18} M${wx + 1},${wy - 12} L${wx + 1},${wy - 20} M${wx + 7},${wy - 10} L${wx + 9},${wy - 16}`, skin, 4.5)
      + tube(`M${X(ax)},${sh} Q${X(ax + 26)},${sh + 18} ${X(ax + 28)},${top + 4} L${wx},${wy + 9}`, main, t) + line(`M${wx - t / 2 + 1},${wy + 9} L${wx + t / 2 - 1},${wy + 10}`, trim, 5))
  }

  if (seated) {
    const wx = h + 27
    out.back += shape(`M${X(-h - 12)},${top + 26} C${X(-h - 12)},${top + 16} ${X(h + 12)},${top + 16} ${X(h + 12)},${top + 26} L${X(h + 12)},${hip + 18} L${X(-h - 12)},${hip + 18} Z`, '#334155')
    for (const s2 of [-1, 1]) out.back += el('ellipse', { cx: X(s2 * wx), cy: ground - 52, rx: 15, ry: 52, fill: 'none', stroke: INK, 'stroke-width': 13 }) + el('ellipse', { cx: X(s2 * wx), cy: ground - 52, rx: 15, ry: 52, fill: '#0f172a', 'fill-opacity': 0.25, stroke: '#64748b', 'stroke-width': 6 }) + el('ellipse', { cx: X(s2 * wx), cy: ground - 52, rx: 4.5, ry: 13, fill: trim, stroke: INK, 'stroke-width': 3 })
    out.front += shape(`M${X(-h - 8)},${hip + 6} C${X(-h - 8)},${hip - 6} ${X(h + 8)},${hip - 6} ${X(h + 8)},${hip + 6} L${X(h + 6)},${hip + 24} C${X(h * 0.3)},${hip + 30} ${X(-h * 0.3)},${hip + 30} ${X(-h - 6)},${hip + 24} Z`, pants) + line(`M${cx},${hip + 6} L${cx},${hip + 26}`, mix(pants, '#0b1026', 0.35), 3)
      + tube(`M${X(-h + 2)},${ground - 1} L${X(h - 2)},${ground - 1}`, '#64748b', 5)
  }
  out.body = neck + (seated ? legs : '') + (seated ? '' : legs) + left + coat + out.front
  return { svg: out.back + out.body, right, headY: top - 48, ground }
}

/** Fill in what the player hasn't chosen, so there's always someone to draw. */
export function whole(look = {}) {
  const L = { ...DEFAULTS, ...look }
  L.hairColor = hex(L.hairColor, DEFAULTS.hairColor)
  L.eyeColor = hex(L.eyeColor, DEFAULTS.eyeColor)
  const c = Array.isArray(L.colors) ? L.colors : []
  L.colors = [hex(c[0], DEFAULTS.colors[0]), hex(c[1], c[0] ? mix(hex(c[0], '#ffffff'), '#ffffff', 0.62) : DEFAULTS.colors[1])]
  for (const k of ['figure', 'height', 'build', 'hair', 'facialHair']) if (typeof L[k] !== 'string') L[k] = DEFAULTS[k]
  if (!SKIN[L.skin]) L.skin = DEFAULTS.skin
  if (!Array.isArray(L.extras)) L.extras = []
  return L
}

/** crop: 'full' for the whole person, 'head' for a small picture of the face and hair. */
export function drawFigure(look, { crop = 'full', label = '' } = {}) {
  const L = whole(look)
  const b = body(L)
  const at = (g) => `<g transform="translate(120 ${b.headY})">${g}</g>`
  const f = face(L)
  // Long hair falls behind the shoulders. Everything else sits on top of them.
  const inner = L.hair === 'long' ? at(f.back) + b.svg + at(f.front) + b.right : b.svg + at(f.back + f.front) + b.right
  const box = crop === 'head' ? `42 ${b.headY - 98} 156 172` : `0 ${Math.min(b.headY - 104, 20)} 240 ${b.ground + 8 - Math.min(b.headY - 104, 20)}`
  const text = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" class="figure ${crop}"><g class="bob">${inner}</g></svg>`
  const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement
  if (label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label) } else svg.setAttribute('aria-hidden', 'true')
  return svg
}
