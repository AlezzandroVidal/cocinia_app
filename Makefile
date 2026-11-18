.PHONY: setup api web test lint db-push db-seed

setup:
	cd backend && uv sync
	cd frontend && npm install

api:
	cd backend && uv run uvicorn app.main:app --reload --port 8000

web:
	cd frontend && npm run dev -- --host

test:
	cd backend && uv run pytest
	cd frontend && npm run test

lint:
	cd backend && uv run ruff check . && uv run ruff format --check .
	cd frontend && npm run lint && npm run typecheck

db-push:
	set -a && . ./supabase/.env && npx supabase@3.2.0 db push --remote "$$SUPABASE_DB_URL"

db-seed:
	set -a && . ./supabase/.env && npx supabase@3.2.0 db push --remote "$$SUPABASE_DB_URL" --include-seed
