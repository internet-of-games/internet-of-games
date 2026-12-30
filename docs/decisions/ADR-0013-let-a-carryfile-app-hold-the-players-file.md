---
id: ADR-0013
title: Let a Carryfile app on the player's device hold their file and talk to games
status: accepted
date: 2026-12-30
problems: [P-0004, P-0025, P-0033]
topics: [privacy, player-control, phase-1]
supersedes: []
superseded_by: null
---

# ADR-0013: Let a Carryfile app on the player's device hold their file and talk to games

## Context

A game installed on a computer needs a way to find the player's Carryfile, ask to see part of it and offer something new for it. Players need a place outside every game that shows all they carry and what each game was shown ([ADR-0011](ADR-0011-let-players-always-see-their-whole-carryfile.md)), and simple controls for what each game sees ([P-0033](../../problems/P-0033-choosing-what-each-game-sees.md)). Somebody also has to hold the player's keys, and it can't be the games.

This decision aims to put the player's file, keys and choices in one place that belongs to the player.

## Options

- **A file that every game opens itself.** Nothing to install. But every game would see everything, hold the keys and build its own consent screens.
- **A hosted service.** The smoothest for players, but it puts a company in the middle, which our principles rule out ([principle 5](../design-principles.md#5-no-single-company-in-the-critical-path-including-us)).
- **An app on the player's own device.** One place for keys and choices, and games see only what the player shows them. The cost is one more thing to install.

## Decision

We will let a Carryfile app on the player's device hold their Carryfile and their keys, and have installed games talk to it locally, with the player approving in the app.

- **Games never see the whole file.** They receive a card, made for that game and that moment.
- **The player answers in the app,** not in the game, so a game can't press the button for them.
- **No network:** in v0, games reach the app on the same computer only ([how](../../v0/formats.md#carryfile-link-how-a-game-talks-to-the-players-app)).
- **Anyone can make a Carryfile app.** The link is documented, the player's file can be exported, and no game may insist on a particular app.
- **Games work fully without one.** A player who never installs an app misses no part of any game.

## Consequences

- **Easier:** consent looks the same in every game, games never handle long-term keys, and the whole-you view has a natural home.
- **Harder:** players have to install something, so the app must be worth having for its own sake. Phones, consoles and web games need another way to reach it.
- **New questions,** now in [P-0025](../../problems/P-0025-developer-adoption-cost.md#open-questions): how games reach the app where a local connection isn't possible (P-0025-Q5), and how a game and an app can be sure of each other on one computer (P-0025-Q6).

## Universality and safety

- **Every kind of game:** offline and single-player games are covered. Consoles, phones and web games aren't in v0 ([P-0030](../../problems/P-0030-built-for-every-game.md)).
- **T2, impersonation:** another program on the same computer can pretend to be a game or an app. A code shown in both places and the player's approval reduce that risk, and don't remove it.
- **T3, tracking:** websites are refused, so a page can't probe for the app or read from it.
- **T7, capture:** the link is open and the file is exportable, so no app can hold players hostage ([threat model](../threat-model.md)).
