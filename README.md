# plazos

[Read in English](README.en.md)

[![CI](https://github.com/felixcorcoran/plazos/actions/workflows/ci.yml/badge.svg)](https://github.com/felixcorcoran/plazos/actions/workflows/ci.yml) [![npm](https://img.shields.io/npm/v/plazos-es)](https://www.npmjs.com/package/plazos-es) [![PyPI](https://img.shields.io/pypi/v/plazos-es)](https://pypi.org/project/plazos-es/) [![MIT](https://img.shields.io/badge/licencia-MIT-blue)](LICENSE)

Calcula cuándo vence un plazo legal en España. Dada una fecha y un plazo («10 días hábiles», «1 mes»), devuelve el último día para cumplirlo y explica cada día que cuenta o se salta, con su motivo y su fuente en el BOE.

Para TypeScript y Python (`plazos-es` en npm y PyPI), sin dependencias, con los calendarios oficiales de 2024 a 2027 y las fiestas locales de los municipios de Andalucía dentro y sin conexión a internet al calcular. Y una [calculadora web](https://felixcorcoran.github.io/plazos/) que la usa en el navegador.

## Por qué

«Diez días hábiles» excluye sábados, domingos y festivos, pero ¿cuáles? Los nacionales, los de la comunidad autónoma y los del municipio; si el interesado vive en un sitio y el órgano está en otro, los de los dos (artículo 30.6 de la Ley 39/2015). Un mes se cuenta de fecha a fecha, salvo que el mes de vencimiento no tenga ese día. Y en un juzgado agosto y del 24 de diciembre al 6 de enero no cuentan. Las librerías de festivos dicen qué días son festivos; ninguna calcula plazos con estas reglas.

## Uso

```bash
npm install plazos-es      # TypeScript / JavaScript
pip install plazos-es      # Python
```

```ts
import { deadline } from "plazos-es";

const result = deadline({
  from: "2026-03-10", // día de la notificación o publicación
  amount: 10,
  unit: "business-days", // "business-days" | "calendar-days" | "months" | "years"
  regime: "administrative", // Ley 39/2015, o "civil-procedure" (LEC)
  territories: ["ES-GA"], // Galicia
});

result.lastDay; // "2026-03-25"
result.steps.map((s) => `${s.date} ${s.text}`);
// 2026-03-10 Notificación o publicación el 10 de marzo de 2026. Plazo de 10 días hábiles; se cuenta desde el día siguiente (art. 30.3).
// 2026-03-11 Día hábil 1 de 10
// …
// 2026-03-19 Inhábil en Galicia          ← con su fuente: BOE-A-2025-23702
// …
// 2026-03-25 Último día del plazo: 25 de marzo de 2026
```

```python
from plazos_es import deadline

result = deadline(
    from_="2026-03-10",  # from es palabra reservada en Python
    amount=10,
    unit="business-days",
    regime="administrative",
    territories=["ES-GA"],
)
result.last_day  # "2026-03-25"
```

Las dos implementaciones dan el mismo resultado y la misma explicación, palabra por palabra: pasan las mismas [pruebas compartidas](conformance/README.md).

### Qué se puede pedir

| Opción                | Valores                                                                                                                                                                                                                                                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `unit`                | `business-days` (hábiles), `calendar-days` (naturales), `months`, `years`                                                                                                                                                                                                                          |
| `regime`              | `administrative`: Ley 39/2015, artículo 30. `civil-procedure`: LEC, artículos 130, 133 y 135.5. Obligatorio, sin valor por defecto                                                                                                                                                                 |
| `territories`         | Una lista. Comunidades (`ES-AN`, `ES-MD`… códigos ISO 3166-2), islas de Canarias (`ES-CN-TF`, `ES-CN-GC`…), Arán (`ES-CT-ARAN`) o municipios por su código del INE (`INE-29067`, Málaga: con sus fiestas locales en Andalucía). Con varios, un día inhábil en cualquiera no cuenta (artículo 30.6) |
| `extraNonWorkingDays` | Días inhábiles que no están en los datos, como los festivos locales fuera de Andalucía                                                                                                                                                                                                             |
| `language`            | `es` (por defecto) o `en`, para la explicación                                                                                                                                                                                                                                                     |
| `urgent`              | Procesal civil: actuaciones urgentes, en las que agosto cuenta (artículo 133.2)                                                                                                                                                                                                                    |

El resultado trae `lastDay`, `steps` (cada día con su motivo y su fuente), `warnings` (lo que puede faltar, como los festivos locales de un año o una comunidad que aún no están) y, en procesal civil, `filingGrace`: hasta las 15:00 del día hábil siguiente aún se puede presentar un escrito (artículo 135.5).

También: `municipalities()` (los 785 municipios de Andalucía con su nombre y su código), `isBusinessDay`, `dayInfo` (si un día cuenta y por qué), `nonWorkingDays` (los inhábiles de un año) y `electronicRegistryEffectiveDate` (lo presentado en el registro electrónico en día inhábil cuenta desde el primer hábil siguiente, artículo 31.2.b).

Los errores llevan un código estable para tratarlos: `no-data-for-year`, `unknown-territory`, `invalid-date`, `invalid-amount`, `invalid-regime`, `invalid-unit`, `no-territory`.

### Desde la terminal

Los dos paquetes traen el comando `plazos-es`, con la misma salida:

```console
$ npx plazos-es 2026-03-10 10 business-days -r administrative -t ES-GA
Vence el 2026-03-25.

2026-03-10  Notificación o publicación el 10 de marzo de 2026. Plazo de 10 días hábiles; se cuenta desde el día siguiente (art. 30.3).
2026-03-11  Día hábil 1 de 10
…
2026-03-19  Inhábil en Galicia (BOE-A-2025-23702)
…
2026-03-25  Último día del plazo: 25 de marzo de 2026
```

Con `pipx run plazos-es` o `uvx plazos-es` en Python. `-q` escribe solo la fecha, `--json` el resultado entero y `--lang en` la explicación en inglés; `plazos-es --help` lista el resto.

## Lo que no hace

- **Festivos locales fuera de Andalucía**: aún no están en los datos. Se pasan en `extraNonWorkingDays`, y el resultado avisa cuando el territorio es un municipio. En Andalucía están los de 2026 y 2027; un plazo que pasa por otro año también avisa.
- **Años sin calendario publicado**: da un error, nunca supone que no hay festivos. El calendario de cada año llega con una versión nueva.
- **Plazos por horas**, otros órdenes jurisdiccionales (contencioso, social) y plazos sustantivos del Código Civil (prescripción, caducidad).
- **Normas especiales**: aplica la regla general de cada ley. Si una ley concreta dice otra cosa, manda esa ley. No es asesoramiento jurídico.

## Los datos

Salen de la resolución anual del BOE con el calendario de días inhábiles a efectos de cómputo de plazos. Cada día inhábil guarda la referencia del BOE de la que sale, y los cuatro años se han revisado día a día ([data/](data/README.md)). Las fiestas locales de Andalucía salen del BOJA: la resolución anual de la Dirección General de Trabajo y sus correcciones, leídas por `tools/boja/` y revisadas contra el boletín. Cada otoño, una GitHub Action busca la resolución del año siguiente en el BOE y propone los datos en un pull request para revisarlos.

## Qué hay dentro

- [Diseño](docs/diseno.md): alcance, reglas con su artículo, arquitectura, API, datos, calidad e hitos.
- [10 decisiones de arquitectura](docs/decisiones/README.md), cada una con su contexto y lo que se descartó.
- `packages/js` y `packages/py`: las dos implementaciones. `web/`: la calculadora. `tools/boe/` y `tools/boja/`: los lectores del BOE y del BOJA.
- [Cómo contribuir](CONTRIBUTING.md): avisar de un día mal, festivos locales y las reglas del proyecto.
- [Cómo publicar](docs/publicar.md): la web, npm, PyPI y la revisión de cada año.

El código y los commits van en inglés; la documentación, en español ([decisión 0009](docs/decisiones/0009-codigo-en-ingles-documentacion-en-espanol.md)).

## Cómo está hecho

Lo construyo con [Claude Code](https://claude.com/claude-code) como asistente. Las decisiones son mías: qué construir, el diseño y cada decisión de arquitectura. Reviso cada cambio antes de que entre, y las reglas y los datos se contrastan con el texto del BOE.

## En local

```bash
npm ci
npm test --workspace plazos-es          # TypeScript
npm run web:build                       # calculadora en web/dist
cd packages/py && uv sync && uv run pytest && uv run pytest ../../tools/boe   # Python y el lector del BOE
python tools/sync_data.py               # tras cambiar data/: copia los calendarios a los dos paquetes
```

## Licencia

MIT. Los calendarios proceden del Boletín Oficial del Estado, que se cita en cada día.
