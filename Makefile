.PHONY: setup api web test lint db-push db-seed db-test db-types db-images create-staff api-types index-knowledge eval-agent db-demo-history db-demo-service db-demo-reservations load-test demo-qr export-dataset train-data train-push train-status train-pull model-create model-card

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

# La CLI no vuelve a ejecutar un seed remoto ya aplicado aunque cambie: se ejecuta directo (es idempotente)
db-seed:
	set -a && . ./supabase/.env && uv run --no-project --with "psycopg[binary]>=3.3" python scripts/run_sql.py supabase/seed.sql

db-test:
	set -a && . ./supabase/.env && npx supabase@3.2.0 test db --remote "$$SUPABASE_DB_URL"

db-types:
	set -a && . ./supabase/.env && npx supabase@3.2.0 gen types typescript --remote "$$SUPABASE_DB_URL" --schema public > frontend/src/lib/database.types.ts
	cd frontend && npx prettier --write src/lib/database.types.ts

db-images:
	cd backend && uv run python -m scripts.upload_dish_images

# Uso: make create-staff ARGS='--email a@b.c --password xxxxxx --role admin --name "Admin"'
create-staff:
	cd backend && uv run python -m scripts.create_staff $(ARGS)

# Requiere la API corriendo (make api)
api-types:
	cd frontend && npx -y openapi-typescript@7.13.0 http://localhost:8000/openapi.json -o src/lib/api.types.ts

# Requieren GEMINI_API_KEY (embeddings) y la clave del proveedor a evaluar
index-knowledge:
	cd backend && uv run python -m scripts.index_knowledge

eval-agent:
	cd backend && uv run python -m scripts.eval_agent --provider $(or $(PROVIDER),gemini) $(ARGS)

# Pedidos servidos de ejemplo (30 días) para los reportes; ARGS=--clear los borra
db-demo-history:
	cd backend && uv run python -m scripts.demo_history $(ARGS)

# Servicio de hoy: pedidos en cada estado y visitas abiertas y cerradas; ARGS=--clear los borra
db-demo-service:
	cd backend && uv run python -m scripts.demo_service $(ARGS)

# Reservas de ejemplo pasadas y futuras; ARGS=--clear las borra
db-demo-reservations:
	cd backend && uv run python -m scripts.demo_reservations $(ARGS)

# Requiere la API corriendo. ARGS='--tables 10 --chat "¿Qué me recomiendas?"' (el chat gasta cuota)
load-test:
	cd backend && uv run python -m scripts.load_test $(ARGS)

# QR de la mesa de demo en mesa-demo.png (fuera de git). ARGS='--table 2 --base-url https://...'
demo-qr:
	cd backend && uv run python -m scripts.demo_qr $(ARGS)

# Dataset del RAG para el aula virtual: docs/evaluacion/dataset-rag.json
export-dataset:
	cd backend && uv run python -m scripts.export_dataset $(ARGS)

# Modelo propio (ver training/README.md). Requieren la CLI de Kaggle con token en ~/.kaggle
KAGGLE_KERNEL := alezzzandrov/cocinia-llama-sft
TRAIN_DATA := training/data/cocinia
OLLAMA ?= ollama

train-data:
	cd backend && uv run python -m scripts.training.build $(ARGS)
	cp backend/scripts/training/kaggle_shared/prompt_format.py backend/scripts/training/kaggle_shared/offline_eval.py training/kaggle/dataset-metadata.json $(TRAIN_DATA)/

train-push:
	kaggle datasets create -p $(TRAIN_DATA) || kaggle datasets version -p $(TRAIN_DATA) -m "Datos regenerados"
	kaggle kernels push -p training/kaggle --accelerator NvidiaTeslaT4

train-status:
	kaggle kernels status $(KAGGLE_KERNEL)

train-pull:
	kaggle kernels output $(KAGGLE_KERNEL) -p training/output

model-create:
	cd training && $(OLLAMA) create cocinia-llama -f Modelfile

# Ficha del modelo propio para el panel (lee training/output/metrics.json)
model-card:
	cd backend && uv run python -m scripts.training.model_card
