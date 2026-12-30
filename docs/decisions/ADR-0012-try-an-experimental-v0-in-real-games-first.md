---
id: ADR-0012
title: Try an experimental v0 in real games before writing the specification
status: accepted
date: 2026-12-30
problems: [P-0013, P-0025, P-0026]
topics: [process, prototypes, phase-1]
supersedes: []
superseded_by: null
---

# ADR-0012: Try an experimental v0 in real games before writing the specification

## Context

Phase 1's deliverables start with formats and end with two games ([roadmap](../../ROADMAP.md#phase-1-same-character-two-games)). Several choices those formats depend on are still open: the identifier, the credential format, the rules for foreign claims, the avatar baseline and the IP policy for specification text ([P-0001](../../problems/P-0001-neutral-governance-and-ip.md)). Our spikes recommend answers to some of them, but every spike says the same thing under its limitations: nobody has built it yet.

Meanwhile a real game is ready to try it. Ballpark Empire, a baseball management game by this project's founder, is built with Electron and Babylon.js and isn't released yet. A second game will follow on a different engine, with characters that aren't human. Real games ask questions documents don't.

This decision aims to learn from working games before we ask anyone to follow a specification.

## Options

- **Specification first.** Clean, but it would settle open questions on paper evidence.
- **Demo games only.** Quick, but a demo made to show a format never pushes back on it.
- **An experimental version in real games, then the specification.** Real pressure early, at the price of throwing some of it away.

## Decision

We will build an experimental version 0 of the formats, with a small library for each of two engines, and try it in real games before writing any normative specification text.

- It lives in [v0/](../../v0/README.md), in this repository ([ADR-0007](ADR-0007-one-repository-until-there-is-code.md)).
- Every page of it says that it's experimental, that it can change, and that version 1 won't read its files.
- It uses what our spikes recommend for Phase 1: a separate `did:key` with a P-256 key for each game ([identifiers](../spikes/2026-11-24-identifier-methods.md)), SD-JWT credentials signed with ES256 ([credentials](../spikes/2026-11-24-credential-formats.md)) and fixed-shape rules ([interpretation](../spikes/2026-11-24-claim-interpretation-rules.md)). Using them here doesn't decide them. Each open question stays open until its own decision record.
- Both libraries must judge the shared test files in `v0/vectors/` the same way.
- What the games teach us goes back into the problem docs.

## Consequences

- **Easier:** open questions meet evidence, and developers have something to try and criticize.
- **Harder:** early games will have to change when the specification arrives, and we have to keep saying that v0 isn't one.
- **A gap to be honest about:** the first two games have the same founder. That tests the formats, but not whether strangers can follow our documents, so it doesn't meet the Phase 1 criterion of two games built by different people. We still need an outside team ([problem statement](../problem-statement.md#what-success-looks-like-for-phase-1)).
- **A conflict of interest to disclose:** the founder makes the first game. It's listed in [MAINTAINERS.md](../../MAINTAINERS.md), and the game gets no say here that others don't.

## Universality and safety

- **Every kind of game** ([P-0030](../../problems/P-0030-built-for-every-game.md)): v0 needs no server, no accounts and no human characters. It doesn't cover phones, consoles or web games yet, and says so.
- **T4, forged claims:** keys inside installed games can be taken out, so v0 marks their claims `device-signed` and games give only small things for them.
- **T3, tracking:** each game sees a different player ID and a different copy of every claim.
- **T5, harmful content:** v0 carries no 3D files. Text and portraits are cleaned and size-limited ([threat model](../threat-model.md)).
