// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Keeps the player's file encrypted on disk, and makes and opens backups.
// A random data key encrypts the file (AES-256-GCM). A lock protects the data key: the computer's own key store,
// or a passphrase (scrypt). A backup is the same thing, always locked with a passphrase.

import { createCipheriv, createDecipheriv, randomBytes, randomInt, scrypt } from 'node:crypto'
import { copyFile, open, readFile, rename } from 'node:fs/promises'
import { promisify } from 'node:util'

const COST = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 2 ** 20 } // 128 MB and a moment of work for every guess
const b64 = (b) => Buffer.from(b).toString('base64')
const raw = (s) => Buffer.from(s, 'base64')
const stretch = (phrase, salt) => promisify(scrypt)(phrase.normalize('NFKC').trim(), salt, 32, COST)

/** `code` is wrong-passphrase, no-key (the key store can't open it), damaged, not-ours or too-new. */
export class VaultError extends Error { constructor(code) { super(code); this.name = 'VaultError'; this.code = code } }

function seal(key, bytes) {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', key, iv)
  return { iv: b64(iv), data: b64(Buffer.concat([c.update(bytes), c.final()])), tag: b64(c.getAuthTag()) }
}
function unseal(key, { iv, data, tag }, code) {
  try {
    const d = createDecipheriv('aes-256-gcm', key, raw(iv), { authTagLength: 16 })
    d.setAuthTag(raw(tag))
    return Buffer.concat([d.update(raw(data)), d.final()])
  } catch { throw new VaultError(code) }
}

export const passphraseLock = async (phrase, dataKey) => {
  const salt = randomBytes(16)
  return { by: 'passphrase', kdf: 'scrypt', salt: b64(salt), key: seal(await stretch(phrase, salt), dataKey) }
}
/** `store` is the computer's key store: { wrap(text) -> bytes, unwrap(bytes) -> { text, stale } }. Stale means: wrap it again. */
export const systemLock = async (store, dataKey) => ({ by: 'system', key: b64(await store.wrap(b64(dataKey))) })

async function openLock(lock, { store, phrase }) {
  if (lock?.by === 'system') {
    try {
      const { text, stale } = await store.unwrap(raw(lock.key))
      return { dataKey: raw(text), stale }
    } catch { throw new VaultError('no-key') }
  }
  if (lock?.by !== 'passphrase' || lock.kdf !== 'scrypt') throw new VaultError('too-new')
  if (typeof phrase !== 'string') throw new VaultError('wrong-passphrase')
  return { dataKey: unseal(await stretch(phrase, raw(lock.salt)), lock.key, 'wrong-passphrase') }
}

const KINDS = { vault: 'carryfile_vault', backup: 'carryfile_backup' }
const pack = (kind, lock, dataKey, state) => JSON.stringify({ [KINDS[kind]]: 0, note: 'A Carryfile, encrypted. Open it with a Carryfile app.', lock, ...seal(dataKey, Buffer.from(JSON.stringify(state))) }, null, 1)

/** Which lock a file has, without opening it: system or passphrase. */
export function readEnvelope(text, kind) {
  let f
  try { f = JSON.parse(text) } catch { throw new VaultError(kind === 'vault' ? 'damaged' : 'not-ours') }
  if (!f || typeof f !== 'object' || !(KINDS[kind] in f)) throw new VaultError('not-ours')
  if (f[KINDS[kind]] !== 0) throw new VaultError('too-new')
  return f
}
async function unpack(f, unlock) {
  const { dataKey, stale } = await openLock(f.lock, unlock)
  const state = JSON.parse(unseal(dataKey, f, 'damaged').toString('utf8'))
  if (state?.carryfile !== 0) throw new VaultError('too-new')
  return { state, dataKey, stale }
}

/** Write next to the file, flush it to the disk, then swap. A power cut leaves the old file or the new one, never half. */
async function writeSafely(file, text) {
  const f = await open(`${file}.new`, 'w', 0o600)
  try { await f.writeFile(text); await f.sync() } finally { await f.close() }
  await rename(`${file}.new`, file)
}

/** The app's own file. `save(state)` calls wait for each other, and only the newest one is written. */
export function vaultAt(file, dataKey, lock) {
  let next = null
  let running = null
  const run = async () => { while (next) { const s = next; next = null; await writeSafely(file, pack('vault', lock, dataKey, s)) } running = null }
  return { lock: lock.by, save: (state) => { next = state; running ??= run().catch((e) => { running = null; throw e }); return running } }
}

export async function createVault(file, { store, phrase }) {
  const dataKey = randomBytes(32)
  return vaultAt(file, dataKey, store ? await systemLock(store, dataKey) : await passphraseLock(phrase, dataKey))
}

export async function openVault(file, unlock) {
  const f = readEnvelope(await readFile(file, 'utf8'), 'vault')
  const { state, dataKey, stale } = await unpack(f, unlock)
  await copyFile(file, `${file}.last-good`) // the newest copy that is known to open
  return { state, vault: vaultAt(file, dataKey, stale ? await systemLock(unlock.store, dataKey) : f.lock) }
}

// ---------------------------------------------------------------- backups

/** Links to games stay on one computer, so a backup leaves them out. The player's ID in each game stays the same. */
export async function makeBackup(state, phrase) {
  const { games, settings, nos, ...rest } = structuredClone(state)
  for (const g of Object.values(games)) { g.token = null; g.share = {}; g.keep = 'ask' }
  const dataKey = randomBytes(32)
  return pack('backup', await passphraseLock(phrase, dataKey), dataKey, { ...rest, games })
}
export const openBackup = async (text, phrase) => (await unpack(readEnvelope(text, 'backup'), { phrase })).state

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789' // no i, l, o, 0 or 1
/** A passphrase to write down: 20 characters in groups of 4, about 99 bits. */
export const newPassphrase = () => Array.from({ length: 5 }, () => Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('')).join('-')
