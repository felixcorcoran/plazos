# 0005. Los datos salen del BOE, se revisan y nunca se suponen

Estado: Aceptada. Fecha: 01/12/2026.

> Nota (01/12/2026), al implementarla: la Action [`boe-calendar.yml`](../../.github/workflows/boe-calendar.yml) se ejecuta cada lunes de octubre a enero. Busca la resolución en el sumario diario de la API de datos abiertos del BOE (`/datosabiertos/api/boe/sumario/AAAAMMDD`), por su título, de la fecha más reciente hacia atrás. Guarda su XML en `tools/boe/fixtures`, genera el JSON del año y abre un pull request con una tabla de todos los días y una lista para revisarlos contra el BOE. Si el repositorio no deja a las Actions abrir pull requests, abre una issue con el enlace a la rama.

## Contexto

Cada año, la Secretaría de Estado de Función Pública publica en el BOE el calendario de días inhábiles de la Administración General del Estado (para 2026, la [Resolución de 18 de noviembre de 2025, BOE-A-2025-23702](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-23702)). Recoge los inhábiles nacionales y los de cada comunidad autónoma, mes a mes, y en notas los de las islas de Canarias. Los locales los fija cada comunidad en su calendario (artículo 30.7 de la Ley 39/2015).

El BOE ofrece esos textos en su [API de datos abiertos](https://www.boe.es/datosabiertos/), y su anexo sigue siempre la misma forma: «Día 19: Inhábil en las Comunidades Autónomas de Galicia, de la Región de Murcia…».

## Decisión

- **Fuente oficial única para los nacionales y autonómicos**: la resolución anual del BOE. Cada día guarda la referencia de la resolución de la que sale.
- **Un lector automático propone, una persona revisa**: una GitHub Action programada lee la resolución nueva, genera el JSON del año y abre un pull request. No se publica una versión nueva sin revisarlo contra el BOE.
- **Si se pide un año sin datos, error claro**, con el año y lo que hay disponible. La librería nunca calcula como si un año sin datos no tuviera festivos.
- **Los festivos locales llegan por comunidades**, empezando por una, cada uno con la referencia de su boletín autonómico. Mientras tanto, quien la usa puede añadir días con `extraNonWorkingDays`. Andalucía llegó en la versión 0.2.0 ([decisión 0010](0010-festivos-locales-de-andalucia.md)).
- **Datos de 2024 en adelante.**

## Consecuencias

- Cada día inhábil se puede comprobar en el BOE desde el propio resultado.
- Un error del lector no llega a nadie sin pasar por una revisión.
- Mientras no estén los festivos locales de un municipio, un plazo allí puede salir un día antes de lo debido. La documentación lo explica, y por eso existe `extraNonWorkingDays`.

## Alternativas descartadas

- **Tomar los festivos de una librería genérica** (por ejemplo `date-holidays`): sus datos no siempre coinciden con el calendario de inhábiles a efectos de plazos, que es el que manda, y no citan la fuente.
- **Publicar automáticamente lo que extraiga el lector**: un cambio de formato en el BOE produciría datos erróneos sin que nadie lo viera.
