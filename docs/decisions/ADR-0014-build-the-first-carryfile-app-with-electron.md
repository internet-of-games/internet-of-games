---
id: ADR-0014
title: Build the first Carryfile app with Electron and plain JavaScript
status: accepted
date: 2026-12-31
problems: [P-0025, P-0033]
topics: [player-control, privacy, phase-1]
supersedes: []
superseded_by: null
---

# ADR-0014: Build the first Carryfile app with Electron and plain JavaScript

## Context

[ADR-0013](ADR-0013-let-a-carryfile-app-hold-the-players-file.md) puts the player's file, keys and choices in an app on their own device. Until now there was only a practice app for the terminal, which no player would use. The first real app has to run on the desktops where the first games run, keep keys safely, and stay small enough for a stranger to check.

This decision aims to get a trustworthy app into players' hands soon, without tying the formats to one technology.

## Options

- **Electron with plain JavaScript.** It runs our JavaScript library as it is, and offers the system's key store on Windows, macOS and Linux ([safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage)). The cost is size: about 270 MB on disk, and a browser engine that needs regular security updates.
- **Tauri.** Much smaller, because it uses the system's own web view. We'd have to write the link and the encryption again in Rust, and test the pages against a different browser engine on each system.
- **A web page.** Nothing to install, but it can't listen for games, and clearing the browser's data would delete the player's file.
- **An app made in Godot.** One of our two engines, with our library in place, but accessible text-heavy screens and the system's key stores would be our own work.

## Decision

We will build the first Carryfile app with Electron and plain JavaScript, in this repository's `app/` folder, with no other libraries inside the app.

- **It shares its code with the practice app:** both answer games through the same file, `v0/js/link-server.mjs`, and pass the same tests.
- **It's one app, not the app.** The formats and the link stay documented, and anyone can make another ([ADR-0013](ADR-0013-let-a-carryfile-app-hold-the-players-file.md)).

## Consequences

- **Easier:** one language from the library to the screen, and less code to check.
- **Harder:** a large download, and a promise to follow Electron's security releases. If size turns out to put players off, we'd look at Tauri again.
- **New questions:** how an app gets fresh signed copies when they run out ([P-0025-Q7](../../problems/P-0025-developer-adoption-cost.md#open-questions)), and whether a player can share part of a look ([P-0033-Q9](../../problems/P-0033-choosing-what-each-game-sees.md#open-questions)).

## Universality and safety

- **Every kind of game:** the app works offline and asks nothing of a game beyond the v0 link. Phones and consoles need another app ([P-0030](../../problems/P-0030-built-for-every-game.md)).
- **T2, account takeover:** keys are encrypted with the system's key store, or with a passphrase where there isn't one. Another program running as the same person can still pretend to be a game.
- **T3, tracking:** the app makes no network connections of its own, and a test checks that. The sharing record stays in the encrypted file.
- **T7, capture and shutdown:** the player's backup opens without any service ([threat model](../threat-model.md)).
