# The whole you: your story travels, and you choose how much

*Last reviewed: 2026-12-04*

![A player leads squads in a military-simulation game and earns the accolade "Squad leader, 50+ wins". It joins the rest of their story in their Carryfile: a racing title, a cowboy hat, a puzzle title and a city-building title. Four games then react in their own way. A farming game, which sees 2 of the 5 games, shows titles in the player's bio. A fantasy game's innkeeper says "You've led soldiers. I can tell." A party game shows a squad-leader title next to the player's name, with their OK. A horror game gets a fresh start and sees nothing. Only the player sees all of it.](images/whole-you-hero.svg)

**The idea:** what you do in one game can be part of who you are in every game. The accolades you earn, such as leading 50 winning squads in a military simulation, can show up in another game's bio, next to your name, or in how its characters talk to you. Each game reacts to the parts of you that you choose to show it. You decide, game by game, which of your games it hears about: none, some or all. And you can always see the whole you, outside any game.

This page explains the idea in plain words. It builds on [portable cosmetics](portable-cosmetics.md), which covers the things you wear. The open problems are [P-0032](../problems/P-0032-reacting-to-the-whole-player.md) (games that react to the whole player), [P-0033](../problems/P-0033-choosing-what-each-game-sees.md) (choosing what each game sees) and [P-0034](../problems/P-0034-ai-helpers-for-players.md) (AI helpers). [ADR-0011](decisions/ADR-0011-let-players-always-see-their-whole-carryfile.md) records the decision that you can always see all of it.

## One player's story

1. **You earn it.** In a military-simulation (milsim) shooter, you lead squads. After your 50th win as squad leader, the game signs an accolade for you: *Squad leader, 50+ winning squads*.
2. **It joins the rest of you.** The accolade goes into your [Carryfile](glossary.md), next to a racing title, a puzzle title, a city-building title and the cowboy hat from a western.
3. **A farming game hears about two of your games.** You tell your Carryfile app that the farming game may see your milsim and racing games, and nothing else. Your farm profile now says *Former squad leader · Season champion*, and a neighbor asks whether you'd run the harvest crew.
4. **A horror game gets a fresh start.** You share nothing with it. Nobody there knows you've ever led a squad, and the game welcomes you like any new player.
5. **You look at the whole you.** Later, on your phone, you open your Carryfile app. It shows everything you carry, and what each game saw: the farming game saw 2 of your 5 games, and the horror game saw nothing. You decide the farming game doesn't need your racing title anymore, and you switch it off.

## What can travel

| Kind | Example | Who vouches for it | How a game might use it |
|---|---|---|---|
| Achievement | "Cleared the final boss" | The game where it happened, with a signature ([P-0013](../problems/P-0013-portable-claims.md)) | A title, a badge or a line of dialogue ([P-0014](../problems/P-0014-claim-interpretation.md)) |
| Accolade | "Squad leader, 50+ winning squads" | The game where it happened, with a signature and a rounded number | A bio line, a title next to your name, or how characters treat you ([P-0032](../problems/P-0032-reacting-to-the-whole-player.md)) |
| Rank or band | "Top 10% in season 3" | The game where it happened | A hint for matchmaking or story ([portability matrix](portability-matrix.md)) |
| Cosmetic | A golden cowboy hat | A signed receipt ([P-0031](../problems/P-0031-portable-cosmetics.md)) | Wear it, or wear the game's own version ([portable cosmetics](portable-cosmetics.md)) |
| Bio | "Leads squads. Grows pumpkins." | Nobody: you wrote it | Profile text, checked by each game's moderation ([P-0012](../problems/P-0012-moderating-imported-identity.md)) |
| Preferences | Subtitles on, larger text | Nobody: you set them | Settings the game applies ([P-0028](../problems/P-0028-portable-preferences.md)) |

An **accolade** is a signed claim about a role or a record built up over time, rather than about one moment. It's still only a claim, so the receiving game decides what it means ([design principle 3](design-principles.md#3-the-receiving-game-decides)).

## How games react to the whole you

When a game can see accolades from several of your games, it can react to the mix, not just to one of them. A squad leader who farms might get a different greeting from a squad leader who races. We call this reacting to the **whole player**, and [P-0032](../problems/P-0032-reacting-to-the-whole-player.md) explores it.

![The same innkeeper greets three players. The first shared nothing and hears "Welcome, traveler! First time in town?" The second shared a leader tag from a military game and hears "You've got a commander's eyes. Lead the harvest crew?" The third shared builder and speed tags and hears "Quick hands and a builder's eye? The bridge needs you." Words change, not power, and sharing nothing is fine.](images/whole-you-reactions.svg)

A game could turn accolades into reactions in several ways, and it can mix them:

| Way | How it works | Good at | Hard part |
|---|---|---|---|
| **Rules for specific games** | "If the player shows the milsim game's squad-leader accolade, use greeting 7" | Exact and simple; extends the rules in [P-0014](../problems/P-0014-claim-interpretation.md) | The game has to know every other game |
| **Shared tags** | Each accolade carries a few plain keywords, such as *leader*, *builder* or *speed*, and the game writes lines for tags instead of for games | Works with games it has never heard of; a small game can cover every tag with a dozen lines | Someone has to maintain the list, and tags flatten meaning |
| **Templates** | "I heard you {did this} in {that game}" | Specific | Says a lot out loud, and grammar breaks across languages |
| **AI-written lines** | The game's own AI model writes lines in character from what you shared | Natural, and handles any mix | Cost, safety, made-up facts, and text that tries to steer the model |
| **Your own bio** | You write it | Your own voice | Not verified, so each game has to moderate it |

Open Badges 3.0, a credential standard for achievements, already gives each achievement an optional `tag` field for short keywords ([1EdTech](https://www.imsglobal.org/spec/ob/v3p0)). What doesn't exist yet is a list of tags that games agree on.

A few starting rules keep reactions fair:

- **Recognition, not power.** By default, what you did elsewhere changes words, looks and options, not your strength ([P-0014](../problems/P-0014-claim-interpretation.md)).
- **Sharing nothing is normal.** A player who shares nothing gets the full game and a warm welcome, so nobody feels they have to share.
- **Only what you shared.** A game reacts to what you showed it, and doesn't guess the rest.
- **Private unless you say so.** A character can react to you without announcing your accolades to other players. Showing them on your nameplate is a separate choice.
- **Not for selling.** A character shouldn't use your accolades to push a purchase. Whether the standard should forbid it outright is an open question (P-0032-Q5).

## You choose what each game sees

Some players want to be the same person everywhere. Others want a different self in each world: a commander in one, an unknown farmer in another. The standard has to support both, game by game ([P-0033](../problems/P-0033-choosing-what-each-game-sees.md)).

![A sharing board. Down the left are the player's five games: a military shooter, a racing game, a western, a puzzle game and a city builder. Across the top are three games they visit. The farming game sees two of the five, rounded, and only the game sees them. The horror game gets a fresh start and sees none. The party game sees all five, and other players see them too. On the right, saved choices become personas: Commander, Cozy farmer and Fresh start.](images/whole-you-sharing.svg)

For each game, you could choose:

- **Which of your games it hears about:** none, some or all. For example, 2 of your 5 games.
- **Which kinds of things:** your look, your accolades, your preferences.
- **How much detail:** exact ("53 wins"), rounded ("50+") or just a tag ("leader").
- **Who sees it:** only the game, so it can react to you privately, or other players too, on your nameplate or profile.

Presets make this quick: a **fresh start** shares nothing, **just these games** shares the games you pick, and **everything** shares it all. A set of choices you want to reuse becomes a **persona**, such as "commander" or "cozy farmer", which you can use in many games. Several characters in one Carryfile was already an [open question](open-questions.md#scope) here (OQ-7).

You can change your mind at any time, and the change applies the next time the game asks. A game may remember what it already saw, so your Carryfile app should tell you that before you share.

Underneath, this uses parts that already exist. A game asks for what it wants: OpenID for Verifiable Presentations lets it request particular credentials and claims, and the player's app decides what to send ([OpenID4VP 1.0, section 6](https://openid.net/specs/openid-4-verifiable-presentations-1_0.html#name-digital-credentials-query-l)). Your Carryfile app answers from your choices, and gives each game its own copy of a credential so games can't compare notes ([P-0006](../problems/P-0006-privacy-unlinkability.md)).

## The whole you, always yours to see

However you set things up, you can always see all of it ([ADR-0011](decisions/ADR-0011-let-players-always-see-their-whole-carryfile.md)): everything your Carryfile holds, and what each game was shown and when. It works outside any game, at any time, from your own files, without signing in anywhere.

![The player looks at the whole-you view in their Carryfile app. It lists their accolades, wardrobe, preferences and personas, next to a who-saw-what list: the farming game saw 2 of 5 games, the horror game saw nothing, the party game saw everything, and the puzzle game saw only the wardrobe. Labels say only you can open it, it works offline, and no company is needed.](images/whole-you-mirror.svg)

- **Why it matters:** you can't choose well what you can't see. Services close, too: when the Xbox Avatar Editor app closed, players lost access to the avatar items they had bought there ([prior art](prior-art.md#xbox-avatar-items)).
- **What it shows:** your accolades, wardrobe, preferences, personas and linked accounts; a record of what each game was shown; and a reminder of what a game may still remember.
- **Who can open it:** only you, or someone you allow, such as a parent for a young child's Carryfile ([P-0007](../problems/P-0007-age-and-eligibility.md)). Looking shares nothing.
- **Who can build it:** any Carryfile app, because the format is open.
- **The law points the same way.** The EU's GDPR gives people the right to a copy of the personal data a company processes about them, and to learn who it was disclosed to (Article 15, [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2016/679/oj)). The whole-you view gives players the part they already hold, without asking anyone.

Pieces of this exist inside single platforms. Steam lets you mark a game as private, so other people can't see that you own or play it, while you still can ([prior art](prior-art.md#steam-private-games)). GOG GALAXY combines achievements and play time from several platforms in one view ([prior art](prior-art.md#gog-galaxy)). And for Dragon Age: Inquisition, BioWare built a website where players rebuilt their history from the earlier games ([prior art](prior-art.md#dragon-age-keep)).

## AI helpers that work for you

As you collect accolades, items and settings across dozens of games, an AI assistant could help you see and manage it all ([P-0034](../problems/P-0034-ai-helpers-for-players.md)). It might:

- **Explain:** "What will the horror game see about me?"
- **Set up:** "Make a persona for horror games that shares only my wardrobe." It shows you the settings, and you confirm.
- **Sum up:** "What did I do this year?"
- **Write:** "Draft a bio from my accolades." You edit the draft, and games show it as your words, not as a verified fact.
- **Warn:** "Your exact win count could make you easy to recognize. Share it rounded?"

![A chat with an AI helper. The player asks what the horror game will see about them. The helper answers that it will see only their cowboy hat, and that their name, accolades and other games stay hidden. The player asks to use that for all their horror games, and the helper proposes a persona called Night Owl, a fresh start with the wardrobe only, with Save and Change buttons. A card lists starting rules: works for you, not the game; asks before changing anything; can't create accolades; treats game text as data, not orders; runs on your device when it can; any AI provider can plug in.](images/whole-you-ai-helper.svg)

Helpers would start from rules like these:

- **They work for you,** not for a game.
- **They ask before they change anything.** Security guidance for AI applications recommends human approval for high-risk actions ([OWASP](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)). Whether a helper may ever act without asking is an open question (P-0034-Q1).
- **They can't create accolades.** Only the game where something happened can sign it.
- **They treat text from games as data, not orders.** Text inside an accolade or a bio could try to steer an AI, which is called prompt injection ([OWASP](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)).
- **They stay with you.** Where possible they run on your device, and nothing goes to an AI company without your OK.
- **Any helper can plug in,** so you aren't locked into one AI company. The Model Context Protocol, now hosted by the Linux Foundation's Agentic AI Foundation, is one open way to connect AI models to tools and data ([Linux Foundation](https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation)).

## Safety and privacy

| Threat | How it could show up here | What helps |
|---|---|---|
| [T1](threat-model.md#t1-harm-that-follows-players-between-games): harm that follows players | A public squad-leader title helps a harasser recognize you in a new game | Titles shown to other players only when you choose; a different identifier in each game ([P-0006](../problems/P-0006-privacy-unlinkability.md)) |
| [T3](threat-model.md#t3-tracking-and-profiling): tracking and profiling | A game combines accolades from many games into a profile, or a rare accolade or an exact number identifies you | Choices per game, rounded numbers and a separate copy of each credential for each game ([P-0006](../problems/P-0006-privacy-unlinkability.md), [P-0033](../problems/P-0033-choosing-what-each-game-sees.md)) |
| [T4](threat-model.md#t4-forged-replayed-or-cheated-claims): forged or cheated claims | A fake game hands out squad-leader accolades, or someone boosts their wins | Signatures, lists of trusted issuers and revocation ([P-0015](../problems/P-0015-issuer-trust-revocation.md)) |
| [T5](threat-model.md#t5-malicious-or-harmful-content): harmful content | A bio full of slurs | Each game moderates bios ([P-0012](../problems/P-0012-moderating-imported-identity.md)) |
| [T9](threat-model.md#t9-manipulation-through-personalization-and-ai): manipulation | A character uses your accolades to push a purchase; text in a bio steers a game's AI; a helper changes settings you didn't ask it to | Reactions with words and looks, not offers; imported text kept apart from an AI's instructions; helpers that ask first ([P-0032](../problems/P-0032-reacting-to-the-whole-player.md), [P-0034](../problems/P-0034-ai-helpers-for-players.md)) |

Two more rules matter:

- **Children.** Reactions must fit the receiving game's age rating. Accolades from mature-rated games shouldn't show up in games for children unless a guardian allows it ([P-0007](../problems/P-0007-age-and-eligibility.md)).
- **No scores for people.** The EU's AI Act bans AI social scoring that leads to people being treated worse in settings unrelated to where the data came from, or out of proportion to what they did (Article 5(1)(c), [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)). Whatever the law requires in a given case, the standard should never become a cross-game score that games use against players, and negative signals don't travel by default ([P-0016](../problems/P-0016-portable-reputation.md)). This isn't legal advice.

## Every kind of game

| Kind of game | What it might do with the whole you |
|---|---|
| Competitive and milsim shooters | Issue accolades for roles and records; show titles in the lobby, if you allow it |
| Farming, life and cozy games | Bio lines and neighbors' greetings |
| Role-playing games | Dialogue, and a starting background drawn from your accolades |
| Racing and sports games | A title on your nameplate and lines from the commentators |
| Puzzle and card games | A badge or frame on your player card |
| Games for children | A few gentle, approved reactions, and nothing from mature-rated games |
| Offline and single-player games | Read your Carryfile and check signatures offline ([P-0013](../problems/P-0013-portable-claims.md)) |
| One-person projects | A dozen lines that cover the shared tags; no AI needed |

## What's been tried

| Attempt | What it shows | What's missing |
|---|---|---|
| [Dragon Age Keep](prior-art.md#dragon-age-keep) | A website outside the games where players rebuilt and kept their history, including several versions of it | One publisher held it, and a later game in the series stopped using it |
| [Steam private games](prior-art.md#steam-private-games) | Hiding one game's ownership and activity from everyone but yourself | One platform, and one game at a time |
| [Discord per-server profiles](prior-art.md#discord-per-server-profiles) | A different avatar and bio in each community, with everything else taken from the main profile | One platform, and only how you look and introduce yourself |
| [GOG GALAXY](prior-art.md#gog-galaxy) | Achievements from several platforms in one view | A view for the player only; games can't read it |
| [Ubisoft NEO NPCs](prior-art.md#ubisoft-neo-npcs) | Characters that hold unscripted conversations, with personalities written by a narrative team | A prototype inside one game, with nothing from other games |
| [Platform achievements](prior-art.md#platform-achievements-and-accounts) | A history that spans many games | Locked to each platform |

In every case on this page, the history, the choices or the reactions live inside one company's product.

## How it could roll out

| Phase | What becomes possible |
|---|---|
| Phase 1 | One accolade from Game A becomes a title in Game B ([P-0014](../problems/P-0014-claim-interpretation.md)). For each game, the player picks which other games it hears about, including none, and a basic whole-you view shows everything ([P-0033](../problems/P-0033-choosing-what-each-game-sees.md), [ADR-0011](decisions/ADR-0011-let-players-always-see-their-whole-carryfile.md)) |
| Phase 2 | Bios and titles drawn from several games, shared tags, presets and personas, and separate choices for "the game" and "other players" ([P-0032](../problems/P-0032-reacting-to-the-whole-player.md)) |
| Phase 3 | AI helpers that explain and set up sharing ([P-0034](../problems/P-0034-ai-helpers-for-players.md)) |
| Research | AI-written reactions inside games ([P-0032](../problems/P-0032-reacting-to-the-whole-player.md), [P-0023](../problems/P-0023-traveling-ai-characters.md)) |

## What this is not

- **Not a score.** Nothing ranks players across games, and nothing negative travels by default.
- **Not required.** Sharing nothing is a normal way to play.
- **Not one company's profile page.** The view works from your own files, in any Carryfile app.
- **Not about life outside games.** This page is about games reacting to you. Using game records for jobs or school raises other questions, and isn't covered here.

## Open questions

- Games that react to the whole player: [P-0032's open questions](../problems/P-0032-reacting-to-the-whole-player.md#open-questions)
- Choosing what each game sees: [P-0033's open questions](../problems/P-0033-choosing-what-each-game-sees.md#open-questions)
- AI helpers: [P-0034's open questions](../problems/P-0034-ai-helpers-for-players.md#open-questions)
- Several characters in one Carryfile: [OQ-7](open-questions.md#scope)
