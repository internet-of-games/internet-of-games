# Copyright 2026 The Internet of Games contributors
# SPDX-License-Identifier: Apache-2.0
#
# Carryfile v0 (EXPERIMENTAL) for Godot 4: check what a player shows, sign what they earn.
# One file, no plugins: it uses only Godot's built-in Crypto. Copy it into your project.
# The behavior matches ../js/carryfile.mjs; both pass the files in ../vectors.
class_name Carryfile
extends RefCounted

const VERSION := 0
const CLAIM_TYPE := "https://github.com/internet-of-games#achievement-v0"
const CLAIM_BYTES := 8192
const CARD_BYTES := 600000
const PORTRAIT_BYTES := 262144
const MAX_BOOST := 0.1
const DAY := 86400
const TRUST := ["self-asserted", "device-signed", "server-signed"]
const LOOK := {
	"figure": ["feminine", "masculine", "neutral"],
	"height": ["short", "average", "tall"],
	"build": ["lean", "athletic", "stocky", "big"],
	"hair": ["bald", "buzz", "short", "medium", "long", "curly", "afro", "locs", "braids", "mohawk", "covered"],
	"facialHair": ["none", "stubble", "mustache", "goatee", "beard"],
}
const EXTRAS := ["glasses", "sunglasses", "freckles", "wheelchair", "prosthetic-arm", "prosthetic-leg", "hearing-aid", "cane"]

# ---------------------------------------------------------------- bytes

static func _no(reason: String) -> Dictionary:
	return {"ok": false, "reason": reason}

static func to_b64u(bytes: PackedByteArray) -> String:
	return Marshalls.raw_to_base64(bytes).replace("+", "-").replace("/", "_").rstrip("=")

## Returns null when the text isn't base64url.
static func from_b64u(text) -> Variant:
	if not text is String or text.length() % 4 == 1:
		return null
	for i in text.length():
		var ch: int = text.unicode_at(i)
		if not ((ch >= 65 and ch <= 90) or (ch >= 97 and ch <= 122) or (ch >= 48 and ch <= 57) or ch == 45 or ch == 95):
			return null
	if text == "":
		return PackedByteArray()
	var t: String = text.replace("-", "+").replace("_", "/")
	while t.length() % 4:
		t += "="
	return Marshalls.base64_to_raw(t)

static func _read_json(b64u) -> Variant:
	var raw = from_b64u(b64u)
	if raw == null:
		return null
	var json := JSON.new()
	return json.data if json.parse(raw.get_string_from_utf8()) == OK else null

static func _json_b64u(v) -> String:
	return to_b64u(JSON.stringify(v, "", false).to_utf8_buffer())

static func _hash(text: String) -> String:
	return to_b64u(text.sha256_buffer())

static func new_nonce() -> String:
	return to_b64u(Crypto.new().generate_random_bytes(16))

# ---------------------------------------------------------------- keys and signatures

static func _is_public(k) -> bool:
	if not k is Dictionary or k.get("kty") != "EC" or k.get("crv") != "P-256" or k.has("d"):
		return false
	for part in ["x", "y"]:
		var raw = from_b64u(k.get(part))
		if raw == null or raw.size() != 32:
			return false
	return true

static func public_of(k: Dictionary) -> Dictionary:
	return {"kty": "EC", "crv": "P-256", "x": k.x, "y": k.y}

static func _load(kind: String, der: PackedByteArray, public_only: bool) -> CryptoKey:
	var key := CryptoKey.new()
	var dashes := "-----"
	var pem := "%sBEGIN %s%s\n%s\n%sEND %s%s\n" % [dashes, kind, dashes, Marshalls.raw_to_base64(der), dashes, kind, dashes]
	return key if key.load_from_string(pem, public_only) == OK else null

static func _public_key(k: Dictionary) -> CryptoKey:
	var der := "3059301306072a8648ce3d020106082a8648ce3d03010703420004".hex_decode()
	der.append_array(from_b64u(k.x))
	der.append_array(from_b64u(k.y))
	return _load("PUBLIC KEY", der, true)

static func _private_key(k: Dictionary) -> CryptoKey:
	var der := "30770201010420".hex_decode()
	der.append_array(from_b64u(k.d))
	der.append_array("a00a06082a8648ce3d030107a14403420004".hex_decode())
	der.append_array(from_b64u(k.x))
	der.append_array(from_b64u(k.y))
	return _load("EC PRIVATE KEY", der, false)

# Web signatures put two 32-byte numbers side by side; Godot wants the same numbers wrapped in DER.
static func _to_der(sig: PackedByteArray) -> PackedByteArray:
	var body := PackedByteArray()
	for half in [sig.slice(0, 32), sig.slice(32)]:
		var n: PackedByteArray = half
		while n.size() > 1 and n[0] == 0 and n[1] < 0x80:
			n = n.slice(1)
		if n[0] >= 0x80:
			n.insert(0, 0)
		body.append_array([2, n.size()])
		body.append_array(n)
	var out := PackedByteArray([0x30, body.size()])
	out.append_array(body)
	return out

static func _from_der(der: PackedByteArray) -> PackedByteArray:
	var out := PackedByteArray()
	var at := 2
	for i in 2:
		var n := der.slice(at + 2, at + 2 + der[at + 1])
		at += 2 + der[at + 1]
		while n.size() > 32:
			n = n.slice(1)
		while n.size() < 32:
			n.insert(0, 0)
		out.append_array(n)
	return out

static func _verify(signed: String, signature, jwk: Dictionary) -> bool:
	var sig = from_b64u(signature)
	if sig == null or sig.size() != 64:
		return false
	var key := _public_key(jwk)
	return key != null and Crypto.new().verify(HashingContext.HASH_SHA256, signed.sha256_buffer(), _to_der(sig), key)

static func _sign(header: Dictionary, payload: Dictionary, jwk: Dictionary) -> String:
	var body := _json_b64u(header) + "." + _json_b64u(payload)
	return body + "." + to_b64u(_from_der(Crypto.new().sign(HashingContext.HASH_SHA256, body.sha256_buffer(), _private_key(jwk))))

const _B58 := "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
## The did:key name of a player's public key.
static func player_id(k: Dictionary) -> String:
	var y: PackedByteArray = from_b64u(k.y)
	var bytes := PackedByteArray([0x80, 0x24, 2 + (y[31] & 1)])
	bytes.append_array(from_b64u(k.x))
	var digits: Array[int] = [0]
	for b in bytes:
		var carry: int = b
		for i in digits.size():
			carry += digits[i] * 256
			digits[i] = carry % 58
			carry /= 58
		while carry:
			digits.append(carry % 58)
			carry /= 58
	var out := ""
	for d in digits:
		out = _B58[d] + out
	return "did:key:z" + out

static func _open_jws(text: String, type: String) -> Dictionary:
	var parts := text.split(".")
	if parts.size() != 3:
		return _no("malformed")
	var header = _read_json(parts[0])
	var payload = _read_json(parts[1])
	if not header is Dictionary or not payload is Dictionary:
		return _no("malformed")
	if header.get("alg") != "ES256" or header.has("crit"):
		return _no("wrong-algorithm")
	if header.get("typ") != type:
		return _no("wrong-type")
	return {"ok": true, "header": header, "payload": payload, "signed": parts[0] + "." + parts[1], "signature": parts[2]}

static func _number(v) -> bool:
	return v is float or v is int

static func _time_problem(p: Dictionary, o: Dictionary) -> String:
	if p.get("aud") != o.aud:
		return "wrong-audience"
	if p.get("nonce") != o.nonce:
		return "wrong-nonce"
	var iat = p.get("iat")
	if not _number(iat) or iat > o.now + 600 or iat < o.now - o.get("max_age", 600):
		return "stale"
	return ""

static func _date(text: String) -> int:
	return int(Time.get_unix_time_from_datetime_string(text))

# ---------------------------------------------------------------- claims

## A whole number with no highest value: each mark takes twice as much as the one before.
static func mark_for(times: int) -> int:
	var mark := 0
	while times >= 1:
		mark += 1
		times >>= 1
	return mark

static func _is_id(v) -> bool:
	if not v is String or v == "" or v.length() > 48 or v[0] == "-":
		return false
	for i in v.length():
		var ch: int = v.unicode_at(i)
		if not ((ch >= 97 and ch <= 122) or (ch >= 48 and ch <= 57) or ch == 45):
			return false
	return true

## Make one signed copy of a claim for one holder key.
## claim: {id, category, tags, name: {en}, about: {en}, mark}. key: your game's private key.
static func make_claim(game: String, kid: String, key: Dictionary, holder: Dictionary, claim: Dictionary, now: int) -> String:
	var disclosures: Array[String] = []
	for k in ["name", "about", "mark"]:
		if claim.has(k):
			disclosures.append(_json_b64u([new_nonce(), k, claim[k]]))
	var digests: Array[String] = []
	for d in disclosures:
		digests.append(_hash(d))
	digests.sort()
	@warning_ignore("integer_division")
	var day := now / DAY * DAY
	var payload := {"iss": game, "iat": day, "vct": CLAIM_TYPE, "claim": claim.id, "category": claim.category,
		"tags": claim.get("tags", []), "cnf": {"jwk": public_of(holder)}, "_sd_alg": "sha-256", "_sd": digests}
	var out := _sign({"alg": "ES256", "typ": "dc+sd-jwt", "kid": kid}, payload, key) + "~"
	for d in disclosures:
		out += d + "~"
	return out

# Forgetting your ID or the nonce would let old or stolen cards through.
static func _bad_caller(o: Dictionary) -> bool:
	var bad: bool = str(o.get("aud", "")) == "" or str(o.get("nonce", "")) == "" or not _number(o.get("now"))
	if bad:
		push_error("Carryfile: aud, nonce and now are required")
	return bad

## Check a claim another game made. o: {trusted: [manifests], aud, nonce, now, max_age}. No network.
static func check_claim(shown, o: Dictionary) -> Dictionary:
	if _bad_caller(o):
		return _no("caller-mistake")
	if not shown is String:
		return _no("malformed")
	if shown.length() > CLAIM_BYTES:
		return _no("too-big")
	var parts: PackedStringArray = shown.split("~")
	if parts.size() < 2 or parts[-1] == "":
		return _no("wrong-holder")
	var proof := parts[-1]
	parts.resize(parts.size() - 1)
	if parts.size() - 1 > 16:
		return _no("too-big")
	var jws := _open_jws(parts[0], "dc+sd-jwt")
	if not jws.ok:
		return jws
	var p: Dictionary = jws.payload
	if p.get("vct") != CLAIM_TYPE:
		return _no("wrong-type")
	var maker = null
	for m in o.trusted:
		if m.id == p.get("iss"):
			maker = m
	if maker == null:
		return _no("unknown-issuer")
	var k = null
	for x in maker.get("keys", []):
		if x.kid == jws.header.get("kid"):
			k = x
	if k == null:
		return _no("unknown-key")
	if k.get("revoked", false):
		return _no("key-revoked")
	var iat = p.get("iat")
	if not _number(iat) or iat > o.now + DAY:
		return _no("stale")
	if iat < _date(k.from) or (k.has("until") and iat >= _date(k.until) + DAY):
		return _no("outside-key-dates")
	if not _verify(jws.signed, jws.signature, k.jwk):
		return _no("bad-signature")
	if p.get("_sd_alg") != "sha-256" or not p.get("_sd") is Array:
		return _no("bad-disclosure")
	var open := {}
	for i in range(1, parts.size()):
		var v = _read_json(parts[i])
		if not v is Array or v.size() != 3 or not v[1] in ["name", "about", "mark"] or open.has(v[1]) or not _hash(parts[i]) in p._sd:
			return _no("bad-disclosure")
		open[v[1]] = v[2]
	var cnf = p.get("cnf")
	if not cnf is Dictionary or not _is_public(cnf.get("jwk")):
		return _no("no-holder-key")
	var kb := _open_jws(proof, "kb+jwt")
	if not kb.ok or not _verify(kb.signed, kb.signature, cnf.jwk):
		return _no("wrong-holder")
	var late := _time_problem(kb.payload, o)
	if late != "":
		return _no(late)
	if kb.payload.get("sd_hash") != _hash("~".join(parts) + "~"):
		return _no("wrong-holder")
	if not _is_id(p.get("claim")) or not _is_id(p.get("category")):
		return _no("malformed")
	var tags := []
	if p.get("tags") is Array:
		for t in p.tags:
			if _is_id(t) and tags.size() < 8:
				tags.append(t)
	var mark = open.get("mark")
	return {
		"ok": true, "issuer": maker.id, "game": clean_text(maker.name, 60), "id": p.claim, "category": p.category, "tags": tags,
		"name": clean_text(open.name.get("en"), 60) if open.get("name") is Dictionary else "",
		"about": clean_text(open.about.get("en"), 160) if open.get("about") is Dictionary else "",
		"mark": int(mark) if _number(mark) and mark >= 1 and mark == floor(mark) else 1,
		"trust": k.trust if k.get("trust") in TRUST else "self-asserted",
	}

## Check a player's card. A bad claim inside a good card is left out and listed in `refused`.
static func check_card(card, o: Dictionary) -> Dictionary:
	if _bad_caller(o):
		return _no("caller-mistake")
	if not card is String:
		return _no("malformed")
	if card.length() > CARD_BYTES:
		return _no("too-big")
	var jws := _open_jws(card, "carryfile-card+jwt")
	if not jws.ok:
		return jws
	var jwk = jws.header.get("jwk")
	if not _is_public(jwk):
		return _no("no-holder-key")
	if not _verify(jws.signed, jws.signature, jwk):
		return _no("bad-signature")
	var p: Dictionary = jws.payload
	if p.get("v") != VERSION:
		return _no("wrong-type")
	if p.get("player") != player_id(jwk):
		return _no("wrong-holder")
	var late := _time_problem(p, o)
	if late != "":
		return _no(late)
	var claims := []
	var refused := []
	if p.get("claims") is Array:
		for c in p.claims.slice(0, 64):
			var r := check_claim(c, o)
			if r.ok:
				claims.append(r)
			else:
				refused.append(r.reason)
	return {"ok": true, "player": p.player, "name": clean_text(p.get("name"), 32), "look": clean_look(p.get("look")),
		"portrait": clean_portrait(p.get("portrait")), "claims": claims, "refused": refused}

# ---------------------------------------------------------------- cleaning what other people wrote

# Persian, Hindi and others need the invisible joiners U+200C and U+200D after a letter.
static func _joins(ch: int) -> bool:
	return ch > 0xa0 and not (ch >= 0x2000 and ch <= 0x206f) and ch != 0x3000 and ch != 0xfeff

static func clean_text(v, limit: int) -> String:
	if not v is String:
		return ""
	var out := ""
	for i in v.length():
		var ch: int = v.unicode_at(i)
		var bad: bool = ch < 32 or (ch >= 0x7f and ch < 0xa0) or ch == 0xad or ch == 0x61c or ch == 0x180e or ch == 0xfeff \
			or ch == 0x200b or ch == 0x200e or ch == 0x200f or ((ch == 0x200c or ch == 0x200d) and (i == 0 or not _joins(v.unicode_at(i - 1)))) or (ch >= 0x2028 and ch <= 0x202e) or (ch >= 0x2060 and ch <= 0x206f) \
			or (ch >= 0xe000 and ch <= 0xf8ff) or (ch >= 0xd800 and ch <= 0xdfff) or (ch >= 0xfff9 and ch <= 0xfffb) or ch >= 0xe0000
		out += " " if bad or ch == 0xa0 else v[i]
	return " ".join(out.split(" ", false)).substr(0, limit).strip_edges()

static func _hex(v) -> bool:
	return v is String and v.length() == 7 and v[0] == "#" and v.substr(1).is_valid_hex_number() and v == v.to_lower()

static func clean_look(v) -> Dictionary:
	var out := {}
	if not v is Dictionary:
		return out
	for k in LOOK:
		if v.get(k) in LOOK[k]:
			out[k] = v[k]
	if _number(v.get("skin")) and v.skin == floor(v.skin) and v.skin >= 0 and v.skin <= 9:
		out.skin = int(v.skin)
	for k in ["hairColor", "eyeColor"]:
		if _hex(v.get(k)):
			out[k] = v[k]
	if v.get("colors") is Array:
		var colors: Array = v.colors.filter(_hex).slice(0, 2)
		if not colors.is_empty():
			out.colors = colors
	if v.get("extras") is Array:
		var extras := EXTRAS.filter(func(e): return e in v.extras)
		if not extras.is_empty():
			out.extras = extras
	return out

## A PNG of at most 1,024 by 1,024 pixels and 256 KB as an Image, or null.
static func clean_portrait(b64u) -> Image:
	if not b64u is String or b64u.length() > PORTRAIT_BYTES * 4 / 3.0 + 1:
		return null
	var b = from_b64u(b64u)
	if b == null or b.size() < 33 or b.slice(0, 8) != PackedByteArray([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]):
		return null
	var w: int = b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]
	var h: int = b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]
	if w < 1 or h < 1 or w > 1024 or h > 1024:
		return null
	var image := Image.new()
	return image if image.load_png_from_buffer(b) == OK else null

# ---------------------------------------------------------------- rules

static func _fits(w: Dictionary, c: Dictionary) -> bool:
	return (not w.has("issuer") or w.issuer == c.issuer) and (not w.has("claim") or w.claim == c.id) \
		and (not w.has("category") or w.category == c.category) and (not w.has("tag") or w.tag in c.tags) \
		and c.mark >= w.get("min_mark", 1) and TRUST.find(c.trust) >= TRUST.find(w.get("min_trust", "device-signed"))

## What the checked claims mean in this game. Check the rules file itself with checkRules (../js) in your build.
static func apply_rules(file: Dictionary, claims: Array, boosts := true) -> Array:
	var out := []
	var best := {}
	for r in file.rules:
		var c = null
		for x in claims:
			if _fits(r.when, x) and (c == null or x.mark > c.mark):
				c = x
		if c == null:
			continue
		for e in r.then:
			if e.kind != "boost":
				out.append({"rule": r.id, "kind": e.kind, "item": e.item, "from": c.game, "mark": c.mark})
			elif boosts and file.get("single_player") == true:
				var amount: float = min(e.cap, MAX_BOOST, e.per_mark * c.mark)
				if amount > (best[e.item].amount if best.has(e.item) else 0.0):
					best[e.item] = {"rule": r.id, "kind": "boost", "item": e.item, "amount": amount, "from": c.game, "mark": c.mark}
	return out + best.values()
