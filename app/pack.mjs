// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// Builds the app into dist/: node pack.mjs [linux|win32|darwin] [x64|arm64]. It publishes nothing.
import { FuseV1Options, FuseVersion, flipFuses } from '@electron/fuses'
import { packager } from '@electron/packager'
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const [platform = process.platform, arch = process.arch] = process.argv.slice(2)
const me = JSON.parse(await readFile(here('package.json'), 'utf8'))
const stage = here('dist/stage')

// The app uses the v0 library from the folder next to it, so both go in, in the same places.
await rm(stage, { recursive: true, force: true })
await mkdir(join(stage, 'v0/js'), { recursive: true })
for (const f of ['main.mjs', 'preload.cjs', 'icon.png', 'core', 'ui']) await cp(here(f), join(stage, 'app', f), { recursive: true })
for (const f of ['carryfile.mjs', 'link.mjs', 'link-server.mjs']) await cp(here(`../v0/js/${f}`), join(stage, 'v0/js', f))
for (const f of ['LICENSE', 'NOTICE']) await cp(here(`../${f}`), join(stage, f))
await writeFile(join(stage, 'package.json'), JSON.stringify({ name: me.name, productName: me.productName, version: me.version, description: me.description, author: me.author, license: me.license, type: 'module', main: 'app/main.mjs', desktopName: 'carryfile.desktop' }))

const [folder] = await packager({ dir: stage, out: here('dist'), name: me.productName, executableName: platform === 'linux' ? 'carryfile' : undefined, platform, arch, electronVersion: me.devDependencies.electron, asar: true, overwrite: true, icon: here('icon'), prune: false, quiet: true })
const program = { linux: 'carryfile', win32: 'Carryfile.exe', darwin: 'Carryfile.app' }[platform]

// Switches that are built into the program, so nobody can turn them back on from outside.
await flipFuses(join(folder, program), {
  version: FuseVersion.V1,
  strictlyRequireAllFuses: true,
  resetAdHocDarwinSignature: platform === 'darwin' && arch === 'arm64',
  [FuseV1Options.RunAsNode]: false,
  [FuseV1Options.EnableCookieEncryption]: false, // the app has no cookies
  [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
  [FuseV1Options.EnableNodeCliInspectArguments]: false,
  [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true, // Windows and macOS
  [FuseV1Options.OnlyLoadAppFromAsar]: true,
  [FuseV1Options.LoadBrowserProcessSpecificV8Snapshot]: false,
  [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
  [FuseV1Options.WasmTrapHandlers]: true,
})
await rm(stage, { recursive: true })
console.log(folder)
