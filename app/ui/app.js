// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// The Carryfile window. The app sends a fresh view after every change; this file draws it.

import { badge, categoryName, dayName, gameTile, h, icon, list, many, practiceMark, signedDay, stars, svg, tagName, timeOf } from './parts.js'
import { DEFAULTS, SKIN, drawFigure, mix, whole } from './figure.js'

const root = document.getElementById('app')
const PAGES = [['you', 'You'], ['done', 'Achievements'], ['games', 'Games'], ['seen', 'Who saw what'], ['settings', 'Settings']]
let V = null
let page = 'you'
let filter = null
let laterBackup = false
const putOff = new Set() // questions the player closed without answering

const FAILED = {
  'wrong-passphrase': 'That passphrase doesn’t fit. Check for typing mistakes.',
  'too-short': 'Use at least 12 characters.',
  'not-ours': 'That isn’t a Carryfile backup.',
  'too-new': 'That file was made by a newer Carryfile app.',
  damaged: 'That file is damaged, so it can’t be opened.',
}
async function act(what, args) {
  const r = await window.carryfile.do(what, args)
  if (r.error) throw Object.assign(new Error(r.error), { words: FAILED[r.error] ?? 'That didn’t work. Nothing was changed.' })
  return r.ok
}
const go = (what, args) => act(what, args).catch((e) => toast(e.words))

function toast(...kids) {
  const t = h('div.toast', ...kids)
  document.getElementById('toasts').append(t)
  setTimeout(() => t.remove(), 7000)
}

// ---------------------------------------------------------------- dialogs

function openDialog(cls, build, { onclose } = {}) {
  const d = h(`dialog.${cls}`, { 'aria-labelledby': 'dialog-title' })
  // Chromium only announces "close" when it next draws the window, which a covered window may not do for a long time.
  let over = false
  const close = () => { if (over) return; over = true; d.close(); d.remove(); onclose?.() }
  d.end = close
  d.append(...build(close).flat(9).filter(Boolean))
  d.addEventListener('cancel', (e) => { e.preventDefault(); close() })
  d.addEventListener('close', close)
  document.body.append(d)
  d.showModal()
  d.querySelector('[data-first]')?.focus()
  return d
}
const title = (text) => h('h2', { id: 'dialog-title', tabindex: '-1', 'data-first': true }, text)

/** Ask for a passphrase. `make` offers one to write down, and asks for it twice when the player types their own. */
function passphrase({ heading, body, button, make, run }) {
  openDialog('box', (close) => {
    const field = h('input.big', { type: 'text', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Passphrase', 'data-first': true })
    const wrong = h('p.wrong', { role: 'alert' })
    const ok = h('button.main', { type: 'submit' }, button)
    if (make) act('newPassphrase').then((p) => { if (!field.value) field.value = p })
    const form = h('form', { onsubmit: async (e) => {
      e.preventDefault()
      ok.disabled = true
      wrong.textContent = ''
      try { if (await run(field.value) !== false) close() } catch (err) { wrong.textContent = err.words ?? 'That didn’t work.' }
      ok.disabled = false
    } }, field, wrong, h('div.row', ok, h('button', { type: 'button', onclick: close }, 'Cancel')))
    return [h('h2', { id: 'dialog-title' }, heading), ...body.map((t) => h('p', t)), form]
  })
}
const backUp = () => passphrase({
  heading: 'Make a backup', make: true, button: 'Save the backup',
  body: ['Your backup is one file, locked with this passphrase. Write the passphrase down on paper, or type your own.', 'Nobody can reset it. Without it, the backup can’t be opened, not even by us.'],
  run: async (phrase) => { if (await act('backup', { phrase })) toast('Backup saved. Keep the passphrase somewhere else.'); else return false },
})
async function restore() {
  try { if (!await act('pickBackup')) return } catch (e) { return toast(e.words) }
  passphrase({
    heading: 'Open your backup', button: 'Open it', body: ['Type the passphrase you wrote down when you made it.'],
    run: async (phrase) => { confirmRestore(await act('readBackup', { phrase }), phrase) },
  })
}
const confirmRestore = (b, phrase) => openDialog('box', (close) => [
  title('Use this backup?'),
  h('p', `It’s ${b.name ? `${b.name}’s Carryfile` : 'a Carryfile with no name'}, with ${many(b.claims, 'achievement')} and ${many(b.games, 'game')}.`),
  h('p', V.stage.name === 'open' ? 'It replaces what’s in the app now. The app keeps the old file in its folder, just in case. ' : '', 'You’ll need to link your games again. They’ll still know you as the same player.'),
  h('div.row', h('button.main', { onclick: async () => { close(); await go('useBackup', { phrase }); toast('Welcome back.') } }, 'Use the backup'), h('button', { onclick: close }, 'Cancel')),
])

// ---------------------------------------------------------------- questions from games

const PART = { name: 'Your name', look: 'Your look', portrait: 'Your portrait', claims: 'Achievements' }
let asking = null

function nextQuestion() {
  const q = V.questions?.find((x) => !putOff.has(x.id)) ?? null
  if (asking && asking.id === q?.id) return
  if (asking) { const d = asking.dialog; asking = null; d.end() }
  if (!q) return
  const mine = { id: q.id }
  asking = mine
  mine.dialog = openDialog('ask', () => QUESTIONS[q.kind](q), { onclose: () => {
    if (asking !== mine) return
    putOff.add(q.id) // closed with Escape: it stays in line, and nothing is shared
    asking = null
    draw()
  } })
}
const reply = (q, r) => { asking?.dialog.setAttribute('inert', ''); go('answer', { id: q.id, reply: r }) }
const asker = (q, heading) => h('header', gameTile(q.game), h('div', title(heading), h('p.soft', q.game.maker ? `Made by ${q.game.maker}. ` : '', 'This question came from a program on this computer.')), practiceMark(q.game.practice))
const notNow = (q) => h('button', { onclick: () => reply(q, { yes: false }) }, 'Not now')
const remember = (text) => { const box = h('input', { type: 'checkbox' }); return [box, h('label.check', box, h('span', text))] }

const QUESTIONS = {
  link: (q) => [
    asker(q, `Link ${q.game.name}?`),
    q.code ? h('div.code', h('p', 'The game should show this code:'), h('strong', q.code)) : h('p.warn', 'This game didn’t show a code. Only say yes if you just asked it to link.'),
    q.again && h('p.warn', 'This game is linked already. Say yes only if you just pressed its link button again.'),
    h('p', 'Linking shares nothing yet. The game can ask to see things, and you decide each time.'),
    h('div.row', h('button.main', { onclick: () => reply(q, { yes: true }) }, 'Yes, link it'), notNow(q)),
  ],

  keep: (q) => {
    const [box, label] = remember(`Keep everything ${q.game.name} gives me, without asking`)
    return [
      asker(q, q.claims.length === 1 ? 'Keep this achievement?' : `Keep these ${q.claims.length} achievements?`),
      h('ul.offer', q.claims.map((c) => h('li', badge(c), h('div', h('strong', c.name), h('span', c.about), h('span.mark', c.had && c.had < c.mark ? `Mark ${c.had} → Mark ${c.mark}` : `Mark ${c.mark}`))))),
      h('p.soft', `${q.game.name} says you did this. Keeping it shows it to nobody.`),
      label,
      h('div.row', h('button.main', { onclick: () => reply(q, { yes: true, remember: box.checked }) }, q.claims.length === 1 ? 'Keep it' : 'Keep them'), notNow(q)),
    ]
  },

  show: (q) => {
    const others = V.claims.filter((c) => c.issuer !== q.game.id)
    const have = { name: Boolean(V.me.name), look: Object.keys(V.me.look).length > 0, portrait: Boolean(V.me.portrait), claims: others.length > 0 }
    const [box, label] = remember(`Remember my choice for ${q.game.name}`)
    const picks = {}
    const claimBoxes = new Map()
    const rows = q.want.map((w) => {
      const what = {
        name: () => h('strong', V.me.name),
        look: () => drawFigure(V.me.look, { crop: 'head', label: 'Your drawn figure' }),
        portrait: () => h('img', { src: portraitUrl(), alt: 'Your portrait' }),
        claims: () => h('span.minis', others.slice(0, 6).map((c) => badge(c)), others.length > 6 && h('span', `+${others.length - 6}`)),
      }[w]
      picks[w] = h('input.switch', { type: 'checkbox', role: 'switch', disabled: !have[w], 'aria-label': `Show ${PART[w].toLowerCase()}`, hidden: true, onchange: () => { if (w === 'claims') for (const b of claimBoxes.values()) b.checked = picks.claims.checked; count() } })
      const chooser = w === 'claims' && have.claims ? h('ul.pick', { hidden: true }, others.map((c) => {
        const b = h('input', { type: 'checkbox', onchange: () => { picks.claims.checked = [...claimBoxes.values()].some((x) => x.checked); count() } })
        claimBoxes.set(c.ref, b)
        return h('li', h('label.check', b, h('span', c.name, h('small', ` from ${c.from}`))))
      })) : null
      return h('li', h('div.part', h('span.label', w === 'claims' && have.claims ? `${PART.claims} (${others.length})` : PART[w]), have[w] ? what() : h('span.soft', 'Nothing here yet, so nothing is shown'), picks[w]), chooser)
    })
    const showAll = h('button.main', { onclick: () => reply(q, { yes: true, parts: q.want, claims: 'all', remember: box.checked }) }, 'Show all of this')
    const some = h('button.main', { hidden: true, disabled: true, onclick: () => {
      const refs = [...claimBoxes].filter(([, b]) => b.checked).map(([r]) => r)
      reply(q, { yes: true, parts: q.want.filter((w) => picks[w].checked), claims: refs, remember: box.checked })
    } }, 'Show the ones I picked')
    const choose = h('button', { onclick: () => {
      for (const x of [...Object.values(picks), some, ...dialogList.querySelectorAll('.pick')]) x.hidden = false
      showAll.hidden = true
      choose.hidden = true
      Object.values(picks).find((p) => !p.disabled)?.focus()
    } }, 'Let me choose')
    const count = () => { some.disabled = !Object.values(picks).some((p) => p.checked) }
    const dialogList = h('ul.parts', rows)
    return [
      asker(q, `${q.game.name} would like to see:`),
      q.why && h('blockquote', h('span.soft', 'It says: '), `“${q.why}”`),
      dialogList,
      label,
      h('div.row', showAll, some, choose, notNow(q)),
    ]
  },
}

// ---------------------------------------------------------------- page: You

const portraitUrl = () => { const t = V.me.portrait.replaceAll('-', '+').replaceAll('_', '/'); return `data:image/png;base64,${t}${'='.repeat((4 - (t.length % 4)) % 4)}` }
const NAMES = {
  figure: [['feminine', 'Feminine'], ['neutral', 'Neutral'], ['masculine', 'Masculine']],
  height: [['short', 'Short'], ['average', 'Average'], ['tall', 'Tall']],
  build: [['lean', 'Lean'], ['athletic', 'Athletic'], ['stocky', 'Stocky'], ['big', 'Big']],
  hair: [['bald', 'Bald'], ['buzz', 'Buzz'], ['short', 'Short'], ['medium', 'Medium'], ['long', 'Long'], ['curly', 'Curly'], ['afro', 'Afro'], ['locs', 'Locs'], ['braids', 'Braids'], ['mohawk', 'Mohawk'], ['covered', 'Covered']],
  facialHair: [['none', 'None'], ['stubble', 'Stubble'], ['mustache', 'Mustache'], ['goatee', 'Goatee'], ['beard', 'Beard']],
  extras: [['glasses', 'Glasses'], ['sunglasses', 'Sunglasses'], ['freckles', 'Freckles'], ['hearing-aid', 'Hearing aid'], ['prosthetic-arm', 'Prosthetic arm'], ['prosthetic-leg', 'Prosthetic leg'], ['cane', 'Cane'], ['wheelchair', 'Wheelchair']],
}
const COLORS = {
  hairColor: [['#1b1210', 'Black'], ['#3b2a20', 'Dark brown'], ['#6b4226', 'Brown'], ['#a8612f', 'Auburn'], ['#c2410c', 'Red'], ['#e8c26a', 'Blond'], ['#e5e7eb', 'White'], ['#8b93a5', 'Gray'], ['#ec4899', 'Pink'], ['#2dd4bf', 'Teal'], ['#6366f1', 'Indigo']],
  eyeColor: [['#5b3a1e', 'Brown'], ['#241510', 'Dark brown'], ['#a16207', 'Amber'], ['#4d7c0f', 'Green'], ['#2563eb', 'Blue'], ['#64748b', 'Gray']],
  mine: [['#22d3ee', 'Sky'], ['#2563eb', 'Blue'], ['#7c3aed', 'Violet'], ['#f472b6', 'Pink'], ['#dc2626', 'Red'], ['#f97316', 'Orange'], ['#fbbf24', 'Gold'], ['#84cc16', 'Lime'], ['#15803d', 'Green'], ['#0f766e', 'Teal'], ['#ffffff', 'White'], ['#111827', 'Black']],
}

function youPage() {
  let me = structuredClone(V.me)
  const stage = h('div.stage')
  const parts = []
  let timer = null // set while a typed name is on its way to the file
  const hasLook = () => Object.keys(me.look).length > 0
  const setLook = (change) => {
    // The first choice makes the whole figure theirs: what's drawn here is exactly what a game can be shown.
    const look = { ...(hasLook() ? me.look : DEFAULTS), ...change }
    me = { ...me, look }
    refresh()
    go('setMe', { look })
  }
  const drawStage = () => {
    const L = whole(me.look)
    const [a, b] = L.colors
    stage.classList.toggle('blank', !hasLook())
    stage.replaceChildren(
      svg('0 0 600 760', `${stars(600, 560, 70)}<circle cx="300" cy="1010" r="420" fill="${mix(a, '#0b1026', 0.35)}" stroke="#1e1b4b" stroke-width="6"/><circle cx="150" cy="700" r="34" fill="${mix(a, '#0b1026', 0.5)}"/><circle cx="470" cy="690" r="22" fill="${mix(a, '#0b1026', 0.5)}"/><path d="M40 678 C180 590 420 590 560 678" fill="none" stroke="${b}" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 22" opacity=".8"/>`, 'sky'),
      drawFigure(me.look, { label: 'Your drawn figure' }),
      h('div.nameplate', h('strong', me.name || 'No name yet'), h('span', [V.claims.length && many(V.claims.length, 'achievement'), V.games.some((g) => g.linked) && many(V.games.filter((g) => g.linked).length, 'linked game')].filter(Boolean).join(' · ') || (hasLook() ? 'This is you, in every game you choose' : 'Pick anything to make this one yours'))),
      h('button.dice', { onclick: surprise, title: 'Try a random look' }, icon('dice'), 'Surprise me'),
    )
  }
  const surprise = () => {
    const pick = (l) => l[Math.floor(Math.random() * l.length)]
    const [a, b] = [pick(COLORS.mine)[0], pick(COLORS.mine)[0]]
    // Extras stay as they are: a wheelchair or a cane isn't a random decoration.
    setLook({ figure: pick(NAMES.figure)[0], height: pick(NAMES.height)[0], build: pick(NAMES.build)[0], hair: pick(NAMES.hair)[0], facialHair: Math.random() < 0.7 ? 'none' : pick(NAMES.facialHair)[0], hairColor: pick(COLORS.hairColor)[0], eyeColor: pick(COLORS.eyeColor)[0], skin: Math.floor(Math.random() * 10), colors: a === b ? [a, '#ffffff'] : [a, b] })
  }

  /** One choice from a few, shown as pictures of this player, or as words. */
  const choices = (label, key, picture) => {
    const group = h('div.choices', { role: 'group', 'aria-label': label })
    group.classList.toggle('pictures', Boolean(picture))
    parts.push(() => {
      group.replaceChildren(...NAMES[key].map(([id, text]) => {
        const on = me.look[key] === id
        return h('button.choice', { 'aria-pressed': String(on), 'data-k': `${key}:${id}`, onclick: () => setLook({ [key]: id }) }, picture && drawFigure({ ...me.look, ...picture(id) }, { crop: 'head' }), h('span', text))
      }))
    })
    return group
  }
  const swatches = (label, colors, get, set, custom = true) => {
    const group = h('div.swatches', { role: 'group', 'aria-label': label })
    parts.push(() => {
      const now = get()
      const dots = colors.map(([c, text]) => { const b = h('button.swatch', { 'aria-pressed': String(now === c), 'aria-label': text, title: text, 'data-k': `${label}:${c}`, onclick: () => set(c) }); b.style.background = typeof c === 'number' ? SKIN[c] : c; return b })
      const own = custom && h('label.own', { title: 'Any color' }, h('input', { type: 'color', 'aria-label': `${label}: any color`, value: /^#/.test(now ?? '') ? now : '#888888', 'data-k': `${label}:own`, onchange: (e) => set(e.target.value) }), 'Any')
      if (own && now && !colors.some(([c]) => c === now)) own.classList.add('on')
      group.replaceChildren(...dots, own || '')
    })
    return group
  }
  const color = (i) => ({
    get: () => me.look.colors?.[i],
    set: (c) => setLook({ colors: whole(me.look).colors.with(i, c) }),
  })
  const [first, second] = [color(0), color(1)]

  const extras = h('div.choices.pictures', { role: 'group', 'aria-label': 'Extras' })
  parts.push(() => extras.replaceChildren(...NAMES.extras.map(([id, text]) => {
    const mine = me.look.extras ?? []
    const on = mine.includes(id)
    const clash = { glasses: 'sunglasses', sunglasses: 'glasses' }[id]
    const next = on ? mine.filter((x) => x !== id) : [...mine.filter((x) => x !== clash), id]
    const small = ['glasses', 'sunglasses', 'freckles', 'hearing-aid'].includes(id)
    return h('button.choice', { 'aria-pressed': String(on), 'data-k': `extras:${id}`, onclick: () => setLook({ extras: next }) }, drawFigure({ ...me.look, extras: [id] }, { crop: small ? 'head' : 'full' }), h('span', text))
  })))

  const portrait = h('div.portrait')
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true, onchange: async () => { const f = file.files[0]; file.value = ''; if (f) savePortrait(await createImageBitmap(f).catch(() => null)) } })
  parts.push(() => portrait.replaceChildren(
    me.portrait ? h('img', { src: portraitUrl(), alt: 'Your portrait' }) : h('div.empty', 'None'),
    h('div.col', h('button', { 'data-k': 'p:mine', onclick: async () => savePortrait(await figurePicture(me.look)) }, 'Use my drawn figure'), h('button', { 'data-k': 'p:file', onclick: () => file.click() }, 'Choose a picture…'), me.portrait && h('button', { 'data-k': 'p:none', onclick: () => go('setPortrait', { png: null }) }, 'Remove it')), file))
  async function savePortrait(img) {
    const png = img && await squarePng(img)
    if (!png) return toast('That picture couldn’t be read. Try a PNG or a JPEG.')
    go('setPortrait', { png })
  }

  const name = h('input.big', { type: 'text', id: 'name', value: me.name, maxlength: 32, autocomplete: 'off', spellcheck: 'false', placeholder: 'What should games call you?', oninput: () => {
    me = { ...me, name: name.value }
    stage.querySelector('.nameplate strong').textContent = name.value.trim() || 'No name yet'
    clearTimeout(timer)
    const typed = name.value
    timer = setTimeout(() => { timer = null; go('setMe', { name: typed }) }, 350)
  } })
  const section = (heading, ...kids) => h('section.panel', h('h2', heading), ...kids)
  const row = (label, node) => h('div.field', h('h3', label), node)

  const refresh = () => { const k = document.activeElement?.dataset?.k; drawStage(); for (const p of parts) p(); if (k) node.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus() }
  const node = h('div.you', stage, h('div.edit',
    tryIt(),
    section('Name', h('label.field', { for: 'name' }, h('span.soft', 'It doesn’t have to be your real name.'), name)),
    section('Hair', choices('Hair', 'hair', (id) => ({ hair: id })), row('Hair color', swatches('Hair color', COLORS.hairColor, () => me.look.hairColor, (c) => setLook({ hairColor: c })))),
    section('Face', row('Skin', swatches('Skin', SKIN.map((_, i) => [i, `Skin tone ${i + 1} of 10`]), () => me.look.skin, (c) => setLook({ skin: c }), false)), row('Eyes', swatches('Eyes', COLORS.eyeColor, () => me.look.eyeColor, (c) => setLook({ eyeColor: c }))), row('Facial hair', choices('Facial hair', 'facialHair', (id) => ({ facialHair: id })))),
    section('Body', row('Figure', choices('Figure', 'figure')), row('Height', choices('Height', 'height')), row('Build', choices('Build', 'build'))),
    section('Extras', extras),
    section('Your two colors', h('p.soft', 'These come with you even to games with no people in them: on a flag, a car or a fish.'), row('First', swatches('First color', COLORS.mine, first.get, first.set)), row('Second', swatches('Second color', COLORS.mine, second.get, second.set))),
    section('Portrait', h('p.soft', 'A small picture for games that show one. It’s saved without the place or time a photo was taken.'), portrait),
    h('button.quiet', { onclick: () => { me = { ...me, look: {} }; refresh(); go('setMe', { look: {} }) } }, 'Clear the look and start over'),
  ))
  refresh()
  return { node, update() { const typing = timer !== null || document.activeElement === name; me = { ...structuredClone(V.me), name: typing ? me.name : V.me.name }; if (!typing) name.value = me.name; refresh() } }
}

/** Re-draw any picture as a square PNG that fits the format. This also drops everything else a photo file holds. */
async function squarePng(img) {
  const side = Math.min(img.width, img.height)
  for (const size of [512, 384, 256, 128]) {
    const c = h('canvas', { width: size, height: size })
    c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
    const blob = await new Promise((r) => { c.toBlob(r, 'image/png') })
    if (blob && blob.size <= 262_144) return btoa(Array.from(new Uint8Array(await blob.arrayBuffer()), (b) => String.fromCharCode(b)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  }
  return null
}
async function figurePicture(look) {
  const L = whole(look)
  const s = drawFigure(look, { crop: 'head' })
  const [x, y, w, hgt] = s.getAttribute('viewBox').split(' ').map(Number)
  const side = Math.max(w, hgt)
  s.setAttribute('viewBox', `${x - (side - w) / 2} ${y} ${side} ${side}`)
  s.setAttribute('width', '512')
  s.setAttribute('height', '512')
  s.insertAdjacentHTML('afterbegin', `<rect x="-200" y="-200" width="800" height="800" fill="${mix(L.colors[1], '#ffffff', 0.35)}"/>`)
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(s))}`
  await img.decode()
  return img
}

const tryIt = () => (V.games.some((g) => !g.pretend) ? null : h('section.panel.try', h('div', h('h2', 'See how it works'), h('p', 'Here are two pretend games to try. Do a job well in the first, and see what the second makes of it.')), h('button.main', { onclick: () => go('openPractice') }, 'Open the pretend games')))

// ---------------------------------------------------------------- page: Achievements

function donePage() {
  const chips = [['All', null], ...[...new Set(V.claims.map((c) => c.from))].map((g) => [g, { from: g }]), ...[...new Set(V.claims.flatMap((c) => c.tags))].sort().map((t) => [tagName(t), { tag: t }])]
  const fits = (c) => !filter || (filter.from ? c.from === filter.from : c.tags.includes(filter.tag))
  const shown = V.claims.filter(fits)
  if (V.claims.length === 0) {
    return h('div.page', h('h1', 'Achievements'), h('div.panel.empty-page',
      h('div.ghosts', ['won-a-season', 'mastered-a-role', 'helped-others'].map((category, i) => badge({ category, mark: i * 2 + 1 }))),
      h('h2', 'What you do in games will show up here'),
      h('p', 'When a linked game gives you an achievement, you decide whether to keep it. Then it’s yours, even if the game shuts down.')), tryIt())
  }
  return h('div.page', h('h1', 'Achievements'),
    chips.length > 2 && h('div.chips', { role: 'group', 'aria-label': 'Filter' }, chips.map(([text, f]) => h('button.chip', { 'aria-pressed': String(JSON.stringify(f) === JSON.stringify(filter)), 'data-k': `chip:${text}`, onclick: () => { filter = f; draw() } }, text))),
    h('ul.patches', shown.map((c) => h('li', h('button.patch', { 'data-k': c.ref, onclick: () => claimDialog(c) }, badge(c), h('strong', c.name), h('span.mark', `Mark ${c.mark}`), h('span.soft', c.from), h('span.soft', signedDay(c.day))))),
      !filter && shown.length < 3 && Array.from({ length: 3 - shown.length }, (_, i) => h('li.next', { 'aria-hidden': i > 0 ? 'true' : undefined }, i === 0 ? 'Your next one goes here' : ''))))
}
const claimDialog = (c) => openDialog('box', (close) => [
  h('div.center', badge(c), title(c.name), h('p', c.about)),
  h('dl', h('dt', 'From'), h('dd', c.from, ' ', practiceMark(c.practice)), h('dt', 'For'), h('dd', categoryName(c.category)), c.tags.length && [h('dt', 'Shows you’re a'), h('dd', list(c.tags.map((t) => t.replaceAll('-', ' '))))], h('dt', 'Signed'), h('dd', signedDay(c.day)),
    h('dt', 'Mark'), h('dd', `${c.mark}. Each mark takes twice as much as the one before, so there’s always a next one.`),
    h('dt', 'Seen by'), h('dd', c.seenBy.length ? list(c.seenBy) : 'No other game yet')),
  c.copiesLeft === 0 && h('p.warn', `Every copy of this has been shown, so a new game can’t see it yet. When ${c.from} gives it to you again, you’ll get fresh copies.`),
  h('div.row', h('button.main', { onclick: close }, 'Close'), h('button.danger', { onclick: () => { close(); sure(`Remove “${c.name}”?`, 'Your copy is deleted from this app. Only the game that gave it can give it back.', 'Remove it', () => go('removeClaim', { ref: c.ref })) } }, 'Remove…')),
])
const sure = (heading, body, button, run) => openDialog('box', (close) => [title(heading), h('p', body), h('div.row', h('button.danger', { onclick: () => { close(); run() } }, button), h('button', { onclick: close }, 'Cancel'))])

// ---------------------------------------------------------------- page: Games

function gamesPage() {
  return h('div.page', h('h1', 'Games'),
    !V.reachable && h('p.warn', 'Games can’t reach the app right now, because other programs are using its doors. Close other Carryfile apps, then open this one again.'),
    V.games.map(gameCard),
    V.quiet.map((id) => h('section.panel.row', h('p', `A game at ${id} asked a few times, so it’s quiet until tomorrow.`), h('button', { onclick: () => go('unmute', { id }) }, 'Let it ask again'))),
    V.games.length === 0 && h('div.panel.empty-page', h('h2', 'No games linked yet'), h('p', 'Look for “Link my Carryfile” in a game’s settings, and leave this app open. The game shows a code, and the question appears here.')),
    tryIt())
}
function gameCard(g) {
  const others = V.claims.filter((c) => c.issuer !== g.id)
  /** Ask, show or hide, for one part. */
  const three = (part, options, now) => h('div.three', { role: 'group', 'aria-label': `${PART[part] ?? 'New achievements'} in ${g.name}` }, options.map(([text, value, on]) => h('button', { 'aria-pressed': String(on ?? now === value), 'data-k': `${g.id}:${part}:${text}`, onclick: () => (typeof value === 'function' ? value() : go('setShare', { id: g.id, part, value })) }, text)))
  const row = (label, node) => h('div.setting', h('span', label), node)
  const picked = Array.isArray(g.share.claims) && g.share.claims.length ? g.share.claims.filter((r) => others.some((c) => c.ref === r)).length : 0
  return h('section.panel.game', h('header', gameTile(g), h('div', h('h2', g.name), h('p.soft', [g.maker && `Made by ${g.maker}`, g.linked ? 'Linked' : 'Not linked', g.gave && `Gave you ${many(g.gave, 'achievement')}`, g.lastShown ? `Last looked: ${dayName(g.lastShown).toLowerCase()}` : 'Has seen nothing'].filter(Boolean).join(' · '))), practiceMark(g.practice)),
    g.muted && h('div.row', h('p.warn', 'Quiet until tomorrow, because you said “Not now” three times.'), h('button', { onclick: () => go('unmute', { id: g.id }) }, 'Let it ask again')),
    g.linked ? [
      h('h3', 'When it asks to see…'),
      ...['name', 'look', 'portrait'].map((w) => row(PART[w], three(w, [['Ask me', null, g.share[w] === undefined], ['Show', true], ['Hide', false]], g.share[w]))),
      row(PART.claims, three('claims', [['Ask me', null, g.share.claims === undefined], ['Show all', 'all'], [picked ? `Some (${picked})` : 'Some…', () => pickClaims(g, others), picked > 0], ['Hide', [], Array.isArray(g.share.claims) && !picked]], g.share.claims)),
      h('h3', 'When it gives me something…'),
      row('New achievements', three('keep', [['Ask me', 'ask'], ['Always keep', 'always']], g.keep)),
      g.noCopy.length > 0 && h('p.warn', `It can’t see ${list(g.noCopy)} yet: every copy has gone to other games. You’ll get fresh ones when the game that gave it does so again.`),
      h('div.row', h('button.danger', { onclick: () => sure(`Unlink ${g.name}?`, 'It can’t ask you anything until you link it again. You keep every achievement. It keeps what it already saw.', 'Unlink it', () => go('unlinkGame', { id: g.id })) }, 'Unlink…')),
    ] : h('p', 'It can’t ask you anything. It may still remember what it saw before. To link it again, start in the game.'))
}
const pickClaims = (g, others) => openDialog('box', (close) => {
  if (!others.length) return [title('Nothing to pick yet'), h('p', 'You have no achievements from other games.'), h('div.row', h('button.main', { onclick: close }, 'Close'))]
  const now = g.share.claims
  const boxes = others.map((c) => [c, h('input', { type: 'checkbox', checked: now === 'all' || Boolean(now?.includes(c.ref)) })])
  return [title(`What may ${g.name} see?`), h('ul.pick', boxes.map(([c, b]) => h('li', h('label.check', b, badge(c), h('span', c.name, h('small', ` from ${c.from}`)))))),
    h('div.row', h('button.main', { onclick: () => { close(); go('setShare', { id: g.id, part: 'claims', value: boxes.filter(([, b]) => b.checked).map(([c]) => c.ref) }) } }, 'Save'), h('button', { onclick: close }, 'Cancel'))]
})

// ---------------------------------------------------------------- page: Who saw what

function seenPage() {
  const days = Map.groupBy(V.shown, (s) => dayName(s.at))
  return h('div.page', h('h1', 'Who saw what'),
    h('p.lead', 'Everything this app has shown to a game. It can’t know what a game did with it, or still remembers.'),
    V.shown.length === 0 && h('div.panel.empty-page', h('h2', 'Nobody has seen anything'), h('p', 'Every time you show something to a game, it’s written down here.')),
    [...days].map(([day, rows]) => h('section', h('h2', day), h('ul.seen', rows.map((s) => {
      const what = [...s.what.map((w) => PART[w].toLowerCase().replace('your ', '')), s.claims.length && many(s.claims.length, 'achievement')].filter(Boolean)
      return h('li.panel', gameTile({ id: s.id, name: s.game }), h('div', h('p', h('strong', s.game), what.length ? ` saw your ${list(what)}` : ' asked, and saw nothing'),
        s.claims.length > 0 && h('p.soft', s.claims.map((c) => `${c.name} (mark ${c.mark})`).join(', ')),
        h('p.soft', timeOf(s.at), s.times > 1 ? ` · ${s.times} times` : '', s.remembered ? ' · you chose this in Games' : ' · you said yes')), practiceMark(s.practice))
    })))))
}

// ---------------------------------------------------------------- page: Settings

function settingsPage() {
  const stay = h('input.switch', { type: 'checkbox', role: 'switch', id: 'stay', checked: V.settings.stayOpen, 'data-k': 'stay', onchange: () => go('setStayOpen', { on: stay.checked }) })
  return h('div.page', h('h1', 'Settings'),
    h('section.panel', h('h2', 'Backup'), h('p', V.backedUp ? `Your last backup was ${dayName(V.backedUp).toLowerCase()}.` : 'You haven’t made a backup yet. If this computer breaks, a backup is the only way to get your Carryfile back.'),
      h('div.row', h('button.main', { onclick: backUp, 'data-k': 'backup' }, 'Make a backup…'), h('button', { onclick: restore, 'data-k': 'restore' }, 'Use a backup…'))),
    h('section.panel', h('h2', 'Staying open'), h('label.check', { for: 'stay' }, stay, h('span', 'Keep Carryfile running when I close its window, so my games can reach it')),
      h('div.row', h('button', { onclick: () => go('quit'), 'data-k': 'quit' }, 'Quit Carryfile'))),
    h('section.panel', h('h2', 'Pretend games'), h('p', 'Two pretend games to try things out with. Clearing removes them, what they gave you and what they saw.'),
      h('div.row', h('button', { onclick: () => go('openPractice'), 'data-k': 'practice' }, 'Open the pretend games'), (V.games.some((g) => g.pretend) || V.claims.some((c) => c.pretend)) && h('button', { onclick: () => go('endPractice'), 'data-k': 'clear' }, 'Clear them'))),
    h('section.panel', h('h2', 'About'),
      h('p', `Carryfile ${V.version}. This is an experiment: a later version may not be able to read files from this one.`),
      h('p', 'It never goes online. There’s no account, and nothing is sent to us or anyone else. Games on this computer see only what you show them.'),
      h('p', V.lock === 'system' ? `Your file is encrypted. The key is kept by ${V.storeName}.` : 'Your file is encrypted with your passphrase.'),
      h('p.soft', `Your file is in ${V.folder}`)))
}

// ---------------------------------------------------------------- before the file is open

function gate() {
  const say = (heading, ...kids) => h('main.gate', h('div.panel', h('h1', heading), ...kids))
  const form = (label, button, what, more) => {
    const field = h('input.big', { type: what === 'unlock' ? 'password' : 'text', autocomplete: 'off', spellcheck: 'false', 'aria-label': label, placeholder: label })
    const wrong = h('p.wrong', { role: 'alert' })
    const ok = h('button.main', { type: 'submit' }, button)
    if (what === 'create') act('newPassphrase').then((p) => { if (!field.value) field.value = p })
    setTimeout(() => field.focus())
    return h('form', { onsubmit: async (e) => { e.preventDefault(); ok.disabled = true; wrong.textContent = ''; try { await act(what, { phrase: field.value }) } catch (err) { wrong.textContent = err.words } ok.disabled = false } }, field, wrong, h('div.row', ok, more))
  }
  const useBackup = h('button', { type: 'button', onclick: restore }, 'Use a backup…')
  const fresh = () => h('button.danger', { type: 'button', onclick: () => sure('Start with an empty Carryfile?', 'The app keeps the old file in its folder, in case it can be opened later.', 'Start fresh', () => go('startFresh')) }, 'Start fresh…')
  const s = V.stage
  if (s.name === 'new-passphrase') return say('Welcome', h('p', 'This computer has no safe place to keep keys, so your Carryfile is locked with a passphrase instead. Write this one down on paper, or type your own.'), h('p', 'You’ll type it each time you open the app. Nobody can reset it.'), form('Your passphrase', 'Start', 'create', useBackup))
  if (s.name === 'locked') return say('Welcome back', form('Your passphrase', 'Open', 'unlock', useBackup), h('p.soft', 'Forgot it? Use a backup, or start with an empty Carryfile.'), fresh())
  if (s.name === 'broken') {
    return say('Your file can’t be opened', h('p', s.why === 'no-key' ? 'This computer’s password store didn’t give the key back. If it’s locked, unlock it and open Carryfile again.' : s.why === 'too-new' ? 'It was made by a newer Carryfile app. Update the app, then open it again.' : 'The file is damaged. Nothing was changed or deleted.'), h('p', 'If you have a backup, you can use it now.'),
      h('div.row', h('button.main', { onclick: restore }, 'Use a backup…'), fresh()), h('p.soft', `Your file is in ${V.folder}`))
  }
  return h('main.gate')
}

// ---------------------------------------------------------------- drawing

let you = null
function draw() {
  if (V.stage.name !== 'open') { you = null; root.replaceChildren(gate()); return }
  const focus = document.activeElement?.dataset?.k
  const waiting = V.questions.filter((q) => putOff.has(q.id))
  const nav = h('nav', { 'aria-label': 'Pages' }, h('div.brand', 'Carryfile'),
    PAGES.map(([id, text]) => h('button', { 'aria-current': id === page ? 'page' : undefined, 'data-k': `nav:${id}`, onclick: () => { page = id; draw(); document.querySelector('main').scrollTop = 0 } }, icon(id), h('span', text))),
    h(`p.ready${V.reachable ? '' : '.off'}`, V.reachable ? 'Ready for games' : 'Games can’t reach this app'))
  const banners = [
    V.unsaved && h('div.banner', h('strong', 'Your last change couldn’t be saved. Check that this computer’s disk isn’t full, then change something again.')),
    waiting.length > 0 && h('div.banner', h('strong', `${many(waiting.length, 'question')} waiting for you`), h('button.main', { onclick: () => { putOff.clear(); draw() } }, 'Answer')),
    V.claims.some((c) => !c.practice) && !V.backedUp && !laterBackup && h('div.banner', h('span', h('strong', 'You have something worth keeping. '), 'Make your first backup.'), h('button.main', { onclick: backUp }, 'Make a backup…'), h('button', { onclick: () => { laterBackup = true; draw() } }, 'Later')),
  ]
  const old = root.querySelector('main')
  const top = old?.dataset.page === page ? old.scrollTop : 0
  let content
  if (page === 'you') {
    if (you && old?.dataset.page === 'you') you.update()
    else you = youPage()
    content = you.node
  } else { you = null; content = { done: donePage, games: gamesPage, seen: seenPage, settings: settingsPage }[page]() }
  if (page === 'you' && old?.dataset.page === 'you') {
    // Keep the page in place, so typing and scrolling aren't disturbed.
    root.querySelector('nav').replaceWith(nav)
    root.querySelector('.banners').replaceChildren(...banners.filter(Boolean))
  } else {
    root.replaceChildren(nav, h('main', { 'data-page': page }, h('div.banners', banners), content))
    root.querySelector('main').scrollTop = top
  }
  if (focus && !document.querySelector('dialog[open]')) root.querySelector(`[data-k="${CSS.escape(focus)}"]`)?.focus()
  nextQuestion()
}

let last = ''
function hear(view) {
  for (const n of view.notes ?? []) {
    if (n.kind === 'kept') toast(`Kept ${many(n.count, 'achievement')} from ${n.game}.`)
    if (n.kind === 'refused') toast(`“${n.name}” from ${n.game} didn’t match what it promised, so it wasn’t kept.`)
    if (n.kind === 'quiet') toast(`${n.game} won’t ask again until tomorrow.`)
  }
  const { notes, practice, ...rest } = view
  const text = JSON.stringify(rest)
  if (text === last) return
  last = text
  V = rest
  for (const id of putOff) if (!V.questions?.some((q) => q.id === id)) putOff.delete(id)
  draw()
}
window.carryfile.onChange(hear)
hear(await act('view'))
