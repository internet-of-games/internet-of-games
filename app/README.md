# The Carryfile app (experimental)

One place on your computer that belongs to you, not to any game. It keeps who you are and what you've done, and games on the same computer can see only what you show them.

**This is an experiment.** It goes with [v0](../v0/README.md), so a later version may not read today's files. It runs on Linux today. The Windows version builds, but nobody has tested it yet, and there's no download.

## What you can do in it

| Page | What it's for |
|---|---|
| **You** | Pick a name, a look, two colors and a small portrait |
| **Achievements** | Everything games have given you that you chose to keep |
| **Games** | What each linked game may see: ask me, show or hide. Unlink it here too |
| **Who saw what** | Every time something was shown to a game, and what |
| **Settings** | Backups, staying open for games, and two pretend games to try it with |

When a game wants something, the app asks. Nothing is chosen for you, and closing the question shares nothing. After three times "Not now" in a day, a game can't ask again until tomorrow.

## Try it

You need Node 22.12 or later.

```sh
cd app
npm install
npm start
```

Then choose **Open the pretend games**. Do a job well in the first one, and see what the second makes of it. They use the same link and the same checks as a real game.

**Building a game?** Leave the app open and follow the [guide](../v0/guide.md). For automatic tests, use the [practice app](../v0/js/dev-app.mjs), which can say yes to everything.

## What it promises, and how that's checked

| Promise | How | Test |
|---|---|---|
| It never goes online | The page gets a fixed list of its own files, and every other address is blocked | `test/window.mjs` reads Chromium's own network log |
| Only programs on this computer can reach it | It listens on `127.0.0.1` and turns web pages away | `v0/js/test` |
| Your file is encrypted | AES-256-GCM, with the key in your system's key store. Without one, you choose a passphrase | `test/vault.test.mjs`, `test/packaged.mjs` |
| Two games can't match you by comparing notes | A new player ID for every game, and a separate signed copy of each achievement | `test/player.test.mjs` |
| A game can't slip something in | What it hands over has to match what you said yes to | `test/player.test.mjs` |
| Nothing can answer for you | The switches used in tests don't exist in a packaged app | `test/packaged.mjs` |
| A sudden stop loses nothing | Every change is written to a second file first, then swapped in | `test/window.mjs` kills the app three times |
| A backup brings everything back | Backup, wipe and restore, with every achievement checked again | `test/window.mjs` |

## Tests

```sh
npm test                 # the rules, the encryption and the pretend games; needs no npm install
npm run test:window      # opens the real app and uses it like a player
npm run pack             # builds the program into dist/
npm run test:packaged    # checks that program, with this computer's own key store
```

## What it can't do yet

- **Get fresh copies by itself.** Each achievement comes with four signed copies, one for each game that sees it. When they run out, the app says so, and the game that gave it has to offer it again ([P-0025-Q7](../problems/P-0025-developer-adoption-cost.md#open-questions)).
- **Show only part of your look.** A game that only needs your colors still gets the whole description ([P-0033-Q9](../problems/P-0033-choosing-what-each-game-sees.md#open-questions)).
- **Protect you from a bad program on your own computer.** It can pretend to be a game and ask. The code and your answer are the only checks on that ([threat model](../docs/threat-model.md)).
- **Speak other languages than English.**
- **Move between computers by itself.** Use a backup, then link your games again. They'll still know you as the same player.

## For people changing it

`core/` holds the rules and never touches a window or a file name, so it can be tested on its own. `main.mjs` is the only file that talks to the system. `ui/` draws the pages, and gets no keys and no tokens. There are no libraries inside the app besides Electron, on purpose: it holds people's keys, so it should stay small enough to read in one sitting ([ADR-0014](../docs/decisions/ADR-0014-build-the-first-carryfile-app-with-electron.md)).

The drawn figure and the icons are original artwork made in code. The look words are a [placeholder](../v0/formats.md#look) that still needs work with the people they describe.
