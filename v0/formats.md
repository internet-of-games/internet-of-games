# Carryfile v0 formats (experimental)

This page describes what the [v0 code](README.md) does. It isn't a specification. The code and the shared test files in `vectors/` decide any doubt.

## The pieces

| Piece | Who makes it | What it says |
|---|---|---|
| **Game manifest** | Each game's maker | This is my game, and these are the keys it signs with |
| **Claim** | A game | This player did this in my game |
| **Card** | The player's Carryfile app | This is what I'm showing your game, and only your game, right now |
| **Rules file** | Each game's maker | This is what other games' claims mean in my game |

All four are JSON. Signatures are ECDSA with P-256 and SHA-256 (`ES256`), because Godot and browsers both check it without extra libraries ([comparison](../docs/spikes/2026-11-24-signature-support-in-engines.md)). Bytes are written as base64url without padding.

## Game manifest

```json
{
  "carryfile_game": 0,
  "id": "https://ballpark.example/game",
  "name": "Example Ballpark",
  "maker": "Example Studio",
  "keys": [
    { "kid": "2026-12", "jwk": { "kty": "EC", "crv": "P-256", "x": "…", "y": "…" }, "trust": "device-signed", "from": "2026-12-01" }
  ]
}
```

- **`id`** is an `https` address the maker controls. It's only a name: nothing ever fetches it. Never change it.
- **`keys`** lists every key the game has signed with. `from` and `until` are the first and last day it's good for. `"revoked": true` refuses everything it ever signed, which is what to do after a leak.
- **`trust`** says how well the key is protected ([universality requirements](../docs/universality-requirements.md#6-honest-about-how-much-a-claim-proves)). A key inside a game that players install is `device-signed`: someone determined can take it out. A key on the maker's own server is `server-signed`.

A game ships the manifests of the games it trusts. That list is the whole trust system in v0, and it works offline.

## Claim

A claim is an SD-JWT ([RFC 9901](https://www.rfc-editor.org/rfc/rfc9901.html)) in the shape of the IETF's [credential draft](https://datatracker.ietf.org/doc/draft-ietf-oauth-sd-jwt-vc/), with the type `https://github.com/internet-of-games#achievement-v0`.

| Field | Always visible | Meaning |
|---|---|---|
| `iss`, and `kid` in the header | Yes | Which game, and which of its keys |
| `iat` | Yes | The day it was signed, never the time |
| `claim` | Yes | The game's own ID for it, such as `league-champion` |
| `category` | Yes | One word from the list below |
| `tags` | Yes | Up to 8 words from the list below |
| `cnf` | Yes | The holder key: only the player's app has the other half |
| `name`, `about` | The player can hide them | Text for people, by language: `{ "en": "…" }` |
| `mark` | The player can hide it | How far along. A hidden mark counts as 1 |

**One copy for each audience.** The player's app hands the game several holder keys, and the game signs a separate copy for each. The app shows each game a different copy, so two games can't match a player by comparing signatures ([P-0006](../problems/P-0006-privacy-unlinkability.md)). A rare claim can still give a player away, so apps should let players choose.

### Marks: progress that never tops out

A mark is a whole number with no highest value. Each one takes twice as much as the one before: doing something once is mark 1, twice is 2, four times is 3, a thousand times is 10. Three things follow:

- Someone with ten years of play still has a next mark, instead of a finished bar.
- Doing the same easy thing a thousand times gets you ten marks, not a thousand points.
- The exact count, which could identify a player, stays in the game.

This is an experiment for [P-0014-Q6](../problems/P-0014-claim-interpretation.md#open-questions).

### Shared words

Use these so games that have never heard of yours can still react. Unknown words are ignored, never an error. The list is a first try; suggest changes in [Discussions](https://github.com/internet-of-games/internet-of-games/discussions).

- **Categories:** `finished-the-story`, `won-a-season`, `won-a-contest`, `mastered-a-role`, `built-something-great`, `set-a-record`, `long-service`, `helped-others`
- **Tags:** `leader`, `teamwork`, `caretaker`, `builder`, `maker`, `explorer`, `strategist`, `competitor`, `performer`, `driver`, `merchant`, `teacher`, `speed`, `patience`

A tag says what the player did, not what they're worth. There are no tags for losing, quitting or being bad at something.

## Card

A card is one signed text (a compact JWS, type `carryfile-card+jwt`). The key in its header is the player's key for this game only.

| Field | Meaning |
|---|---|
| `v` | `0` |
| `player` | The player's ID in this game: the `did:key` name of the key in the header |
| `aud`, `nonce`, `iat` | Your game's ID, the random value you asked with, and the time |
| `name` | What to call the player, at most 32 characters |
| `look` | The look description below |
| `portrait` | A PNG, at most 1,024 by 1,024 pixels and 256 KB |
| `claims` | Claims, each with a proof that the player holds it, made for this game and this question |

Everything except the first two rows can be missing, and usually something is. A card with nothing in it is a normal card.

### Look

A style-free description, so a game can draw the player in its own way ([P-0009](../problems/P-0009-cross-style-translation.md)). Every field is optional.

| Field | Values |
|---|---|
| `figure` | `feminine`, `masculine`, `neutral` |
| `height` | `short`, `average`, `tall` |
| `build` | `lean`, `athletic`, `stocky`, `big` |
| `skin` | `0` (lightest) to `9` (darkest) |
| `hair` | `bald`, `buzz`, `short`, `medium`, `long`, `curly`, `afro`, `locs`, `braids`, `mohawk`, `covered` |
| `facialHair` | `none`, `stubble`, `mustache`, `goatee`, `beard` |
| `hairColor`, `eyeColor` | `#rrggbb` |
| `colors` | One or two signature colors, `#rrggbb` |
| `extras` | `glasses`, `sunglasses`, `freckles`, `wheelchair`, `prosthetic-arm`, `prosthetic-leg`, `hearing-aid`, `cane` |

A game without people in it uses `name`, `colors` and `portrait`. This word list is a placeholder: it needs work with the people it describes before it goes further.

## Rules file

```json
{
  "version": 0,
  "single_player": true,
  "rules": [
    {
      "id": "caretaker-welcome",
      "when": { "tag": "caretaker" },
      "then": [
        { "kind": "title", "item": "keeper-of-the-reef" },
        { "kind": "narrative", "item": "octopus-greets-caretaker" }
      ]
    },
    {
      "id": "caretaker-head-start",
      "when": { "category": "mastered-a-role", "tag": "caretaker", "min_mark": 2 },
      "then": [
        { "kind": "boost", "item": "cleaning-speed", "per_mark": 0.01, "cap": 0.05, "earn_here": "Tidy 20 tide pools" }
      ]
    }
  ]
}
```

- **`when`** needs at least one of `claim`, `category` and `tag`; everything listed must fit. A rule for one `claim` also names its `issuer`. `min_mark` and `min_trust` are optional; `min_trust` starts at `device-signed`.
- **`then`** lists what happens, using your own item names. The kinds are `title`, `cosmetic`, `narrative`, `social` and `boost`.
- **Each rule counts once,** from the best claim that fits it.

### Boosts

A boost is a small head start, and v0 fences it in ([P-0014-Q5](../problems/P-0014-claim-interpretation.md#open-questions)):

1. Only in games marked `single_player`.
2. At most 0.1 (10%), whatever the rule says. Boosts to the same thing don't add up; the largest counts.
3. **`earn_here`** is required: how a first-time player gets the same thing inside your game. Nothing is ever locked behind another game.
4. The player can switch boosts off.

## Carryfile Link: how a game talks to the player's app

The app listens on this computer only: `127.0.0.1`, on the first free port of 47391, 47392, 47393 and 47394. Everything is JSON, and every request carries the header `carryfile-link: 0`.

| Step | Request | Answer |
|---|---|---|
| Is there an app? | `GET /carryfile` | `{ "carryfile_link": 0, "app": { … } }` |
| Link this game | `POST /pair` with the manifest and a 6-digit code | An ID to wait on, then a token and the player's ID |
| Ask to see something | `POST /ask` with a nonce, what you want and why | An ID to wait on, then a card |
| Offer achievements | `POST /give` with unsigned claims | An ID to wait on, then holder keys for each claim |
| Hand them over | `PUT /give/<id>` with the signed copies | How many the app kept |
| Unlink | `DELETE /pair` | Done. The player keeps their claims |

- **Waiting:** `GET /pair/<id>`, `/ask/<id>` or `/give/<id>` answers `waiting`, `yes` or `no`. The player decides in the app, never in the game. If your game stops asking for a minute, the app drops the question.
- **One question of each kind at a time.** A newer one replaces the one before it, which becomes a `no`. An app may also answer `no` by itself, for example after the player has said "Not now" several times.
- **Mistakes in a request** get an error that says what's wrong, such as a claim without a name.
- **The code** appears in the game and in the app, so the player can see which game is asking.
- **The token** goes in an `authorization: Bearer` header. It belongs to one computer, so keep it out of cloud saves.
- **Web pages are turned away.** Any request with an `Origin` or `Sec-Fetch-Site` header is refused, and so is any request whose `Host` isn't this computer. Browsers now ask the player's permission before a website may reach local apps ([Chrome](https://developer.chrome.com/blog/local-network-access)), and v0 doesn't use that path.

**What the link doesn't protect against:** another program on the same computer, running as the same person, can pretend to be a game or an app. The code and the player's yes are the only checks on that. See T2 in the [threat model](../docs/threat-model.md).

## Why something was refused

| Reason | What happened |
|---|---|
| `malformed`, `too-big` | It isn't a claim or a card, or it's over the size limit |
| `wrong-algorithm`, `wrong-type` | Signed another way, or something else entirely |
| `unknown-issuer`, `unknown-key` | You don't ship that game's manifest, or it has no such key |
| `key-revoked`, `outside-key-dates` | The key leaked, or wasn't in use that day |
| `bad-signature`, `bad-disclosure` | Someone changed it, or added a detail nobody signed |
| `no-holder-key`, `wrong-holder` | It belongs to someone else |
| `wrong-audience`, `wrong-nonce`, `stale` | It was made for another game, another question or another time |

Players never need to see these. Leave the claim out and carry on.
