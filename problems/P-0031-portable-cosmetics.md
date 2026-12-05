---
id: P-0031
title: Cosmetics that travel between games and art styles
layer: appearance
phase: 2
status: open
difficulty: high
champion: unassigned
related: [P-0006, P-0008, P-0009, P-0010, P-0011, P-0012, P-0014, P-0019, P-0021, P-0024, P-0032, P-0033]
last_reviewed: 2026-12-04
---

# P-0031: Cosmetics that travel between games and art styles

**In one sentence:** the hats, outfits and other cosmetics a player earns or buys in one game leave no shared, trustworthy record that other games can read, so no other game can show them, draw its own version, or even know they exist.

![A player earns a Golden Cowboy Hat in a western, keeps it in the wardrobe in their Carryfile, and four other games show it their own way: the maker's 3D file, a pixel hat, a hat on a car, and a badge.](../docs/images/cosmetics-one-hat.svg)

The concept is explained with pictures and worked examples in [Portable cosmetics](../docs/portable-cosmetics.md). This doc holds the open problem: the options, the threats and the questions to settle.

## Why it matters

- **Cosmetics are how players show who they are.** The [vision](../VISION.md#5-the-building-blocks) counts portable characters and assets, cosmetics included, among its building blocks. A portable look that drops everything the player earned is only half a look.
- **Today, items live and die with one platform.** In November 2024 Microsoft said it would close its Xbox Avatar Editor app on 9 January 2025, citing low engagement, and that players would no longer be able to reach their Xbox Avatars or the avatar items they had bought. It refunded only purchases made since 1 November 2023 ([VGC](https://videogameschronicle.com/news/the-xbox-avatar-editor-app-is-closing-due-to-low-engagement)). Items that existed only in PlayStation Home went with it when Home closed in 2015 ([prior art](../docs/prior-art.md#playstation-home)).
- **Cross-game rewards exist, but each one is a one-off.** Publishers already reward play in one game with cosmetics in another ([prior art](../docs/prior-art.md#blizzards-nexus-challenge)), and [P-0019](P-0019-cross-game-entitlements.md) designs a general offer format. Neither gives the player a lasting wardrobe that any game can read.
- **Without shared words, every pair of games needs its own deal.** If ten games each want to honor items from the other nine, that's 90 one-way mappings. A shared vocabulary of item kinds lets each game map once, to the vocabulary, instead of to every other game.

## What exists today

- **Receipt-style grants are a platform feature already.** Steam's inventory service lets a game grant items to players who own another game, have played it for a set number of minutes, or have earned a named achievement ([Steamworks](https://partner.steamgames.com/doc/features/inventory/schema)).
- **True cross-game ownership exists inside one company.** Since December 2023, players who use the same Epic Games account in Fortnite and Rocket League own some car bodies, decals and wheels in both games ([Epic Games](https://www.fortnite.com/news/use-items-across-fortnite-and-rocket-league-with-cross-game-ownership)).
- **Changing art style is expensive.** More than 1,200 Fortnite outfits were remade by hand for LEGO Fortnite, and licensing decided which ones could be ([prior art](../docs/prior-art.md#lego-styles-in-fortnite)).
- **Descriptions cross styles.** Mii characters are parameters that many games draw in their own styles ([prior art](../docs/prior-art.md#mii)).
- **Fit is solved on one platform.** Roblox's layered clothing fits a garment over many body shapes using an inner cage, which sets how it wraps the body, and an outer cage, which other layers wrap over. Garments must be rigged to Roblox's R15 skeleton ([Roblox](https://create.roblox.com/docs/avatar/layered-accessories); [specifications](https://create.roblox.com/docs/avatar/layered-accessories/specifications)).
- **Receiving worlds keep control.** Roblox experiences can replace players' body parts, clothing and accessories, or hide clothing that's too big, through their avatar settings ([Roblox](https://create.roblox.com/docs/studio/avatar-settings)).
- **Color versions fit in one file.** glTF's ratified `KHR_materials_variants` extension stores several sets of materials for the same geometry ([Khronos](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_variants/README.md)).
- **License terms can ride inside a file.** VRM metadata says who may use an avatar, whether commercial use is allowed, and whether it may be redistributed or modified ([VRM](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/meta.md)).
- **Stores have rules for items bought elsewhere.** Apple lets games on several platforms honor items players got elsewhere, including consumables, only if those items are also sold as in-app purchases in the app (guideline 3.1.3(b), last updated 16 October 2026) ([Apple](https://developer.apple.com/app-store/review/guidelines/#multiplatform-services)).
- **We found no shared vocabulary for item kinds or slots** that works across companies. Each platform above uses its own.

## Constraints

- **The receiving game decides** whether and how to show anything, and showing nothing is always allowed ([design principle 3](../docs/design-principles.md#3-the-receiving-game-decides); [problem statement](../docs/problem-statement.md#never-part-of-the-standard)).
- **Cosmetic only.** Items never carry stats or gameplay power between games ([portability matrix](../docs/portability-matrix.md)).
- **Nothing tradable, and no money moves.** Value transfer is a separate research track ([P-0020](P-0020-connected-economies.md)), and no blockchain, token or wallet is ever required ([ADR-0005](../docs/decisions/ADR-0005-never-require-blockchains-tokens-or-wallets.md)).
- **File-first.** A wardrobe works from files the player holds, with no required server, ours included ([P-0024](P-0024-durability-when-services-die.md)).
- **Default deny for designs.** A maker's file or exact design is shown only where its terms allow; if the terms are unclear, the game falls back ([P-0011](P-0011-rights-licensing-likeness.md)).
- **Private by default.** The player chooses which items each game can see ([P-0006](P-0006-privacy-unlinkability.md)).
- **Every item file is untrusted input** and passes the same budgets and validation as avatars ([P-0010](P-0010-avatar-budgets-and-file-safety.md)).

## What "solved enough" looks like (Phase 2)

- [ ] A wardrobe entry format, v0: receipt, description, optional files and terms, with test vectors
- [ ] An item vocabulary, v0: slots, item kinds and colors, with documented design reasoning
- [ ] Three original sample items, released under CC0, each with a receipt, a description and files in two art styles
- [ ] Two demo games with different art styles show the same sample item: one from the maker's file, one drawn from the description
- [ ] A third demo without characters gives a nod to the same item, such as a badge
- [ ] A fingerprinting review that shows the format doesn't let games link a player through rare items (T3)
- [ ] Every rung of the fallback ladder is tested, including "show nothing", with no errors for the player

## Candidate directions

### Option A: receipts only

Items travel as signed receipts, and each receiving game writes its own rules for what to grant, as in [P-0019](P-0019-cross-game-entitlements.md).

- **Gains:** the simplest option. No new vocabulary, no files and no design rights to clear. It reuses the claims and interpretation work from Phase 1 ([P-0013](P-0013-portable-claims.md), [P-0014](P-0014-claim-interpretation.md)).
- **Costs:** no consistent look. Every game needs a rule for every item it wants to honor, which doesn't scale beyond a few partners, and items from unknown games mean nothing.

### Option B: receipts plus a shared item vocabulary

Each receipt comes with a description in shared words (slot, kind, colors, a few details), and each game draws common kinds of item in its own style.

- **Gains:** works in any art style and any engine. A game maps the vocabulary once instead of mapping every other game's items. Plain items raise no design-rights questions.
- **Costs:** someone has to maintain the vocabulary, and naming things well across cultures and genres is hard ([P-0009](P-0009-cross-style-translation.md)). Unique designs lose their details, and receiving games need art for each kind of item.

### Option C: option B plus the maker's files and style versions

The issuing game can also ship its own model of the item, in one or more style families, under terms it sets.

- **Gains:** the exact look wherever terms and styles allow, which is what players will expect for their favorite items. Color versions can share one file.
- **Costs:** design rights and terms for every file, budgets and safety checks for every file, and art costs for makers who want several styles. It also creates more data that could fingerprint a player.

### Option D: a hosted item catalog

A shared service lists items, hosts their files and renders previews for any game that asks.

- **Gains:** the easiest integration for small games, and one place to look things up.
- **Costs:** a central point of failure and capture (T7), exactly what Ready Player Me's shutdown showed ([prior art](../docs/prior-art.md#ready-player-me)). It conflicts with [design principle 1](../docs/design-principles.md#1-file-first-service-optional) unless it's strictly optional and mirrors files players already hold.

### Option E: AI restyling in the receiving game

The receiving game uses software to redraw an imported item in its own style.

- **Gains:** any item, any style, without anyone drawing it by hand.
- **Costs:** unproven quality, unsettled rights in the output ([P-0011](P-0011-rights-licensing-likeness.md)), labeling requirements ([OQ-11](../docs/open-questions.md#people-and-safety)), and compute costs that rule out small devices. It may also be impossible for licensed items.

These options stack: B builds on A, and C builds on B. Don't pick a winner here. When the community decides, record the decision in an ADR.

## Threats

From the [threat model](../docs/threat-model.md):

- **T1. Harm that follows players.** A distinctive outfit makes a player easy to recognize in a new game. All options let the player choose what each game sees; options B and C make items more recognizable, so the default should be to share nothing until the player chooses.
- **T3. Tracking and profiling.** A rare or one-of-a-kind item is a fingerprint, and so are file hashes ([P-0006](P-0006-privacy-unlinkability.md#a-subtle-risk-the-avatar-is-a-fingerprint)). Option A leaks least. Options B and C should share kinds and descriptions rather than serial numbers, and let the player keep a separate wardrobe for each game in private mode. Option D can see every lookup, so it's the worst for privacy. Which wardrobe items each game sees is part of the player's sharing choices ([P-0033](P-0033-choosing-what-each-game-sees.md)).
- **T4. Forged or replayed claims.** Fake receipts for rare items, or one receipt redeemed many times. Every option relies on signatures, issuer allow-lists and redemption records in each game ([P-0019](P-0019-cross-game-entitlements.md)).
- **T5. Harmful content.** A player-made shirt with a hate symbol, an oversized or malicious file, or a costume copied from a famous character. Options C and D carry files, so they need budgets, validation and moderation ([P-0010](P-0010-avatar-budgets-and-file-safety.md), [P-0012](P-0012-moderating-imported-identity.md)). Options A and B carry no files from outside the game.
- **T6. Fraud.** Anything tradable attracts fraud. Every option keeps wardrobe items non-tradable.
- **T7. Capture and shutdown.** Options A to C work from files the player holds. Option D adds a service that can fail or be captured.

## Works for every game?

- **Size:** a one-person game can take option A or B and show a badge or a few common items; a large game can use option C for exact looks.
- **Genre and body type:** shared slots map onto characters, vehicles, creatures or a player card ([explainer](../docs/portable-cosmetics.md#slots-where-an-item-goes)), and games without characters can always give a nod. Nods such as titles and lines of dialogue are where cosmetics meet the player's other accolades ([P-0032](P-0032-reacting-to-the-whole-player.md)).
- **Platform:** receipts and descriptions are small text files that any platform can read. Files face store rules for items acquired elsewhere ([P-0021](P-0021-platform-holder-rules.md)).
- **Rating:** every game filters items by its own rating and audience ([P-0007](P-0007-age-and-eligibility.md)).
- **Connectivity:** receipts verify offline against cached keys, and files are held locally ([P-0024](P-0024-durability-when-services-die.md)).

## Open questions

- **P-0031-Q1:** What's the smallest useful vocabulary of slots, item kinds and colors for v0, and who maintains it?
- **P-0031-Q2:** Should cosmetics live inside the appearance descriptor ([P-0009](P-0009-cross-style-translation.md)), or in a separate wardrobe list in the Carryfile?
- **P-0031-Q3:** How should an item's terms be written down (show anywhere, show only in listed games, never copy the design), and can VRM's license fields be reused for items?
- **P-0031-Q4:** How can a game show a rare item without making it a fingerprint (T3)?
- **P-0031-Q5:** What happens to a wardrobe item when the issuing game revokes it, for example after a refund, a chargeback or cheating, or when the game shuts down?
- **P-0031-Q6:** Should the standard name style families (such as realistic, stylized 3D, low-poly, voxel, pixel art and flat 2D) so makers can label style versions, and which families are useful?
- **P-0031-Q7:** How should slots map onto non-humanoid bodies such as vehicles and creatures ([P-0008-Q2](P-0008-avatar-baseline.md#open-questions))?
- **P-0031-Q8:** How do store rules, such as Apple's guideline 3.1.3(b), treat a cosmetic bought in one game and shown in another ([P-0021-Q3](P-0021-platform-holder-rules.md#open-questions))?
- **P-0031-Q9:** Should AI restyling of imported items be in scope, and how should its output be labeled and licensed ([P-0011-Q3](P-0011-rights-licensing-likeness.md#open-questions))?
- **P-0031-Q10:** When one game blocks a player-made item, should that decision be shared with other games, and how, without turning into cross-game punishment ([P-0012](P-0012-moderating-imported-identity.md))?

## Champion brief

- **First deliverable:** a draft wardrobe entry format and a first slot and item-kind vocabulary, with three CC0 sample items.
- **Decisions you'd drive:** the vocabulary (P-0031-Q1), where cosmetics live (P-0031-Q2), how terms are written down (P-0031-Q3) and the fingerprinting rules (P-0031-Q4).
- **Helpful background:** character art and customization systems, game monetization, media licensing, and glTF or VRM.
- **Commitment:** a few hours a week, until a proposal is ready for public review.

## How to help

- Survey the customization slots and item categories that public engine and platform docs define, and compare them.
- Draw original CC0 sample items (a hat, a scarf, a cape) in two or three art styles. No fan art of existing characters or brands.
- Map the draft slots onto a car, a creature and a player card, and record what doesn't fit.
- Collect public examples of cosmetics granted across games, with primary sources, for the [prior art](../docs/prior-art.md) page.

## References

- [Portable cosmetics explainer](../docs/portable-cosmetics.md) · [prior art](../docs/prior-art.md) · [portability matrix](../docs/portability-matrix.md)
- [Steamworks inventory schema](https://partner.steamgames.com/doc/features/inventory/schema) · [Epic Games, cross-game ownership](https://www.fortnite.com/news/use-items-across-fortnite-and-rocket-league-with-cross-game-ownership)
- [Roblox layered accessories](https://create.roblox.com/docs/avatar/layered-accessories) · [Roblox avatar settings](https://create.roblox.com/docs/studio/avatar-settings)
- [KHR_materials_variants](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_variants/README.md) · [VRM 1.0 metadata](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/meta.md)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) · [VGC, Xbox Avatar Editor closure](https://videogameschronicle.com/news/the-xbox-avatar-editor-app-is-closing-due-to-low-engagement)
