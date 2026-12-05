# Portable cosmetics: one item, every world

*Last reviewed: 2026-12-04. A design explainer, not a specification. Nothing here is decided yet; the open questions are in [P-0031](../problems/P-0031-portable-cosmetics.md).*

![A player earns a Golden Cowboy Hat in a western. The hat goes into the wardrobe in their Carryfile, and four other games show it their own way: a 3D world uses the maker's file, a pixel world draws its own pixel hat, a racing world puts a hat on the player's car, and a puzzle world gives a badge.](images/cosmetics-one-hat.svg)

**The idea:** the hats, outfits and other cosmetics you earn in one game become part of your look, and you carry them between games in your [Carryfile](glossary.md). Each game you visit decides what to do with them. It might show the item exactly, draw its own version in its own art style, give you a nod such as a badge, or show nothing. The item never gives anyone an advantage, and nobody sells or trades it between games. Cosmetics are one part of the story: achievements and accolades can travel too, and you choose what each game sees ([the whole you](the-whole-you.md)).

This page explains how that could work, what's already been tried, and what's hard. It's part of the appearance layer ([layer model](layer-model.md)), and it builds on the avatar baseline ([P-0008](../problems/P-0008-avatar-baseline.md)), the style-independent appearance description ([P-0009](../problems/P-0009-cross-style-translation.md)) and cross-game rewards ([P-0019](../problems/P-0019-cross-game-entitlements.md)).

**On this page:** [a player's story](#a-players-story) · [what's in a wardrobe item](#whats-in-a-wardrobe-item) · [three ways an item can travel](#three-ways-an-item-can-travel) · [how a game decides what to show](#how-a-game-decides-what-to-show) · [slots](#slots-where-an-item-goes) · [changing art style](#changing-art-style) · [rights](#who-decides-rights-and-licenses) · [why a game would join](#why-a-game-would-join-and-why-it-might-not) · [safety and privacy](#safety-and-privacy) · [every kind of game](#works-for-every-kind-of-game) · [what's been tried](#whats-been-tried) · [roadmap](#roadmap)

## A player's story

1. **You earn it.** You finish a hard quest in Game A, a western, and win the Golden Cowboy Hat. Game A signs a receipt that says you earned it. It also gives you a plain description of the hat and, if it wants to, the hat's 3D files.
2. **You keep it.** The hat goes into the wardrobe in your Carryfile. The wardrobe is a set of files you hold, not an account on someone's server.
3. **You choose where it shows.** When you visit Game B, a pixel-art platformer, you decide whether Game B can see your wardrobe at all.
4. **Each game shows it its own way.** Game B checks the receipt, reads "head, cowboy hat, tan with a gold band", and puts its own pixel cowboy hat on your character. A racing game puts a small hat on your car's roof. A puzzle game with no characters adds a badge to your player card. A game for young children might leave an item out.
5. **It outlives the game.** If Game A shuts down, you still have the hat. The receipt still checks out against Game A's saved public keys, and the files are yours ([P-0024](../problems/P-0024-durability-when-services-die.md)).

## What's in a wardrobe item

![The four parts of a wardrobe entry for the Golden Cowboy Hat: a receipt signed by Game A, which is required; a description such as slot head, kind cowboy hat, colors tan and gold; optional files from the maker in 3D, toon and pixel styles; and terms that say who may show the item and copy its design, plus the player's choice to wear or hide it.](images/cosmetics-wardrobe-item.svg)

Each item in a wardrobe has up to four parts. Only the receipt is required.

| Part | What it is | Required? | Builds on |
|---|---|---|---|
| **Receipt** | A credential signed by the game that granted the item: "this player earned the Golden Cowboy Hat". It's what makes the item trustworthy, and a game can check it offline | Required | Portable claims ([P-0013](../problems/P-0013-portable-claims.md)) and reward offers ([P-0019](../problems/P-0019-cross-game-entitlements.md)) |
| **Description** | Plain, shared words: the slot it goes in, what kind of thing it is, its colors and a few details | Recommended | The appearance descriptor ([P-0009](../problems/P-0009-cross-style-translation.md)) |
| **Files** | The maker's own models of the item, in one art style or several. Color versions can share one file | Optional | The avatar baseline ([P-0008](../problems/P-0008-avatar-baseline.md)) and budgets ([P-0010](../problems/P-0010-avatar-budgets-and-file-safety.md)) |
| **Terms** | Where the item may be shown, and whether its design may be copied or redrawn closely. The player adds their own choices: wear it, hide it, or share it only with some games | Recommended | License metadata ([P-0011](../problems/P-0011-rights-licensing-likeness.md)) |

Two rules hold for every part:

- **The player holds the wardrobe.** It's made of files the player can back up, so it doesn't depend on any company's service, ours included ([design principle 1](design-principles.md#1-file-first-service-optional)).
- **The player decides who sees it.** A game sees only the items the player chooses to share with it ([design principle 6](design-principles.md#6-private-by-default)).

## Three ways an item can travel

![Three cards compare how an item can travel. The file, the maker's actual 3D model, keeps the exact look but only suits games that look alike and copies the design. The words, a description each game draws from, work in any art style without copying the design. The proof, a signed receipt, lets the game you visit grant its own item.](images/cosmetics-three-ways.svg)

| | What travels | Keeps the exact look? | Works in any art style? | Copies the maker's design? | A good fit for |
|---|---|---|---|---|---|
| **The file** | The maker's actual 3D model | Yes | No | Yes, so it needs the maker's permission | Games with similar art styles |
| **The words** | A description, such as "head, cowboy hat, tan, gold band" | No | Yes | No: each game draws its own | Any game with its own art for common items |
| **The proof** | A signed receipt that the player earned the item | No | Yes | No: the receiving game grants its own item | Rewards and nods in any game |

Most items should carry more than one. The proof makes an item trustworthy, the words say what it is, and the file shows it exactly where its terms allow. Each one is useful on its own, though. A receipt with nothing else is already enough for a cross-game reward ([P-0019](../problems/P-0019-cross-game-entitlements.md)), and some games have done exactly this for years ([what's been tried](#whats-been-tried)).

## How a game decides what to show

![A player in a cowboy hat climbs down a five-rung ladder: use the maker's file; use a style version; draw our own; give a nod; show nothing. A game can always step down the ladder, and the player never gets an error.](images/cosmetics-fallback-ladder.svg)

A receiving game works down a **fallback ladder** and stops at the first rung that works for it:

1. **Use the maker's file,** if the art styles match, the terms allow it, and the file passes the game's budgets and safety checks ([P-0010](../problems/P-0010-avatar-budgets-and-file-safety.md)).
2. **Use a style version,** if the maker shipped one for this game's look, such as a toon or pixel version.
3. **Draw its own version** from the description, using its own art.
4. **Give a nod:** a title, a badge, an emote, or a line of dialogue such as "Nice hat, partner."
5. **Show nothing.** This is always allowed.

Some rules apply at every rung:

- **Stepping down is never an error.** The player keeps playing, whatever the game decides.
- **The game says what it did,** for example "Your hat is shown in this game's style", so players aren't left guessing ([P-0012](../problems/P-0012-moderating-imported-identity.md)).
- **The game decides, and the player can always hide an item.** Accepting anything is optional ([design principle 3](design-principles.md#3-the-receiving-game-decides)).
- **Imported files are untrusted input** until they pass validation ([design principle 7](design-principles.md#7-imported-content-is-untrusted-input)).

## Slots: where an item goes

![The same shared slot names on three bodies. On a character: head, torso, back, feet and aura. On a race car: a hat on the roof for head, the paint for torso, the spoiler for back, the wheels for feet and the trail for aura. With no body at all: a player card with the hat over the portrait.](images/cosmetics-slots.svg)

A **slot** says where an item goes. If every game shares a short list of slot names, each game only has to map that list to its own attachment points once. A first list to test might be: head, face, torso, legs, feet, hands, back, aura (glows, trails and other effects) and profile (frames, badges and titles).

Slots work on any body. On a race car, the head slot might become a roof topper, the torso slot the paint, the back slot a spoiler or flag, the feet slot the wheels and the aura slot a trail. A game without bodies can use the profile slot alone. Non-humanoid characters are already an open question for avatars ([P-0008](../problems/P-0008-avatar-baseline.md)), and slots give games a simple way to map items onto them.

Existing technology covers several of the harder parts:

- **Attaching items to humanoid avatars.** VRM gives every humanoid avatar the same named bones, such as `head` and `hips` ([VRM humanoid](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/humanoid.md)), so an item can say which bone it attaches to.
- **Making clothes fit different bodies.** Roblox's layered clothing wraps a garment over many body shapes using two extra meshes, called cages: the inner cage sets how the garment fits over the body, and the outer cage lets other layers go on top. Every garment must be rigged to Roblox's own skeleton ([Roblox](https://create.roblox.com/docs/avatar/layered-accessories); [specifications](https://create.roblox.com/docs/avatar/layered-accessories/specifications)). That works because everyone on the platform shares one skeleton; across games, it would need a shared rig such as VRM's.
- **Color versions in one file.** glTF's ratified `KHR_materials_variants` extension stores several sets of materials for the same shapes, so one file can carry a tan, a black and a gold hat. It swaps materials only, not shapes, so it can't turn a realistic hat into a pixel-art one ([Khronos](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_variants/README.md)).

## Changing art style

A realistic 3D hat looks wrong in a pixel-art game. There are four ways around that, and a standard could support all of them:

| Route | How it works | Cost | Evidence |
|---|---|---|---|
| **The maker remakes it** | The issuing game draws the item again for each style it cares about, and ships those files as style versions | High: art for every item in every style | More than 1,200 Fortnite outfits were remade by hand for LEGO Fortnite ([prior art](prior-art.md#lego-styles-in-fortnite)) |
| **The receiver draws its own** | The receiving game draws common kinds of item (hats, scarves, capes) once, in its own style, and picks colors from the description | Medium: art for each kind of item, not for each item | Mii characters are parameters that many games draw in their own styles ([prior art](prior-art.md#mii)) |
| **A nod instead** | The receiving game shows a badge, title or line of dialogue | Low | Amiibo: each game decides what a figure does ([prior art](prior-art.md#nintendo-amiibo)) |
| **AI restyling** | Software redraws the item in the receiving game's style | Low per item, but unproven | Research only. Who owns the output is unsettled, and the result should be labeled ([P-0011](../problems/P-0011-rights-licensing-likeness.md), [OQ-11](open-questions.md#people-and-safety)) |

To make style versions findable, the standard could name a few broad **style families**, such as realistic, stylized 3D, low-poly, voxel, pixel art and flat 2D. A maker that ships a pixel version labels it "pixel art", and any pixel-art game can try it first.

## Who decides: rights and licenses

![Four cards: a plain item like a cowboy hat, which anyone can draw their own version of; a game's own design, where that game decides whether its file or exact look can travel; a licensed item like a comic hero's suit, where the brand decides game by game; and a player's own design, which travels under the player's license and each game's moderation. The receipt can always travel.](images/cosmetics-rights.svg)

Whether an item's *design* can travel depends on who owns it. This section describes the landscape; it isn't legal advice ([legal and policy](legal-and-policy.md#2-intellectual-property-licensing-and-likeness)).

- **Plain items.** US copyright law doesn't protect ideas or concepts, only their particular expression ([17 U.S.C. § 102(b)](https://www.law.cornell.edu/uscode/text/17/102)). So any game can draw its own cowboy hat from the words "cowboy hat", while copying another game's hat model or textures is a different matter.
- **A game's own designs.** The model, textures and distinctive look of an item belong to the studio that made it, and the player usually holds only a license to use it ([legal and policy](legal-and-policy.md#1-who-owns-in-game-things)). The file travels only where the studio's terms allow. The receipt and the plain description can still travel.
- **Licensed items,** such as a comic hero's suit, a team jersey, a band T-shirt or a real car. These come from deals between a game and a rights holder, usually for one product ([why not yet](why-not-yet.md#1-the-licenses-dont-stretch)). Even inside one company, licensing decided which Fortnite outfits could get LEGO versions ([prior art](prior-art.md#lego-styles-in-fortnite)). A licensed item travels only if its rights holder agrees, game by game.
- **Players' own designs,** such as a T-shirt a player drew. These travel under the license the player chooses. VRM already shows how such terms can ride inside a file: who may use a model, whether commercial use is allowed, and whether it may be redistributed or modified ([VRM metadata](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/meta.md)). Each receiving game still moderates them ([P-0012](../problems/P-0012-moderating-imported-identity.md)).

In every case **the receipt can travel**, because it's a statement about the player, not a copy of anyone's art. The receiving game can always grant its own item instead.

## Why a game would join, and why it might not

**Reasons to join:**

- **Players arrive with something to show off.** A visitor who's welcomed with "Nice hat, partner" has a reason to stay. That's the business case for cross-game rewards ([P-0019](../problems/P-0019-cross-game-entitlements.md), [P-0002](../problems/P-0002-why-would-a-game-join.md)).
- **Cross-promotion already works.** Publishers have long rewarded play in one game with cosmetics in another, and Steam has a built-in way to do it ([what's been tried](#whats-been-tried)). A standard would let any two games do it without a one-off deal.
- **It's cheap at the bottom of the ladder.** A badge or a line of dialogue costs almost nothing, and showing nothing costs nothing.

**Reasons a game might hold back:**

- **Some games sell cosmetics.** A game that sells hats may not want free hats arriving from elsewhere. Drawing its own version from the description, as a gift, keeps control of what it sells.
- **Art direction.** A game may not want items that clash with its look. The ladder lets it pick the rung it's comfortable with.
- **Brand deals.** Licensed items can't travel without their rights holders.

**Platforms set rules too.** Apple's App Store rules let games that run on several platforms honor items players got elsewhere, including consumable items, but only if those items are also sold as in-app purchases in the app (guideline 3.1.3(b), last updated 16 October 2026) ([Apple](https://developer.apple.com/app-store/review/guidelines/#multiplatform-services)). Console rules are mostly confidential, so this project only works from public sources ([P-0021](../problems/P-0021-platform-holder-rules.md)).

## Safety and privacy

These threats come from the [threat model](threat-model.md):

| Threat | How it shows up with cosmetics | How the design handles it |
|---|---|---|
| **T1. Harm that follows players** | A distinctive outfit makes a player easy to spot in a new game | The player picks what each game can see, and can show nothing at all |
| **T3. Tracking and profiling** | A rare or one-of-a-kind item is a fingerprint: the same "Golden Hat #42" in two games links the player | Share an item's kind and description, not serial numbers or file hashes; keep separate wardrobes per game in private mode ([P-0006](../problems/P-0006-privacy-unlinkability.md)) |
| **T4. Forged or replayed claims** | A fake receipt for a rare item, or one receipt claimed many times | Signatures, issuer allow-lists, and a record of redemptions in each game ([P-0019](../problems/P-0019-cross-game-entitlements.md)) |
| **T5. Harmful content** | A player-made shirt with a hate symbol, an oversized or malicious file, or a costume copied from a famous character | Budgets and validation for every file ([P-0010](../problems/P-0010-avatar-budgets-and-file-safety.md)), license terms ([P-0011](../problems/P-0011-rights-licensing-likeness.md)), moderation in every receiving game ([P-0012](../problems/P-0012-moderating-imported-identity.md)) |
| **T6. Fraud** | Anything tradable attracts fraud | Wardrobe items are never tradable between games, and no money moves ([P-0020](../problems/P-0020-connected-economies.md)) |
| **T7. Shutdown** | A platform closes and takes players' items with it | Files and receipts the player holds, which verify offline ([P-0024](../problems/P-0024-durability-when-services-die.md)) |

Age ratings matter too. A gory mask that suits an adult horror game doesn't belong in a game for young children, so every receiving game filters items by its own rating and audience ([P-0007](../problems/P-0007-age-and-eligibility.md)).

## Works for every kind of game

| Kind of game | What the Golden Cowboy Hat might become |
|---|---|
| Realistic or stylized 3D | The maker's file, a style version, or the game's own hat |
| 2D pixel art | The game's own pixel hat, in the description's colors |
| Racing | A hat-shaped roof topper, or a decal |
| Puzzle, cards or other games without characters | A badge, frame or title on the player card |
| Strategy or city builder | A hat on the player's advisor portrait, or a statue in town |
| Text or audio | A line of narration: "You tip your cowboy hat." |
| Games for young children | Only items that suit the game's rating, or nothing |
| Offline games | Reads the files and checks receipts with no network ([P-0024](../problems/P-0024-durability-when-services-die.md)) |
| VR | The maker's 3D file within the game's performance budgets, or the game's own hat |
| A one-person project | A small set of icons for common kinds of item, or nothing at all |

This follows the rule that every design must work for games of any size, genre, platform, rating and connectivity ([P-0030](../problems/P-0030-built-for-every-game.md)).

## What's been tried

Cosmetics have crossed between games before. In every case we found, it happened inside one company or one platform. Each attempt has a lesson; the details and sources are on the [prior art](prior-art.md) page.

| Attempt | What crossed | Lesson |
|---|---|---|
| [Xbox avatar items](prior-art.md#xbox-avatar-items) | Avatar clothes that Xbox 360 games awarded for completing tasks | A platform-wide wardrobe works, but it lasts only as long as the platform keeps it |
| [PlayStation Home](prior-art.md#playstation-home) | Rewards that moved between PS3 games and Sony's social world | Items that live in one service close with it |
| [Blizzard's Nexus Challenge](prior-art.md#blizzards-nexus-challenge) | Playing Heroes of the Storm unlocked an Overwatch skin | Receipts make popular cross-promotions |
| [Steam promo items](prior-art.md#steam-promo-items) | Items granted for owning or playing another game, or for an achievement in it | The receipt model already works at platform scale |
| [Fortnite and Rocket League](prior-art.md#fortnite-and-rocket-league-cross-game-ownership) | Some car bodies, decals and wheels, owned in both games | Real cross-game ownership works when one company owns both games, and even then only for chosen items |
| [LEGO styles in Fortnite](prior-art.md#lego-styles-in-fortnite) | More than 1,200 outfits, remade in another art style | Changing style means remaking or describing items |
| [Mii](prior-art.md#mii) | A character described by parameters | A description crosses art styles |
| [Roblox layered clothing](prior-art.md#roblox-layered-clothing) | Clothes that fit many body shapes | Fit is solvable with a shared skeleton, and each world still has the last word |
| [Ready Player Me](prior-art.md#ready-player-me) | Hosted cross-app avatars | Files survive; hosted services don't |

## Roadmap

- **Phase 1: the look.** The avatar file travels, with license metadata ([P-0008](../problems/P-0008-avatar-baseline.md), [P-0011](../problems/P-0011-rights-licensing-likeness.md)). Items built into an avatar travel as part of that file.
- **Phase 2: the wardrobe.** Receipts and reward offers ([P-0019](../problems/P-0019-cross-game-entitlements.md)), the appearance description ([P-0009](../problems/P-0009-cross-style-translation.md)), and a first wardrobe format with shared slots and item kinds ([P-0031](../problems/P-0031-portable-cosmetics.md)).
- **Phase 3 and later: richer items.** Style versions from makers, licensed items where rights holders agree, and platform cooperation ([P-0021](../problems/P-0021-platform-holder-rules.md)).
- **Research, separately:** anything tradable or with real-money value ([P-0020](../problems/P-0020-connected-economies.md)).

## What this is not

- **Not a marketplace.** Nothing here sells or trades items between games.
- **Not a token or wallet system.** No blockchain, token or wallet is ever required ([ADR-0005](decisions/ADR-0005-never-require-blockchains-tokens-or-wallets.md)).
- **Not a promise that every item shows up everywhere.** Every game decides, and "nothing" is always allowed.
- **Not a way around a game's rules, art direction or rating.** Items never carry stats or gameplay power ([portability matrix](portability-matrix.md)).

## Open questions

The questions to settle, such as the first slot and item vocabulary, how terms are written down, and how to show rare items without making them a fingerprint, are listed with IDs in [P-0031](../problems/P-0031-portable-cosmetics.md#open-questions).
