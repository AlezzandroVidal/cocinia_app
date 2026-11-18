#!/usr/bin/env bash
set -euo pipefail

pip install --user --upgrade uv
export PATH="$HOME/.local/bin:$PATH"

make setup
bash scripts/install-skills.sh || echo "Skills externas no instaladas; ejecuta scripts/install-skills.sh luego."

[ -f backend/.env ] || cp backend/.env.example backend/.env
[ -f frontend/.env ] || cp frontend/.env.example frontend/.env
[ -f supabase/.env ] || cp supabase/.env.example supabase/.env
echo "Listo. Completa backend/.env, frontend/.env y supabase/.env con tus claves de Supabase y LLM."
