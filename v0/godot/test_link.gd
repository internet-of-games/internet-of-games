# Copyright 2026 The Internet of Games contributors
# SPDX-License-Identifier: Apache-2.0
#
# Start `node v0/js/dev-app.mjs --yes --port 47399 --file /tmp/me.json` first, then:
# godot --headless --path v0/godot --script test_link.gd -- 47399
extends SceneTree

const Lib := preload("carryfile.gd")
const Link := preload("carryfile_link.gd")

func _init() -> void:
	_run.call_deferred()

func _run() -> void:
	var issue: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(ProjectSettings.globalize_path("res://").path_join("../vectors/issue.json")))
	var trusted: Array = JSON.parse_string(FileAccess.get_file_as_string(ProjectSettings.globalize_path("res://").path_join("../vectors/claims.json"))).trusted
	var link := Link.new()
	root.add_child(link)
	var none: bool = await link.find_app([1])
	var found: bool = await link.find_app([int(OS.get_cmdline_user_args()[0])])
	var a = await link.pair(trusted[0], Link.pairing_code())
	var make := func(claim, holder): return Lib.make_claim(issue.game, issue.kid, issue.key, holder, claim, int(Time.get_unix_time_from_system()))
	var kept = await link.give(a.token, [issue.claim], make)
	var ants := {"carryfile_game": 0, "id": "https://ants.example/game", "name": "Example Ants"}
	var b = await link.pair(ants, Link.pairing_code())
	var nonce := Lib.new_nonce()
	var card := Lib.check_card(await link.ask(b.token, nonce, ["name", "claims"], "To greet you"),
		{"trusted": trusted, "aud": ants.id, "nonce": nonce, "now": int(Time.get_unix_time_from_system())})
	var gone: bool = await link.unlink(b.token)
	var after = await link.ask(b.token, nonce, ["name"], "Still there?")
	var good: bool = not none and found and kept == 1 and a.player != b.player and card.ok and card.name == "Practice Player" \
		and card.claims.size() == 1 and card.claims[0].mark == 5 and gone and after == null
	print("link: ", "passed" if good else "FAILED %s" % [[none, found, kept, card, gone, after]])
	quit(0 if good else 1)
