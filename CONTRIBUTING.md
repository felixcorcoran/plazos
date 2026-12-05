# Contribuir

Gracias por querer mejorar `plazos`. Lo más útil, por orden:

1. **Avisar de un día mal**: un festivo que falta o sobra, o un plazo que no da lo que debería. Abre una issue con la plantilla «Un plazo o un día inhábil no cuadra» y el enlace al boletín oficial que lo dice.
2. **Festivos locales**: los de Andalucía ya están ([decisión 0010](docs/decisiones/0010-festivos-locales-de-andalucia.md)); las demás comunidades, una a una, con un lector como `tools/boja/`. Cada día tiene que llevar la referencia de su boletín. Si ves una corrección del BOJA que falta, abre una issue con el enlace.
3. **Código**: arreglos y mejoras, con sus pruebas.

## Reglas del proyecto

- **Cada dato con su fuente oficial.** No se añade un día inhábil que no salga de un boletín oficial, y se revisa contra él ([decisión 0005](docs/decisiones/0005-los-datos-salen-del-boe.md)).
- **Las dos implementaciones a la vez.** Un cambio de comportamiento se hace en TypeScript y en Python, con un caso nuevo en `conformance/` que las dos pasan igual ([decisión 0002](docs/decisiones/0002-dos-implementaciones-y-casos-compartidos.md)). Un caso de plazo lleva en `why` la cuenta hecha a mano.
- **Código y commits en inglés; documentación en español** ([decisión 0009](docs/decisiones/0009-codigo-en-ingles-documentacion-en-espanol.md)). Las explicaciones de los resultados, en los dos idiomas.
- **Una decisión de diseño nueva**, como un régimen o un formato de datos, va con su documento en `docs/decisiones/`.

## En local

```bash
npm ci
npm test --workspace plazos-es                  # TypeScript
npm run web:typecheck && npm run web:build      # la calculadora
cd packages/py && uv sync && uv run pytest && uv run ruff check && uv run mypy
uv run pytest ../../tools/boe                   # el lector del BOE
npx prettier --check .                          # formato
```

Si cambias algo en `data/`, ejecuta `python tools/sync_data.py` para copiarlo a los dos paquetes; el CI comprueba que estén al día.
