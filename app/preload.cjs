// Copyright 2026 The Internet of Games contributors
// SPDX-License-Identifier: Apache-2.0
//
// The only door between the page and the app: ask for something to be done, and hear when something changed.
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('carryfile', {
  do: (what, args) => ipcRenderer.invoke('do', what, args),
  onChange: (hear) => { ipcRenderer.on('changed', (_event, view) => hear(view)) },
})
