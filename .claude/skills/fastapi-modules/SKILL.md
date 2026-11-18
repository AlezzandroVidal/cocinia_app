---
name: fastapi-modules
description: Patrón de módulos del backend FastAPI de Cocinia. Úsala al crear o modificar endpoints, servicios, esquemas o dependencias.
---

# Módulos FastAPI

Cada feature vive en `backend/app/modules/<feature>/`:

```
router.py    Endpoints. Solo valida entrada, llama al servicio y devuelve el esquema.
schemas.py   Modelos Pydantic de entrada y salida.
service.py   Lógica de negocio y acceso a Supabase. Sin dependencias de FastAPI.
```

## Reglas

- Registra el router en `app/main.py` con prefijo `/api/v1/<feature>`.
- Autenticación y rol con dependencias de `app/core/deps.py` (`get_actor`, `require_roles(...)`). Nunca leas headers a mano en un router.
- Todo acceso a datos filtra por `actor.restaurant_id`. Sin excepción.
- El cliente de Supabase es síncrono: envuélvelo con `run_db` (`app/db/client.py`) para no bloquear el event loop.
- Errores de dominio con `HTTPException` en el router o excepciones propias mapeadas en `core/errors.py`.
- Configuración solo desde `get_settings()`.
- Cada módulo nuevo trae pruebas en `backend/tests/` con el servicio probado sin red (cliente falso).
