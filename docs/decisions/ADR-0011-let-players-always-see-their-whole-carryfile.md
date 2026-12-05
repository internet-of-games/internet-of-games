---
id: ADR-0011
title: Let players see their whole Carryfile at any time, outside any game
status: accepted
date: 2026-12-04
problems: [P-0024, P-0026, P-0033]
topics: [privacy, player-control, durability]
supersedes: []
superseded_by: null
---

# ADR-0011: Let players see their whole Carryfile at any time, outside any game

## Context

Players will carry accolades, cosmetics, preferences and links to accounts from many games. They'll also choose, game by game, what each game may see: none, some or all of their other games ([P-0033](../../problems/P-0033-choosing-what-each-game-sees.md), [the whole you](../the-whole-you.md)). Many players will want to be a different person in different worlds, so most games will see only part of the picture. That raises a question someone has to answer: where does the player see all of it?

If the only places to look are inside games, the player sees fragments, and each game decides what to show. If the only place is one company's website or app, the view disappears when that service does. When the Xbox Avatar Editor app closed, players lost access to the avatar items they had bought there ([prior art](../prior-art.md#xbox-avatar-items)). Two design principles point the other way: players hold their own files ([principle 1](../design-principles.md#1-file-first-service-optional)), and no single company sits in the critical path ([principle 5](../design-principles.md#5-no-single-company-in-the-critical-path-including-us)).

This decision aims to make sure players can always see everything their Carryfile holds, and what each game was shown, whichever games and services still exist.

## Decision

We will require every Carryfile app to give the player a whole-you view: one place, outside any game, that shows everything the player's Carryfile holds and what each game was shown, and that works at any time from the player's own files.

- **Everything:** identity and linked accounts, appearance and wardrobe, claims and accolades, preferences, personas and sharing choices.
- **What each game was shown:** the Carryfile app keeps a sharing record of what it presented to each game, and when.
- **At any time:** offline, without signing in to this project or any company, and after the games or services involved have shut down.
- **Private:** only the player, or someone the player authorizes, such as a guardian, can open it. Opening it shares nothing with anyone.
- **Nothing extra for games:** games don't have to show it. It belongs to the player's side.

## Consequences

- **Easier:** players can make informed choices about what to share; the view survives shutdowns; and it fits the spirit of data-access rights such as the GDPR's right of access (Article 15, [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2016/679/oj)) for the part of a player's data the player already holds.
- **Harder:** Carryfile apps must keep and protect a sharing record, which is sensitive in itself because it lists the games a player shared with. Conformance tests for Carryfile apps need a whole-you check ([P-0026](../../problems/P-0026-conformance-and-interop-testing.md)).
- **A limit:** the view shows what the player's own apps sent. It can't show what games kept on their own servers.
- **New questions,** now in P-0033: where the sharing record lives and in what format (P-0033-Q4), how to show what a game may still remember (P-0033-Q5), and who else may open the view (P-0033-Q6).

## Universality and safety

- **Every kind of game:** games do no extra work. Offline and single-player games are covered, because the view reads the player's own files. Players on consoles and TVs need a Carryfile app on a device they control, such as a phone ([P-0030](../../problems/P-0030-built-for-every-game.md)).
- **T1, harm that follows players:** someone who picks up the player's device could see everything, so the view needs the device lock or a passkey.
- **T2, account takeover:** a thief who takes over the keys sees the whole picture, so the view is protected like the Carryfile itself ([P-0005](../../problems/P-0005-key-recovery.md)).
- **T3, tracking and profiling:** the sharing record is a profile, so it stays on the player's devices, encrypted, and isn't sent to games or services by default.
- **T7, capture and shutdown:** no service sits in the path, so no company can switch the view off ([threat model](../threat-model.md)).
