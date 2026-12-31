# Carryfile v0 (experimental)

A small, working version of the idea, so that real games can try it: a player earns something in one game, carries it in their own file, and another game on another engine checks it and does something nice with it. No servers and no accounts.

**This is an experiment, not a specification.** Anything here can change, and version 1 won't read version 0 files. We build it to learn what the specification should say ([ADR-0012](../docs/decisions/ADR-0012-try-an-experimental-v0-in-real-games-first.md)). Don't use it for anything that matters yet.

## What's here

| Path | What it is |
|---|---|
| [guide.md](guide.md) | How to add it to your game, step by step |
| [formats.md](formats.md) | Exactly what's inside a claim, a card, a game manifest and a rules file, and how a game talks to the player's Carryfile app |
| `js/carryfile.mjs` | The library for JavaScript games: one file, no dependencies (Node 20 or later, Electron, browsers) |
| `js/link.mjs` | The game's side of the link to the player's app |
| `js/link-server.mjs` | The app's side of that link, for people who make a Carryfile app |
| `js/dev-app.mjs` | A practice Carryfile app for the terminal. It can say yes to everything, for automatic tests |
| [../app/](../app/README.md) | The Carryfile app for players, with two pretend games to try |
| `godot/carryfile.gd`, `godot/carryfile_link.gd` | The same for Godot 4, using only its built-in cryptography |
| `vectors/` | Shared test files (CC0): good, forged, stale, stolen and oversized examples that every version must judge the same way |

## See it work

With Node 20 or later, from the repository's root:

```sh
make test                                                  # everything, including two games end to end
node v0/js/dev-app.mjs --file practice.json                # the practice app; it asks you yes or no
node v0/js/dev-app.mjs --file practice.json --show         # everything the player carries, and who saw what
make test-godot GODOT=/path/to/godot                       # the Godot version against the same test files
```

## What we know, and what we don't

**Works today:** both libraries agree on all 28 shared test cases, a claim signed in Godot checks out in JavaScript, and the reverse. Tested with Node 22 and Godot 4.8 on Linux on 30 December 2026.

**Not in v0:**

- **3D avatars.** Games get a name, a short look description and a portrait. The avatar baseline is still open ([P-0008](../problems/P-0008-avatar-baseline.md)).
- **Taking back one claim.** A game can revoke a leaked signing key, but not a single achievement ([P-0015](../problems/P-0015-issuer-trust-revocation.md)).
- **Lost keys.** If the player loses their file, what it held is gone. Back it up ([P-0005](../problems/P-0005-key-recovery.md)).
- **Phones, consoles and web pages.** v0 is for games installed on a computer.
- **A finished Carryfile app.** The [first version](../app/README.md) works on Linux, and there's no download yet.
- **Outside proof.** Nobody but us has integrated it. If you try it, tell us in [Discussions](https://github.com/internet-of-games/internet-of-games/discussions) what was hard.
