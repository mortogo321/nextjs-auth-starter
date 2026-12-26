.PHONY: setup lint test web github up down smoke

setup:
	bun install --frozen-lockfile

lint:
	bun run lint && bun run typecheck

test:
	bun run test

# New keys, only if there is no .env yet
.env:
	scripts/create-env.sh

# To work on the code, run "make web" and "make github" in two terminals
web: .env
	bun run --env-file=.env dev

github: .env
	bun run github

up: .env
	docker compose up --build --wait --remove-orphans

down:
	docker compose down --remove-orphans

# Needs the running app, with the stand-in: make up
smoke: .env
	bunx playwright install --only-shell chromium
	bun run --env-file=.env smoke
