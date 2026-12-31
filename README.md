![Internet of Games banner: eight colorful game worlds float in space, joined in a glowing ring, while one player carrying a small card hops from world to world. Tagline: one you, every game; worlds that link; owned by no one.](docs/images/hero.svg)

<div align="center">

[![Phase 0: defining the problem](https://img.shields.io/badge/phase_0-defining_the_problem-fbbf24?style=for-the-badge&labelColor=1e1b4b)](ROADMAP.md)
[![Docs: CC BY 4.0](https://img.shields.io/badge/docs-CC_BY_4.0-22d3ee?style=for-the-badge&labelColor=1e1b4b)](LICENSE-DOCS)
[![Code: Apache-2.0](https://img.shields.io/badge/code-Apache--2.0-34d399?style=for-the-badge&labelColor=1e1b4b)](LICENSE)
[![Blockchain: never required](https://img.shields.io/badge/blockchain-never_required-f472b6?style=for-the-badge&labelColor=1e1b4b)](docs/decisions/ADR-0005-never-require-blockchains-tokens-or-wallets.md)
[![Contributions welcome](https://img.shields.io/badge/contributions-welcome-a78bfa?style=for-the-badge&labelColor=1e1b4b)](CONTRIBUTING.md)

**[Vision](VISION.md)** · **[Why not yet?](docs/why-not-yet.md)** · **[Roadmap](ROADMAP.md)** · **[Problems to solve](problems/README.md)** · **[Decisions](docs/decisions/README.md)** · **[Contribute](CONTRIBUTING.md)**

</div>

## Every game is an island. Let's build the bridges.

![Two panels. Today, every game is an island: three floating islands, each with a different level-1 character, a padlock and broken links. With an open standard, worlds link together: the same islands joined by glowing bridges, with the same player on each one.](docs/images/islands.svg)

Your character, your look, the things you've earned and bought, your history and your friends are all **locked inside each game**. Players clearly want one identity everywhere: Roblox and Fortnite let people carry one across thousands of experiences, at enormous scale. But they do it **inside one company's platform**, and nothing connects those platforms to each other or to the rest of gaming ([landscape](docs/landscape-2026.md#1-walled-gardens-are-winning)).

**Internet of Games** is an open community building the **universal standard underneath a connected gaming world**: a common foundation that any game can build on, no matter who made it, what engine it uses or which platform it runs on. Web standards did this for websites. We want to do it for games.

> 📖 **Go deeper:** [Why doesn't NBA 2K plug into GTA VI?](docs/why-not-yet.md) · [The vision](VISION.md) · [Problem statement](docs/problem-statement.md)

## The mission

> **Build the open, universal standard that connects every game into one persistent universe.** A player's identity, appearance, possessions, history and relationships travel with them. Worlds link to each other the way websites do. And every game, from the biggest blockbuster to a one-person project, can build on it.

## One you, in every world

![A glowing card labeled Carryfile, held by you and read by any game, lists identity, appearance, history and preferences. Beams connect it to three game screens that show the same player as pixel art, as a cartoon and as low-poly 3D, and each game rewards the same achievement its own way.](docs/images/carryfile.svg)

You keep a small document called a **Carryfile**. It points to your identity, your avatar files, achievements that games have signed, and your preferences. **You hold it, and any game can read it.**

Every game keeps its own rules, economy and art style. A pixel-art game draws you in pixels, and a cartoon game draws you as a cartoon. Each game also decides what your history means in its world. Nintendo's amiibo already works this way inside one company: one figure works in many games, and each game decides what it does ([details](docs/prior-art.md#nintendo-amiibo)).

> 📖 **Go deeper:** [How cosmetics could travel](docs/portable-cosmetics.md) · [The whole you, and who sees what](docs/the-whole-you.md) · [What should travel between games](docs/portability-matrix.md) · [Why we call it a Carryfile](docs/decisions/ADR-0010-call-the-player-document-a-carryfile.md) · [Design principles](docs/design-principles.md)

## Built in layers

![A stack of colored layers. From the bottom: a foundation of open governance owned by no one; identity, appearance and history, marked first and bracketed as what the first milestone proves; travel and links, next; ownership, later; economy and shared worlds, research.](docs/images/layers.svg)

The standard is a stack of layers, and each game uses the layers it needs. We build them **in order of risk, not importance**. Identity, appearance and history work without anyone sharing an economy or a license, so they come first. Ownership and economies come later because they carry the most legal and business risk ([here's why](docs/why-not-yet.md)).

<details>
<summary><b>The layers as a table</b></summary>

| Layer | What it lets games do | When |
|---|---|---|
| **Identity** | Recognize the same player everywhere, privately and safely | First |
| **Appearance** | Show the player's look, adapted to each game's art style | First |
| **History** | Honor what the player did in other games | First |
| **Travel and links** | Let players move between worlds, and let worlds link to each other | Next |
| **Ownership** | Let things players earn or buy carry across games | Later |
| **Economy** | Let value move between games | Research |
| **Shared worlds** | Let actions have consequences across games, and let AI characters travel | Research |

</details>

> 📖 **Go deeper:** [Layer model](docs/layer-model.md) · [Standards we build on](docs/standards-map.md) · [Threat model](docs/threat-model.md)

## The first milestone

![Two teams, two engines, one player. Game A shows the player clearing the final boss. A signed achievement in the player's Carryfile travels to Game B, which greets them with Welcome back and the title Boss Slayer. A crossed-out server shows there are no shared servers. Three steps: recognize the same player, show the same avatar, honor an achievement from the other game.](docs/images/milestone.svg)

The destination is big, so the first step is small on purpose. A small proof that works is more convincing than a big plan:

> **Two games built by different teams on different engines that recognize the same player, show the same avatar, and honor an achievement earned in the other game, with no shared servers.**

> 📖 **Go deeper:** [What success looks like](docs/problem-statement.md#what-success-looks-like-for-phase-1) · [The kill-switch test](docs/kill-switch-test.md)

## Where we are: Phase 0

![A winding road with six stops. Phase 0, define the problem, is marked You are here. Then Phase 1, same character in two games; Phase 2, travel, rewards and a third team; Phase 3, network effects and neutral governance; Phase 4, the baseline for every game; Phase 5, the full universe.](docs/images/roadmap.svg)

There's **no spec yet, on purpose.** Most of this repository is **problem docs**: what the problem is, why it's still unsolved in late 2026, what already exists, and a numbered list of sub-problems anyone can pick up.

There's also a small **[working experiment, v0](v0/README.md)**: something you earn in one game means something in another, on a different engine, with no server. Players keep it all in a first **[Carryfile app](app/README.md)**. Making a game? **[Try it in yours](v0/guide.md)** and tell us what was hard.

> 📖 **Go deeper:** [Roadmap](ROADMAP.md) · [Problems to solve](problems/README.md) · [Decisions so far](docs/decisions/README.md)

## Start here

| | If you want to… | Read |
|---|---|---|
| 🚀 | Get the idea in five minutes | [VISION.md](VISION.md) |
| 🧱 | Know why the biggest games aren't connected already | [Why doesn't NBA 2K plug into GTA VI?](docs/why-not-yet.md) |
| 🎯 | See the precise problem, scope and success criteria | [Problem statement](docs/problem-statement.md) |
| 🗺️ | See what exists today | [Landscape, late 2026](docs/landscape-2026.md) · [Prior art](docs/prior-art.md) · [Standards map](docs/standards-map.md) |
| 🏗️ | Understand the shape of the standard | [Layer model](docs/layer-model.md) · [What should travel](docs/portability-matrix.md) · [Design principles](docs/design-principles.md) |
| 🧩 | Pick a problem to work on | [problems/](problems/README.md) |
| 🛣️ | See the plan | [ROADMAP.md](ROADMAP.md) |
| ⚖️ | See what's been decided | [Decision records](docs/decisions/README.md) |
| 🙌 | Contribute | [CONTRIBUTING.md](CONTRIBUTING.md) |
| 🤖 | Work here with an AI agent | [AGENTS.md](AGENTS.md) |

The full reading guide is in [docs/README.md](docs/README.md).

## What it is not

- 🚫 **Not one company's platform, store or launcher.** It's an open standard that platforms, games and services can all build on.
- 🚫 **Not a replacement for each game's rules.** Every game still decides what imported things mean in its world.
- 🚫 **Not crypto.** No blockchain, token or wallet is ever required ([ADR-0005](docs/decisions/ADR-0005-never-require-blockchains-tokens-or-wallets.md)).
- 🚫 **Not affiliated** with any company named in these docs ([TRADEMARKS.md](TRADEMARKS.md)).

## Get involved

- 💬 **Discuss:** start a thread in [GitHub Discussions](https://github.com/internet-of-games/internet-of-games/discussions).
- 🔍 **Fix or add evidence:** every factual claim should have a source. If you find one that's wrong or out of date, open an issue with the *Evidence / correction* template.
- 🧩 **Propose a problem:** open an issue with the *New problem* template.
- 🤝 **Already working in this space?** That includes OMI, Khronos, the VRM Consortium, W3C, DIF, the OpenID Foundation, the Metaverse Standards Forum, game studios and platforms. We want to *build on* your work, not compete with it, so please open a discussion.

**Use the IDs.** Every sub-problem has a stable ID (`P-0001`, `P-0002` and so on), and every open question inside a problem doc has its own ID too, for example `P-0008-Q2`. Please use them in issues, pull requests and discussions, so conversations stay linked to the docs. The index is in [problems/README.md](problems/README.md).

## Licenses

Each kind of file has its own license ([ADR-0009](docs/decisions/ADR-0009-say-which-license-covers-each-kind-of-file.md)):

| Files | License |
|---|---|
| Documents: every Markdown file, including future specification text | [Creative Commons Attribution 4.0](LICENSE-DOCS) |
| Code and every other file, such as tools, workflows, configuration, schemas and images | [Apache License 2.0](LICENSE) |
| Code samples and schemas inside documents | CC BY 4.0 or Apache-2.0, your choice |
| Test files and sample assets | [CC0 1.0](LICENSE-CC0), no rights reserved |

- Specification text will also get a patent policy, decided before any is merged ([P-0001](problems/P-0001-neutral-governance-and-ip.md)).
- Contributions are accepted under the [Developer Certificate of Origin](https://developercertificate.org/). Sign off your commits with `git commit -s`; see [CONTRIBUTING.md](CONTRIBUTING.md).
- The licenses don't cover the project's name or anyone else's: [TRADEMARKS.md](TRADEMARKS.md)

![A small player carrying a card walks across a starry strip under the words: Built by everyone who shows up. See you in the next world.](docs/images/footer.svg)

<div align="center">

Founded by [@acterra12](https://github.com/acterra12).

</div>
