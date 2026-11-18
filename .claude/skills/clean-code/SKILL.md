---
name: clean-code
description: Reglas de código limpio, modular y escalable para Cocinia. Úsala al escribir, refactorizar o revisar cualquier código del backend o frontend.
---

# Código limpio en Cocinia

- **Una responsabilidad por archivo y por función.** Funciones de menos de 30 líneas; archivos de menos de 200.
- **Nombres que explican.** Si necesitas un comentario para entender qué hace, renombra o divide.
- **Comentarios mínimos.** Una línea corta y solo para el porqué (decisión no obvia, workaround, regla de negocio). Sin docstrings largos ni comentarios que repitan el código.
- **Sin duplicación.** Extrae al tercer uso, no antes.
- **Dependencias hacia adentro.** Routers y componentes dependen de servicios y hooks; nunca al revés.
- **Fallar pronto y claro.** Valida en el borde (Pydantic, Zod) y lanza errores tipados.
- **Tipos estrictos.** Python con type hints; TypeScript en modo `strict` y sin `any`.
- **Sin números ni textos mágicos.** Constantes con nombre en un solo lugar.
- **Pruebas donde hay lógica.** Prueba comportamiento, no implementación.
- **Antes de terminar:** `make lint` y `make test` en verde.
