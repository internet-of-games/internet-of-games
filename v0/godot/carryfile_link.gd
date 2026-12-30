# Copyright 2026 The Internet of Games contributors
# SPDX-License-Identifier: Apache-2.0
#
# Carryfile Link v0 (EXPERIMENTAL) for Godot 4: talk to the player's Carryfile app on this computer.
# Add it as a node, then `await` its calls. null means there's no app, or the player said no; neither is an error.
class_name CarryfileLink
extends Node

const PORTS := [47391, 47392, 47393, 47394]
var base := ""
## Set this to stop waiting for the player (your Cancel button).
var cancelled := false

func _call(url: String, method: int, body = null, token := "", timeout := 2.0) -> Variant:
	var http := HTTPRequest.new()
	http.timeout = timeout
	http.max_redirects = 0
	http.body_size_limit = 1000000
	add_child(http)
	var headers := ["carryfile-link: 0", "content-type: application/json"]
	if token != "":
		headers.append("authorization: Bearer " + token)
	var r = null
	if http.request(url, headers, method, "" if body == null else JSON.stringify(body)) == OK:
		var done: Array = await http.request_completed
		if done[0] == HTTPRequest.RESULT_SUCCESS and done[1] == 200:
			r = JSON.parse_string(done[3].get_string_from_utf8())
	http.queue_free()
	return r if r is Dictionary else null

## Look for the app. Returns false when there is none.
func find_app(ports := PORTS) -> bool:
	for port in ports:
		var url := "http://127.0.0.1:%d" % port
		var r = await _call(url + "/carryfile", HTTPClient.METHOD_GET, null, "", 0.5)
		if r != null and r.get("carryfile_link") == 0:
			base = url
			return true
	return false

func _decided(path: String, token := "") -> Variant:
	cancelled = false
	while not cancelled:
		var r = await _call(base + path, HTTPClient.METHOD_GET, null, token)
		if r == null or r.get("state") == "no":
			return null
		if r.get("state") == "yes":
			return r
		await get_tree().create_timer(0.5).timeout
	return null

static func pairing_code() -> String:
	var n := Crypto.new().generate_random_bytes(4).decode_u32(0) % 1000000
	return ("%06d" % n).insert(3, "-")

## Show `code` on screen while this waits. Returns {token, player}. Keep the token out of cloud saves.
func pair(manifest: Dictionary, code: String) -> Variant:
	var r = await _call(base + "/pair", HTTPClient.METHOD_POST, {"game": manifest, "code": code})
	return null if r == null else await _decided("/pair/" + r.pair)

## Returns the card's text. Check it with Carryfile.check_card, with the same nonce.
func ask(token: String, nonce: String, want: Array, why: String) -> Variant:
	var r = await _call(base + "/ask", HTTPClient.METHOD_POST, {"nonce": nonce, "want": want, "why": why}, token)
	if r == null:
		return null
	r = await _decided("/ask/" + r.ask, token)
	return null if r == null else r.get("card")

## Offer achievements. `make` is func(claim, holder_key) -> String (use Carryfile.make_claim). Returns how many were kept.
func give(token: String, claims: Array, make: Callable) -> Variant:
	var r = await _call(base + "/give", HTTPClient.METHOD_POST, {"claims": claims}, token)
	if r == null:
		return null
	var id: String = r.give
	r = await _decided("/give/" + id, token)
	if r == null:
		return null
	var copies := []
	for i in claims.size():
		copies.append(r.keys[i].map(func(k): return make.call(claims[i], k)))
	r = await _call(base + "/give/" + id, HTTPClient.METHOD_PUT, {"claims": copies}, token, 10.0)
	return null if r == null else int(r.kept)

func unlink(token: String) -> bool:
	return await _call(base + "/pair", HTTPClient.METHOD_DELETE, null, token) != null
