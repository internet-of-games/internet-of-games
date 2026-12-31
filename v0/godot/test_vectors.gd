# Copyright 2026 The Internet of Games contributors
# SPDX-License-Identifier: Apache-2.0
#
# godot --headless --path v0/godot --script test_vectors.gd [-- --write FILE]
# Checks every shared test file. With --write, also signs a claim for JavaScript to check.
extends SceneTree

const Lib := preload("carryfile.gd")
var failed := 0
var passed := 0

func _file(name: String) -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string(ProjectSettings.globalize_path("res://").path_join("../vectors/%s.json" % name)))

func _same(got, want, what: String) -> void:
	if str(got) == str(want):
		passed += 1
	else:
		failed += 1
		print("FAIL  %s\n      got  %s\n      want %s" % [what, got, want])

func _init() -> void:
	var v := _file("claims")
	for x in v.cases:
		var r := Lib.check_claim(x.input, v)
		_same("ok" if r.ok else r.reason, x.expect, "claim: " + x.name)
	var first := Lib.check_claim(v.cases[0].input, v)
	_same([first.id, first.tags, first.name, first.mark, first.trust], ["head-of-facilities", ["caretaker", "leader"], "Head of facilities", 5, "device-signed"], "claim contents")
	v = _file("cards")
	var cards := []
	for x in v.cases:
		var r := Lib.check_card(x.input, v)
		cards.append(r)
		_same("ok" if r.ok else r.reason, x.expect, "card: " + x.name)
	_same(cards[0].player, v.player.id, "player id")
	_same(cards[0].look.keys().size(), 8, "unknown look fields are dropped")
	_same([cards[1].claims.size(), cards[1].refused], [1, ["bad-signature"]], "one bad claim is left out")
	_same(cards[3].name, "Ro bin the Great and Terrible, R", "a hostile name is cleaned")
	_same(cards[4].name.length(), 7, "a Persian name keeps its joiner")
	_same([Lib.mark_for(0), Lib.mark_for(1), Lib.mark_for(3), Lib.mark_for(1000)], [0, 1, 2, 10], "marks")
	var rules := {"version": 0, "single_player": true, "rules": [{"id": "a", "when": {"tag": "caretaker"}, "then": [{"kind": "title", "item": "keeper"}, {"kind": "boost", "item": "cleaning", "per_mark": 0.01, "cap": 0.08, "earn_here": "Tidy 20 tide pools"}]}]}
	_same(Lib.apply_rules(rules, cards[0].claims).map(func(e): return e.get("amount", e.item)), ["keeper", 0.05], "rules")
	_same(Lib.apply_rules(rules, []), [], "a first-time player")
	var i := _file("issue")
	var made := Lib.make_claim(i.game, i.kid, i.key, i.holder, i.claim, int(i.now))
	_same(made.split("~").size(), 5, "a claim signed in Godot")
	var args := OS.get_cmdline_user_args()
	if args.size() == 2 and args[0] == "--write":
		FileAccess.open(args[1], FileAccess.WRITE).store_string(made)
	print("%d passed, %d failed" % [passed, failed])
	quit(1 if failed else 0)
