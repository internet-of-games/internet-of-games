---
id: P-0032
title: Bios, titles and dialogue that react to the whole player
layer: history
phase: 2
status: open
difficulty: high
champion: unassigned
related: [P-0006, P-0007, P-0012, P-0013, P-0014, P-0016, P-0023, P-0031, P-0033, P-0034]
last_reviewed: 2026-12-04
---

# P-0032: Bios, titles and dialogue that react to the whole player

**In one sentence:** when a player shares accolades from several games, the receiving game needs a cheap, safe way to turn that mix into a bio line, a title or a line of dialogue in its own style, without learning more than the player chose to share.

![The same innkeeper greets three players. The first shared nothing and hears "Welcome, traveler! First time in town?" The second shared a leader tag from a military game and hears "You've got a commander's eyes. Lead the harvest crew?" The third shared builder and speed tags and hears "Quick hands and a builder's eye? The bridge needs you." Words change, not power, and sharing nothing is fine.](../docs/images/whole-you-reactions.svg)

## Why it matters

- **Players want to be recognized for who they are.** Someone who has led 50 winning squads in a military simulation is still a leader when they visit a farming game. The [vision](../VISION.md#4-why-ai-matters) wants worlds that respond to what players actually do, and [the whole you](../docs/the-whole-you.md) tells that story in plain words.
- **One claim at a time doesn't scale.** [P-0014](P-0014-claim-interpretation.md) maps one claim from a known issuer to one local effect. With thousands of issuers, a receiving game can't write a rule for each one, and its characters need to react to the mix.
- **Done badly, it hurts players.** A game that seems to know too much is creepy, and imported power is unfair. Characters that mock a low rank, or announce a player's accolades to strangers, cause real harm.

## What exists today

- **Inside one series.** For Dragon Age: Inquisition, BioWare's Dragon Age Keep let players rebuild more than 300 choices from the earlier games on a website and carry that history into the new game ([EA, archived](https://web.archive.org/web/20241217194041/https://www.ea.com/en-gb/news/dragon-age-keep-explained)). The next game, Dragon Age: The Veilguard, didn't use the Keep. Its developers said they wanted players to make choices the new game could actually reflect ([PCGamesN](https://www.pcgamesn.com/dragon-age-the-veilguard/dragon-age-keep-choices), reported). More in [prior art](../docs/prior-art.md#dragon-age-keep).
- **Rules for one claim.** Our [spike on interpretation rules](../docs/spikes/2026-11-24-claim-interpretation-rules.md) sketches fixed-shape rules whose effects include titles and lines of dialogue.
- **Keywords on achievements.** Open Badges 3.0 gives each achievement an optional `tag` field for short, searchable keywords ([1EdTech](https://www.imsglobal.org/spec/ob/v3p0)). There's no shared list of tags for games.
- **AI characters.** In March 2024 Ubisoft showed NEO NPCs, a prototype of characters that hold unscripted conversations with players. Its narrative team wrote each character's personality and backstory ([Ubisoft](https://staticctf.ubisoft.com/8aefmxkxpxwl/Mw2s4KjssknqHHh1VIf8V/720296810ecc3deae51778a219732c7f/PRESS_RELEASE_GDC_UbisoftUnveilsNEONPC_190324.pdf)).

## Constraints

- **The receiving game decides** what an accolade means, if anything ([design principle 3](../docs/design-principles.md#3-the-receiving-game-decides)).
- **Claims, not state:** reactions change words, looks and options, not gameplay power ([principle 2](../docs/design-principles.md#2-claims-not-state), [P-0014](P-0014-claim-interpretation.md)).
- **Only what was shared:** a game reacts to what the player chose to show it ([P-0033](P-0033-choosing-what-each-game-sees.md)), and doesn't infer the rest ([principle 6](../docs/design-principles.md#6-private-by-default)).
- **Imported text is untrusted:** accolade names, descriptions and bios are data. They're never run as code, and never given to an AI model as instructions ([principle 7](../docs/design-principles.md#7-imported-content-is-untrusted-input)).
- **Works without AI,** offline and in any language ([principle 13](../docs/design-principles.md#13-built-for-every-game)).

## What "solved enough" looks like (Phase 2)

- [ ] A demo game shows a bio line or title built from accolades issued by two different games
- [ ] One character greets three test players differently, based only on what each shared, and greets a player who shared nothing as warmly as any new player
- [ ] A draft list of shared tags, tried by games in at least three genres
- [ ] A guide to fair reactions that covers mocking, announcing accolades to other players, and using them to sell
- [ ] Reactions work offline and in at least two languages

## Candidate directions

### Option A: rules for specific issuers

The receiving game writes a rule for each accolade it knows, extending the format in [P-0014](P-0014-claim-interpretation.md).

- **Gains:** exact; easy to review; needs no shared vocabulary.
- **Costs:** a game has to know every other game; combinations multiply; small games can't keep up.

### Option B: shared tags

Each accolade carries a few plain keywords from a shared list, such as *leader*, *teamwork*, *builder*, *speed*, *explorer* or *caretaker*. Receiving games write lines for tags, and for combinations of tags.

- **Gains:** works with games the receiver has never heard of; carries meaning across genres; a small game can cover every tag with a dozen lines; a player could share a tag without naming the game it came from.
- **Costs:** someone has to maintain the list ([P-0001](P-0001-neutral-governance-and-ip.md)); issuers may add flattering tags; tags flatten meaning; every tag needs translating; a tag shared on its own still needs a signature to be trusted.

### Option C: templates that quote the accolade

For example, "I heard you led 50 squads in {game}", using the accolade's own localized name.

- **Gains:** specific and recognizable.
- **Costs:** says a lot out loud, including which other games the player plays (T3); grammar breaks across languages ([P-0014-Q2](P-0014-claim-interpretation.md#open-questions)); can sound mechanical.

### Option D: AI-written reactions

The receiving game's own AI model writes lines in character, from the accolades the player shared.

- **Gains:** natural lines for any mix; any language; fits the game's voice.
- **Costs:** running costs and delay; may need a network connection; keeping output right for the game's age rating is hard ([P-0023-Q3](P-0023-traveling-ai-characters.md#research-questions)); text inside an accolade or a bio can steer the model, which is called prompt injection ([OWASP](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)); the model may invent things the player never did; in the EU, people may have to be told they're interacting with an AI unless that's obvious from the context (AI Act, Article 50(1), [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)).

### Option E: the player's own bio

The player writes a short bio, and games show it next to verified accolades.

- **Gains:** the player's own voice; needs no issuer.
- **Costs:** unverified; every game has to moderate it ([P-0012](P-0012-moderating-imported-identity.md)); can be used to impersonate or harass.

These options combine. A game could use tags for most reactions, a few specific rules for games it partners with, and no AI at all.

## Threats

Threat IDs refer to the [threat model](../docs/threat-model.md).

| Threat | How it shows up | How the options handle it |
|---|---|---|
| Harm that follows players (T1) | A visible title helps a harasser recognize a player in a new game | Show accolades to other players only when the player allows it ([P-0033](P-0033-choosing-what-each-game-sees.md)); otherwise reactions stay private to the player |
| Tracking and profiling (T3) | A game builds a profile from accolades across many games, or a rare accolade or an exact number identifies the player | Tags (B) reveal less than quotes (C); rounded numbers ([P-0013](P-0013-portable-claims.md)); limits on analytics ([P-0006-Q4](P-0006-privacy-unlinkability.md#open-questions)) |
| Forged or cheated claims (T4) | Fake or boosted accolades | Every option reacts only to verified claims; issuer trust and revocation ([P-0015](P-0015-issuer-trust-revocation.md)) |
| Harmful content (T5) | Slurs in a bio, or an AI line that breaks the game's rating | Moderation for bios (E); rated, approved lines for A to C; output filters for D |
| Manipulation (T9) | A character uses accolades to push a purchase, or planted text steers an AI | A to C use only lines the game wrote; D keeps imported text apart from its instructions; a fair-reactions guide that rules out selling |

## Works for every game?

- **Size:** a one-person game can take option B and write a dozen lines. A large role-playing game might combine A, B and D.
- **Genre:** games without characters show titles and badges, and games with characters can use dialogue.
- **Rating:** games for children use approved lines only, and don't show accolades from mature-rated games unless a guardian allows it ([P-0007](P-0007-age-and-eligibility.md)).
- **Connectivity:** options A, B, C and E work offline. Option D needs a model on the device, or a connection.
- **Business model:** reactions never depend on payment, so a free game can react the same way a paid one does.

## Open questions

- **P-0032-Q1:** What belongs in a first list of shared tags, and who maintains it? (See P-0013-Q2 and P-0014-Q4.)
- **P-0032-Q2:** Should tags be set by the issuing game, the receiving game, or both?
- **P-0032-Q3:** How should a game treat a player who shares nothing, so that sharing never becomes expected? (See P-0016-Q1.)
- **P-0032-Q4:** May reactions ever be negative, such as teasing a low rank, or should they be positive only?
- **P-0032-Q5:** Should the standard bar games from using imported accolades to target purchases?
- **P-0032-Q6:** How can AI-written reactions stay within what was shared, the game's rating and the truth? (See P-0023-Q3.)
- **P-0032-Q7:** When may a game show an accolade to other players, rather than only reacting to it privately?
- **P-0032-Q8:** What should happen to reactions when an accolade is revoked or expires? (See [P-0015](P-0015-issuer-trust-revocation.md).)

## Champion brief

- **First deliverable:** a draft list of shared tags, with example lines for three made-up games in different genres.
- **Decisions you'd drive:** the tag list and who maintains it (P-0032-Q1, P-0032-Q2), and the fairness rules (P-0032-Q3 to P-0032-Q5).
- **Helpful background:** narrative design, localization, and trust and safety.
- **Commitment:** a few hours a week, until a proposal is ready for public review.

## How to help

- Write ten lines of dialogue for each of five tags, for a kind of game you know well.
- List accolades your favorite games could issue, and the tags you'd give them.
- Try option D with a small model, then plant instructions in a test bio and see whether the model follows them.

## References

- 1EdTech, [Open Badges 3.0](https://www.imsglobal.org/spec/ob/v3p0) · OWASP, [LLM01:2025 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) · [EU AI Act (EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)
- Ubisoft, [NEO NPCs press release (2024)](https://staticctf.ubisoft.com/8aefmxkxpxwl/Mw2s4KjssknqHHh1VIf8V/720296810ecc3deae51778a219732c7f/PRESS_RELEASE_GDC_UbisoftUnveilsNEONPC_190324.pdf) · EA, [Dragon Age Keep explained (archived)](https://web.archive.org/web/20241217194041/https://www.ea.com/en-gb/news/dragon-age-keep-explained) · PCGamesN, [The Veilguard drops Dragon Age Keep (2024)](https://www.pcgamesn.com/dragon-age-the-veilguard/dragon-age-keep-choices)
- [The whole you](../docs/the-whole-you.md) · [prior-art.md](../docs/prior-art.md)
