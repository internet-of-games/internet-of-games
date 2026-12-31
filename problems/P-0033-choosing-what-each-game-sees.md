---
id: P-0033
title: Choosing what each game sees, and seeing all of it yourself
layer: identity
phase: 1
status: open
difficulty: high
champion: unassigned
related: [P-0003, P-0006, P-0007, P-0013, P-0024, P-0028, P-0031, P-0032, P-0034]
last_reviewed: 2026-12-31
---

# P-0033: Choosing what each game sees, and seeing all of it yourself

**In one sentence:** players need simple controls to decide, game by game, which of their games, items and details each game may see, and a place outside every game where they can always see everything they carry and what each game was shown.

![A sharing board. Down the left are the player's five games: a military shooter, a racing game, a western, a puzzle game and a city builder. Across the top are three games they visit. The farming game sees two of the five, rounded, and only the game sees them. The horror game gets a fresh start and sees none. The party game sees all five, and other players see them too. On the right, saved choices become personas: Commander, Cozy farmer and Fresh start.](../docs/images/whole-you-sharing.svg)

## Why it matters

- **Players want different selves in different worlds.** One player wants to be the same commander everywhere. Another wants to be a stranger in a horror game. Without fine-grained control, players either share nothing or share too much ([the whole you](../docs/the-whole-you.md)).
- **The choices multiply.** Picking one credential at a time works for two games. By the tenth game, with accolades, cosmetics and preferences from each, players need presets and reusable personas.
- **Consent has to be understood.** Under the GDPR, consent has to be freely given, specific, informed and unambiguous (Article 4(11), [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2016/679/oj)). Prompts that players don't understand make that hard to achieve.
- **You can't choose well what you can't see.** Each game sees only part of the player. Only the player can see the whole, and that view mustn't depend on any game or company staying around ([ADR-0011](../docs/decisions/ADR-0011-let-players-always-see-their-whole-carryfile.md)).

## What exists today

- **Hiding one game at a time.** Steam lets players mark a game as private. That hides their ownership, play time and activity in it from everyone else, while the player still sees it in their own library ([Steam Support](https://help.steampowered.com/en/faqs/view/1150-C06F-4D62-4966)).
- **A different profile in each community.** Discord's paid Nitro tier lets members set a different avatar, bio and more for each server they're in, and anything they don't change follows their main profile ([Discord](https://discord.com/blog/how-to-customize-your-discord-profile)).
- **Several versions of a history.** The Dragon Age Keep stored several playthroughs, and players picked one to start the next game from ([EA, archived](https://web.archive.org/web/20241217194041/https://www.ea.com/en-gb/news/dragon-age-keep-explained); [PC Gamer](https://www.pcgamer.com/dragon-age-keep-is-delayed-as-well-closed-beta-extended-as-a-result/), reported).
- **One view across platforms.** GOG GALAXY combines a player's achievements, play time and owned games from several platforms ([GOG](https://www.gog.com/galaxy)).
- **Asking for specific credentials.** OpenID for Verifiable Presentations 1.0 lets a verifier ask for particular credentials and claims. It leaves the wallet's screens open, but expects the wallet to let the user choose when several credentials could answer a request ([OpenID4VP 1.0, section 6](https://openid.net/specs/openid-4-verifiable-presentations-1_0.html#name-digital-credentials-query-l)).
- **Records of consent.** ISO/IEC TS 27560:2023 defines an open, extensible structure for recording a person's consent to the processing of their personal data, including consent receipts ([ISO](https://www.iso.org/standard/80392.html)).
- **In this project:** two privacy modes per game, public persona and private ([P-0006](P-0006-privacy-unlinkability.md)), and the open question of several characters in one Carryfile ([OQ-7](../docs/open-questions.md#scope)).

## Constraints

- **Private by default** ([design principle 6](../docs/design-principles.md#6-private-by-default)): a game the player hasn't chosen for sees nothing.
- **File-first** ([principle 1](../docs/design-principles.md#1-file-first-service-optional)), with **no single company in the critical path** ([principle 5](../docs/design-principles.md#5-no-single-company-in-the-critical-path-including-us)): the choices and the whole-you view live with the player.
- **The receiving game decides** what it accepts ([principle 3](../docs/design-principles.md#3-the-receiving-game-decides)), but only the player decides what it gets.
- **Children:** guardians may need to see and set a child's choices ([P-0007](P-0007-age-and-eligibility.md), [OQ-9](../docs/open-questions.md#people-and-safety)).
- **Built for every game** ([principle 13](../docs/design-principles.md#13-built-for-every-game)): games only ask, and the player's Carryfile app does the rest.

## What "solved enough" looks like (Phase 1)

- [ ] For each demo game, the player can choose which of their other games' claims it may see: none, some or all
- [ ] Each demo game works fully when the player shares nothing
- [ ] A whole-you view, separate from both games, shows everything the Carryfile holds and what each game was shown, and works offline from the player's files
- [ ] After the player changes a choice, the game's next request follows it, and the view says what the game may still remember

## Candidate directions

### Option A: ask every time

The Carryfile app shows a consent screen whenever a game asks for something.

- **Gains:** explicit and simple; matches how OpenID4VP requests work.
- **Costs:** players tire of prompts and click yes; hard to see the big picture.

### Option B: settings for each game

For each game, the player sets which of their games it hears about, which kinds of things, how much detail, and whether other players see them too.

- **Gains:** set once; easy to review in the whole-you view; matches how players think ("this game gets 2 of my 5 games").
- **Costs:** more settings; defaults matter a lot; a game the player hasn't seen before still needs a default.

### Option C: personas

The player saves sets of choices, such as "commander" or "fresh start", and picks one for each game. Each persona could have its own identifier ([P-0003](P-0003-player-identifier.md)).

- **Gains:** scales to many games; personas with separate identifiers are harder to link ([P-0006](P-0006-privacy-unlinkability.md)).
- **Costs:** behavior can still link personas (T3); more to explain; a player might use two personas in one game by mistake.

### Option D: presets

A few levels, such as a fresh start, just these games, or everything.

- **Gains:** one decision; good defaults.
- **Costs:** coarse; "everything" overshares.

### Option E: an AI helper sets it up

The player says what they want in plain words, and a helper proposes the settings ([P-0034](P-0034-ai-helpers-for-players.md)).

- **Gains:** plain language; can explain the consequences of a choice.
- **Costs:** mistakes, manipulation and privacy risks, which P-0034 covers.

### Where the sharing record lives

The whole-you view needs a record of what each game was shown ([ADR-0011](../docs/decisions/ADR-0011-let-players-always-see-their-whole-carryfile.md)). It could live:

- **inside the Carryfile,** so it travels between apps, though it grows and holds sensitive history
- **inside the Carryfile app,** which is simpler, but the record is lost when the player switches apps
- **in an exportable standard format,** perhaps built on ISO/IEC TS 27560 consent records, which moves between apps but needs a profile

## Threats

Threat IDs refer to the [threat model](../docs/threat-model.md).

| Threat | How it shows up | Mitigations to explore |
|---|---|---|
| Harm that follows players (T1) | Someone using the player's device opens the whole-you view | The view needs the device lock or a passkey to open ([P-0005](P-0005-key-recovery.md)) |
| Account takeover (T2) | A thief sees everything, then shares it all | The view is protected by the Carryfile's own keys, and changes to sharing need the same checks as sharing itself |
| Tracking and profiling (T3) | Personas linked by behavior; the sharing record is itself a profile | Separate identifiers per persona; the record stays on the player's devices, encrypted, and is never sent to games |
| Capture and shutdown (T7) | The whole-you view depends on a hosted service that closes | The view works from the player's own files, in any Carryfile app ([ADR-0011](../docs/decisions/ADR-0011-let-players-always-see-their-whole-carryfile.md)) |
| Manipulation (T9) | A game's screens push players toward sharing everything | Choices are made in the player's Carryfile app, not in the game's screens. Regulators act on interface tricks: the U.S. FTC alleged that Epic Games used them to lead Fortnite players into unwanted purchases, and Epic agreed in 2022 to pay $245 million in refunds ([FTC](https://www.ftc.gov/news-events/news/press-releases/2022/12/fortnite-video-game-maker-epic-games-pay-more-half-billion-dollars-over-ftc-allegations)) |

## Works for every game?

- **Size:** games do little. They ask for what they want and accept what comes back, and the controls live in the Carryfile app ([principle 11](../docs/design-principles.md#11-integration-in-a-day)).
- **Connectivity:** offline and single-player games read the player's file, so the choices apply when the file is read. The whole-you view works offline.
- **Rating:** guardians can manage a child's choices (P-0007-Q2).
- **Platform:** on consoles and TVs, the Carryfile app can run on a phone, and the game can ask through a QR code or a deep link, as [P-0013](P-0013-portable-claims.md) already plans for claims.
- **Genre:** social and competitive games need the "other players see it" choice most.

## Open questions

- **P-0033-Q1:** What should a game the player hasn't seen before get by default: nothing, a prompt or a preset? (See P-0006-Q1.)
- **P-0033-Q2:** Should each persona have its own identifier, or should one identifier show different views? (See OQ-7 and P-0003.)
- **P-0033-Q3:** May a game require a claim before someone can play? Age checks are one legitimate case ([P-0007](P-0007-age-and-eligibility.md)).
- **P-0033-Q4:** Where should the sharing record live, and in what format, so it survives switching apps?
- **P-0033-Q5:** How should the whole-you view explain what a game may still remember after a choice changes?
- **P-0033-Q6:** Who else may open a player's whole-you view, such as a guardian, and how?
- **P-0033-Q7:** How do we stop games from steering players toward sharing everything?
- **P-0033-Q8:** Should every game separate "what the game sees" from "what other players see"? (See P-0032-Q7.)
- **P-0033-Q9:** May a player show part of their look, for example only their two colors to a game with no people in it?

## Champion brief

- **First deliverable:** paper prototypes of the settings for one game and of the whole-you view, tested with five players who aren't developers.
- **Decisions you'd drive:** the default for new games (P-0033-Q1), personas and identifiers (P-0033-Q2), and the sharing record (P-0033-Q4).
- **Helpful background:** interaction design, privacy engineering and consent management.
- **Commitment:** a few hours a week, until a proposal is ready for public review.

## How to help

- Sketch the settings for one game, and the whole-you view, on paper or in a design tool.
- List what a sharing record must hold, and compare it with ISO/IEC TS 27560.
- Collect public examples of clear and confusing consent screens in games.

## Decisions so far

- [ADR-0011](../docs/decisions/ADR-0011-let-players-always-see-their-whole-carryfile.md): players can always see their whole Carryfile, and what each game was shown, outside any game.
- [ADR-0013](../docs/decisions/ADR-0013-let-a-carryfile-app-hold-the-players-file.md): a Carryfile app on the player's device holds the file, asks for each game's permission and shows the whole-you view.
- [ADR-0014](../docs/decisions/ADR-0014-build-the-first-carryfile-app-with-electron.md): the first app, built with Electron, tries option A with option B behind it: it asks each time, until the player sets a choice for that game.

## References

- Valve, [Steam private games](https://help.steampowered.com/en/faqs/view/1150-C06F-4D62-4966) · Discord, [per-server profiles](https://discord.com/blog/how-to-customize-your-discord-profile) · GOG, [GOG GALAXY](https://www.gog.com/galaxy)
- [OpenID4VP 1.0](https://openid.net/specs/openid-4-verifiable-presentations-1_0.html) · ISO, [ISO/IEC TS 27560:2023](https://www.iso.org/standard/80392.html) · [GDPR (EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2016/679/oj) · FTC, [Epic Games settlements (2022)](https://www.ftc.gov/news-events/news/press-releases/2022/12/fortnite-video-game-maker-epic-games-pay-more-half-billion-dollars-over-ftc-allegations)
- [The whole you](../docs/the-whole-you.md)
