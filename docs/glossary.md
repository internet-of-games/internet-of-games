# Glossary

**Accolade.** A signed claim about a role or a record built up over time, such as "squad leader, 50+ winning squads", rather than about one moment. Games can show accolades in bios and titles, or react to them in dialogue. See [P-0032](../problems/P-0032-reacting-to-the-whole-player.md).

**Account linking.** Connecting a player's portable identity to their existing account in a game, without replacing that account. See [P-0004](../problems/P-0004-account-linking.md).

**AI helper.** An AI assistant that works for the player, not for a game. It explains, sums up and sets up what the player's Carryfile shares, and asks before changing anything. See [P-0034](../problems/P-0034-ai-helpers-for-players.md).

**Appearance descriptor.** A proposed style-independent description of how a character looks: hair, colors, build, signature items and so on. Any game can render it in its own art style. See [P-0009](../problems/P-0009-cross-style-translation.md).

**Avatar.** The visual representation of a player character. In this project it usually means a 3D file in glTF/VRM format, with a 2D portrait as a fallback.

**Budget (avatar).** Limits on file size, polygons, materials, bones and similar, so that an imported avatar can't overwhelm a game. See [P-0010](../problems/P-0010-avatar-budgets-and-file-safety.md).

**Cage (clothing).** An extra mesh that tells a garment how to stretch over a body (the inner cage) and how other layers fit over it (the outer cage). Roblox's layered clothing works this way. See [P-0031](../problems/P-0031-portable-cosmetics.md).

**Card.** What a player's Carryfile app shows one game at one moment: perhaps a name, a look and some claims, signed for that game only. Games see cards, never the whole Carryfile ([v0](../v0/formats.md#card)).

**Carryfile.** The small portable document at the center of this project. It references the player's identifier, avatar files, credentials and preferences, and the player carries it from game to game. Software that keeps it for the player is a "Carryfile app" ([ADR-0010](decisions/ADR-0010-call-the-player-document-a-carryfile.md)).

**Champion.** A contributor who takes responsibility for moving a problem doc forward: gathering evidence, proposing directions and running discussions.

**Claim.** A statement about a player, such as "cleared the final boss in Game A". It's *self-asserted* when the player states it and *issuer-attested* when a game signs it.

**Conformance.** Passing a shared set of tests that shows an implementation behaves as the specification requires. See [P-0026](../problems/P-0026-conformance-and-interop-testing.md).

**Cosmetic.** An item that changes how a player or their things look, such as a hat, an outfit, an emote or car paint, without changing gameplay. See [portable cosmetics](portable-cosmetics.md).

**Cross-play / cross-progression.** Playing together across platforms, or carrying progress in *one* game across platforms. Both happen within a single game. This project is about continuity *between* different games.

**Credential (Verifiable Credential, VC).** A tamper-evident, signed set of claims made by an issuer, defined by the [W3C VC Data Model 2.0](https://www.w3.org/TR/vc-data-model-2.0/).

**DID (Decentralized Identifier).** An identifier, such as `did:web:example.com`, that the subject controls through cryptographic keys, without a central registry. Defined by [W3C DID](https://www.w3.org/TR/did-1.0/). A *DID method* (for example `did:key`, `did:web`, `did:webvh` or `did:plc`) defines how a particular kind of DID is created and resolved.

**DID document.** The public document a DID resolves to. It lists the public keys and services associated with the identifier.

**Entitlement.** A right to an item that a game *grants* in its own system, for example "you may use this cosmetic". In this project, cross-game rewards are entitlements, not transfers. See [P-0019](../problems/P-0019-cross-game-entitlements.md).

**Fallback ladder.** The order in which a receiving game decides how to show an imported cosmetic: the maker's file, a style version, its own version, a nod such as a badge, or nothing. See [portable cosmetics](portable-cosmetics.md#how-a-game-decides-what-to-show).

**Game manifest.** A small public file that says who a game is and which keys it signs with. Games ship the manifests of the games they trust ([v0](../v0/formats.md#game-manifest)).

**glTF.** A royalty-free 3D asset format from Khronos, sometimes called "the JPEG of 3D". Also standardized as ISO/IEC 12113:2022.

**Holder.** The party holding credentials; in this project, the player or their Carryfile app.

**Interop event (plugfest).** A session where several independent implementations test against each other.

**Interpreter / interpretation.** A receiving game's local decision about what a verified foreign claim *means*. See [P-0014](../problems/P-0014-claim-interpretation.md).

**Issuer.** A party that signs a credential, for example the game where an achievement was earned.

**Mark.** In the experimental v0, how far a player got with something, as a whole number with no highest value. Each mark takes twice as much as the one before ([v0](../v0/formats.md#marks-progress-that-never-tops-out)).

**OpenID4VP / OpenID4VCI.** OpenID Foundation protocols for presenting and issuing verifiable credentials. Both reached Final in 2025.

**Pairwise identifier.** A different identifier for each game, so games can't correlate a player by comparing identifiers. See [P-0006](../problems/P-0006-privacy-unlinkability.md).

**Persona.** A saved set of sharing choices that a player uses in some games, possibly with its own identifier, name and look. See [P-0033](../problems/P-0033-choosing-what-each-game-sees.md) and [OQ-7](open-questions.md#scope).

**Player passport.** The working name for the Carryfile until [ADR-0010](decisions/ADR-0010-call-the-player-document-a-carryfile.md). It isn't our name, because "PLAYER PASSPORT" is another company's registered trademark ([OQ-1](open-questions.md#naming)).

**Problem doc.** A numbered document (`P-0001` and up) in [problems/](../problems/README.md) that describes one sub-problem: why it matters, what exists, constraints, success criteria and open questions.

**Receipt.** In this project, a credential that a game signs to say a player earned or got an item. Other games can check it, offline too. See [P-0031](../problems/P-0031-portable-cosmetics.md).

**Receiving game / issuing game.** The game a player arrives in, and the game that signed a claim about them.

**Revocation / status list.** A way for an issuer to mark a credential as revoked or suspended after it was issued, for example because of cheating. See [Bitstring Status List](https://www.w3.org/TR/vc-bitstring-status-list/).

**SD-JWT.** Selective Disclosure for JSON Web Tokens ([RFC 9901](https://www.rfc-editor.org/rfc/rfc9901.html)). It lets a holder reveal only some claims from a signed credential.

**Selective disclosure.** Showing only the claims needed, such as "over 13" rather than a birthdate.

**Shared tag.** A plain keyword on an accolade, such as *leader* or *builder*, that lets a game react to accolades from games it has never heard of. See [P-0032](../problems/P-0032-reacting-to-the-whole-player.md).

**Sharing record.** The list a Carryfile app keeps of what it showed each game, and when. See [P-0033](../problems/P-0033-choosing-what-each-game-sees.md).

**Slot (cosmetic).** A shared name for where an item goes, such as head, torso or aura. Each game maps slots to its own attachment points, on any body. See [P-0031](../problems/P-0031-portable-cosmetics.md).

**SPDX license identifier.** A short, standard name for a license, such as `Apache-2.0`, `CC-BY-4.0` or `CC0-1.0`, from the [SPDX License List](https://spdx.org/licenses/). Our program source files carry one in a comment ([ADR-0009](decisions/ADR-0009-say-which-license-covers-each-kind-of-file.md)).

**Style family.** A broad art style, such as pixel art or low-poly, that a maker can use to label a style version. See [P-0031](../problems/P-0031-portable-cosmetics.md).

**Style version.** A maker's own version of an item, drawn for one style family.

**User manifest.** In the Metaverse Standards Forum's Web of Worlds proposal, a portable record of a person's identity, avatar, preferences and assets that travels with them between worlds ([prior art](prior-art.md#web-of-worlds)). It's close in purpose to our Carryfile.

**Verifier.** A party that checks a credential's signature and status, usually the receiving game.

**VRM.** A glTF-based format for humanoid avatars, stewarded by the VRM Consortium. It adds a standard rig, expressions, physics for hair and cloth (spring bones), and license metadata.

**World address.** A stable, shareable address for a game world or a place inside it, similar to a web page's URL. See [P-0029](../problems/P-0029-world-addressing-and-links.md).

**Walled garden.** A platform where identity, content and purchases stay inside the platform owner's control.

**Wardrobe.** The cosmetics a player carries in their Carryfile. Each item has a signed receipt, and can add a description, files and terms. See [portable cosmetics](portable-cosmetics.md).

**Whole-you view.** A view, outside any game, of everything a player's Carryfile holds and what each game was shown. Every Carryfile app must offer one ([ADR-0011](decisions/ADR-0011-let-players-always-see-their-whole-carryfile.md)). See [the whole you](the-whole-you.md).
