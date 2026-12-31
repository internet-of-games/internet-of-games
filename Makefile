# Copyright 2026 The Internet of Games contributors
# SPDX-License-Identifier: Apache-2.0
#
# Run `make help` to list targets. The docs tools use Python 3 and the v0 and app tests use Node 22 or later, with no extra packages.

.PHONY: help check test test-godot next work questions index external overlap

help: ## Show available targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | sed -E 's/:.*## /\t/'

check: ## Validate links, IDs, front matter, indexes, quotation lengths and the secrets scan (run before every commit)
	python3 tools/docs.py check

test: ## Run the checker's unit tests, the v0 JavaScript tests and the Carryfile app's tests
	python3 -m unittest discover -s tools -p 'test_*.py'
	node --test v0/js/test/*.test.mjs app/test/*.test.mjs
	CARRYFILE_APP=$(CURDIR)/app/test/as-dev-app.mjs node --test v0/js/test/*.test.mjs

test-godot: ## Run the v0 Godot library against the shared test files: make test-godot GODOT=/path/to/godot
	"$(or $(GODOT),godot)" --headless --quit-after 1000 --path v0/godot --script test_vectors.gd

next: ## Show the next free problem and decision IDs
	python3 tools/docs.py next

work: ## List unclaimed problems in roadmap order
	python3 tools/docs.py work

questions: ## List every open question with its ID
	python3 tools/docs.py questions

index: ## Print a JSON map of problems and decisions (handy for agents)
	python3 tools/docs.py index

external: ## Check external links (needs network; not run in CI)
	python3 tools/docs.py external

overlap: ## Find text shared word for word with a saved source page: make overlap SOURCE=page.html [FILES="docs/x.md"]
	python3 tools/docs.py overlap "$(SOURCE)" $(if $(FILES),--in $(FILES),)
