---
id: P-0034
title: AI helpers that work for the player
layer: identity
phase: 3
status: open
difficulty: high
champion: unassigned
related: [P-0006, P-0007, P-0023, P-0032, P-0033]
last_reviewed: 2026-12-04
---

# P-0034: AI helpers that work for the player

**In one sentence:** as players collect accolades, items and sharing choices across many games, they'll want AI assistants to explain, sum up and set things up for them, and those helpers must act only for the player, safely, with any AI provider.

![A chat with an AI helper. The player asks what the horror game will see about them. The helper answers that it will see only their cowboy hat, and that their name, accolades and other games stay hidden. The player asks to use that for all their horror games, and the helper proposes a persona called Night Owl, a fresh start with the wardrobe only, with Save and Change buttons. A card lists starting rules: works for you, not the game; asks before changing anything; can't create accolades; treats game text as data, not orders; runs on your device when it can; any AI provider can plug in.](../docs/images/whole-you-ai-helper.svg)

## Why it matters

- **Control has to stay understandable.** Dozens of games, each with its own choices, are too many to manage by hand. Plain-language help keeps the control in [P-0033](P-0033-choosing-what-each-game-sees.md) real ([the whole you](../docs/the-whole-you.md)).
- **Players already use AI assistants.** A helper that can read their Carryfile, with permission, could answer "what does this game know about me?" in seconds.
- **The risks are new.** A helper that can see the whole player is a valuable target (T2, T3). Text from games can try to steer it (T9). And if every helper depends on one AI company, that company becomes a gatekeeper ([design principle 5](../docs/design-principles.md#5-no-single-company-in-the-critical-path-including-us)).

## What exists today

- **Connecting AI to tools.** The Model Context Protocol (MCP) is an open protocol that lets AI models use outside tools and data. In December 2025 the Linux Foundation formed the Agentic AI Foundation, with MCP as one of its founding projects ([Linux Foundation](https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation)).
- **Security guidance.** OWASP lists prompt injection as the first risk for applications built on large language models, including indirect injection through outside content such as files and websites. Its suggested defenses include least privilege, human approval for high-risk actions, and keeping outside content clearly separated ([OWASP](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)).
- **Law.** The EU's AI Act bans AI systems that use manipulative or deceptive techniques, or exploit people's vulnerabilities due to their age, disability or social or economic situation, to distort their behavior in ways that cause or are likely to cause significant harm (Article 5(1)(a) and (b)). Those bans have applied since 2 February 2025 (Article 113) ([EUR-Lex](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)).
- **In this project:** AI companions that travel between games are a separate research track ([P-0023](P-0023-traveling-ai-characters.md)). A helper is different: it works for the player outside the game, not as a character inside it.

## Constraints

- **It works for the player.** A helper is part of the holder role: software acting on the player's behalf ([layer model](../docs/layer-model.md#the-roles)).
- **Private by default** ([principle 6](../docs/design-principles.md#6-private-by-default)): nothing goes to an AI provider without the player's OK, and models that run on the device are preferred.
- **No single company** ([principle 5](../docs/design-principles.md#5-no-single-company-in-the-critical-path-including-us)): the standard says what a helper may see and do, not which model runs it.
- **Imported content is untrusted** ([principle 7](../docs/design-principles.md#7-imported-content-is-untrusted-input)).
- **Optional:** everything in the standard works without any AI.

## What "solved enough" looks like (Phase 3)

- [ ] For test players, a helper correctly answers "what does this game see about me?" from the player's settings
- [ ] A helper proposes sharing changes, and nothing changes until the player confirms
- [ ] Instructions planted in test accolades and bios don't change what a helper does
- [ ] The same helper interface works with at least two AI providers, one of them running on the device
- [ ] Text a helper writes, such as a draft bio, is labeled as the player's own and never shown as verified

## Candidate directions

### Option A: explain only

- **Gains:** low risk; useful at once; easy to test.
- **Costs:** the player still makes every change by hand.

### Option B: propose, then the player confirms

- **Gains:** real help with setup, with a person approving each change.
- **Costs:** players may confirm without reading.

### Option C: act within standing rules

The player sets rules such as "keep my horror games on a fresh start", and the helper applies them to new games.

- **Gains:** scales to many games.
- **Costs:** mistakes repeat at scale; harder to audit; needs limits and an easy undo.

### Option D: a standard helper interface

Carryfile apps offer a standard set of tools to any helper, for example as an MCP server, with tools that read kept apart from tools that change anything.

- **Gains:** any helper can plug in; permissions per tool; no lock-in.
- **Costs:** depends on an outside protocol ([principle 12](../docs/design-principles.md#12-build-upstream)); the interface itself must be secured and versioned.

### Option E: on the device only

- **Gains:** privacy; works offline.
- **Costs:** smaller models give weaker answers, and not every device can run one.

## Threats

Threat IDs refer to the [threat model](../docs/threat-model.md).

| Threat | How it shows up | Mitigations to explore |
|---|---|---|
| Harm that follows players (T1) | A helper on a shared device answers someone else's questions about the player | The helper opens only after the player unlocks their Carryfile app |
| Account takeover (T2) | Whoever controls the helper controls the player's sharing | Changes need the player's confirmation, with the same checks as sharing itself |
| Tracking and profiling (T3) | The helper's AI provider learns the whole player | Models on the device; send only what a question needs; show the player what was sent (P-0034-Q6) |
| Capture and shutdown (T7) | A helper tied to one AI company that stops offering it | A standard interface (Option D) and options that run on the device |
| Manipulation (T9) | Text in an accolade or a bio tells the helper to share everything | Imported text kept apart from instructions; read-only by default; confirmation for changes; injection tests |

## Works for every game?

- **Games:** they don't have to do anything, because helpers live on the player's side.
- **Children:** helpers suited to the player's age, settings for guardians, and no persuasive design ([P-0007](P-0007-age-and-eligibility.md)).
- **Connectivity:** models that run on the device, or no helper at all.
- **Language:** helpers can explain settings in the player's own language.

## Open questions

- **P-0034-Q1:** Which actions, if any, may a helper take without asking?
- **P-0034-Q2:** What should a standard helper interface offer, and could it be a profile of MCP?
- **P-0034-Q3:** How do we test helpers against instructions planted in imported text?
- **P-0034-Q4:** How should helpers work for children and their guardians?
- **P-0034-Q5:** Should a player's helper ever talk directly to a game's AI characters ([P-0032](P-0032-reacting-to-the-whole-player.md))?
- **P-0034-Q6:** How does a player see exactly what a helper sent to its AI provider?

## How to help

- Write twenty questions a player might ask a helper, with the right answers for a sample Carryfile.
- Draft injection tests: accolades and bios with hidden instructions in them.
- Sketch the read tools and change tools a Carryfile app could offer helpers.

## References

- Linux Foundation, [Agentic AI Foundation (2025)](https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation) · OWASP, [LLM01:2025 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) · [EU AI Act (EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)
- [The whole you](../docs/the-whole-you.md)
