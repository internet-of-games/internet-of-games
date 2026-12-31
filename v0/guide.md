# Add Carryfile v0 to your game

*Experimental. Read [what v0 is and isn't](README.md) first.*

You'll need a game that's installed on a computer, and somewhere to keep a few settings that sits above your save files. You don't need a server, an account system or people in your game.

**Do it in this order.** Each step is useful alone, so you can stop after any of them.

| Step | What the player gets | You write |
|---|---|---|
| 1. Greet | The game knows their name and colors | A "Link my Carryfile" button |
| 2. Honor | A title, a look or a line for what they did elsewhere | A rules file |
| 3. Issue | What they do in your game counts elsewhere | A list of 5 to 15 claims |
| 4. Look | Your character creator, already filled in with their look | A map from the look words to your art |

## Three promises to keep

Write these on the wall before you start. They matter more than the code.

1. **Your game is whole without it.** No app, no link, or an empty card: nothing is missing, nothing nags. Offer it in the settings, and on the character page if you have one, but never at startup.
2. **First-time players lose nothing.** Anything another game's history can bring must also be something they can earn in yours.
3. **The player decides, every time.** You ask, they answer in their own app, and "no" is a normal answer that you don't ask about again.

## Before you start: the pieces

**JavaScript or Electron:** copy `js/carryfile.mjs` and `js/link.mjs`. In Electron, use them in the main process and pass plain results to the page. A page can't reach the app, by design.

**Godot 4:** copy `godot/carryfile.gd` and `godot/carryfile_link.gd`.

**Another engine:** you need JSON, base64url, SHA-256 and ES256. Port `carryfile.mjs` (about 350 lines), and run it against `vectors/`: every case must give the answer in `expect`.

**While you build,** run the practice app with `--yes` to let everything through, or without it to answer by hand:

```sh
node v0/js/dev-app.mjs --file practice.json
```

Then try it with the [real app](../app/README.md), to see your questions the way a player does.

## Step 1: greet the player

```js
import { findApp, pair, pairingCode, ask } from './link.mjs'
import { checkCard, newNonce } from './carryfile.mjs'

const app = await findApp()
if (!app) return                       // no app: say so in the settings page, nowhere else

const code = pairingCode()             // show it on screen: "Your Carryfile app shows 482-113"
const linked = await pair(app, myManifest, code)
if (!linked) return                    // the player said no

const nonce = newNonce()
const card = await ask(app, linked.token, { nonce, want: ['name', 'look', 'claims'], why: 'To greet you and honor what you did elsewhere' })
const player = card && await checkCard(card, { trusted: gamesWeTrust, aud: myManifest.id, nonce })
```

- **Keep `linked.token` and the player's ID on this computer,** in a small file of their own. Not in saves, and not in anything a cloud service copies.
- **Keep the checked result, not the card.** You need the name, the look and a list of effects. Throw the rest away.
- **Ask for what you use.** If you don't draw portraits, don't ask for one.
- **Names are text from a stranger.** The library removes invisible characters. You still escape it, and run your own word filter if other people will see it. Never hand it to an AI model as instructions.
- **Give players an Unlink button.** It calls `unlink`, deletes your token, and leaves everything they already received in place.

## Step 2: honor what they did elsewhere

Write a [rules file](formats.md#rules-file) and check it when you build:

```js
const problems = checkRules(rules)     // in your build or your tests
const effects = applyRules(rules, player.claims, { boosts: settings.carryBoosts })
```

**Start with tags, not games.** A dozen rules, one for each tag you can say something nice about, covers every game there will ever be. Add rules for single games later, for the ones you love.

What makes a good effect:

- **Small and specific.** A groundskeeper who says "you've looked after a place before" beats a pop-up.
- **In your world's words.** Say "a legendary season elsewhere", not another game's brand, unless its maker is happy with it.
- **Never out loud.** Don't tell other players where someone has been.
- **Never a joke at their expense.** Someone with one mark is as welcome as someone with ten.

**Remember what you gave.** Store the rule's `id` with the player, not with a save, and give each effect once. Players who unlink keep it.

## Step 3: let your game count elsewhere

**Pick 5 to 15 things worth telling another game.** Not every achievement: the ones a player would mention to a friend.

```js
{ id: 'head-of-facilities', category: 'mastered-a-role', tags: ['caretaker', 'leader'],
  name: { en: 'Head of facilities' }, about: { en: 'Rose from janitor to running the building' },
  mark: markFor(seasonsInTheRole) }
```

- **Choose IDs once.** They're permanent, like a save format.
- **`about` never names real people,** a player's typed text, or anything they'd rather keep to themselves.
- **Use `markFor`** on a count of real effort: seasons, not clicks.
- **Offer them at a good moment,** such as the end of a season, all together. When a mark goes up, offer the claim again; it replaces the old one.

**The signing key.** Make one with `newKey()` for each release, and put the public half in your manifest.

- Keep the private half out of your repository. Your build adds it.
- If your game runs on players' computers, someone can dig it out. That's why the manifest says `device-signed`, and why other games only give small, kind things for it.
- When it leaks, set `revoked` in your manifest and ship a new key. Real players offer their claims again and lose nothing.
- Use a separate key for tests, and never let a release accept it.

**Turn it off when play isn't fair play:** cheats, developer tools, edited saves and automatic tests don't earn claims.

## Step 4: draw them your way

**Open your character creator with their look already filled in.** Players describe themselves once, then start every new game from there instead of from a stranger's face. Map the [look words](formats.md#look) to your own art, and leave your own default wherever the look says nothing.

- **It's a starting point.** Every control works as usual, and the player's changes win. Add a "Start from scratch" button for anyone who wants to be somebody else.
- **New characters only.** A look never changes a character who already exists, unless the player asks for it.
- **Say what you can't draw.** "We can't show your wheelchair yet" is better than leaving it out in silence.
- **Not linked yet?** Put a "Use my Carryfile look" button on that page. It links, asks for `look`, and fills the page in.

No character creator? Show the result once and ask "Is this you?", with a way to change it.

If your game has no people in it, use `colors` on something that belongs to the player: a flag, a marking, a trail.

## Check your work

- [ ] The game starts and plays the same with no Carryfile app installed
- [ ] The only network address it ever contacts for this is `127.0.0.1`
- [ ] Saying no, closing the app halfway and unlinking all leave the game working
- [ ] An empty card works, and gets as warm a welcome as a full one
- [ ] Every case in `vectors/` gives the expected answer in your engine
- [ ] A card from an hour ago, or made for another game, is refused quietly
- [ ] A new character starts from the look, every control still works, and existing characters stay as they were
- [ ] Nobody loses anything when they turn boosts off
- [ ] Your privacy policy says what you ask for, and that it stays on the player's computer
- [ ] Your private key isn't in the repository, and the test key doesn't work in a release

## Tell us what was hard

We want a developer who has never met us to finish steps 1 to 3 in about a day ([P-0025](../problems/P-0025-developer-adoption-cost.md)). If it took you longer, that's our bug. Start a thread in [Discussions](https://github.com/internet-of-games/internet-of-games/discussions).
