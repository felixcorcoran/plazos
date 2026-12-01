# plazos

[Read in English](README.en.md)

Librería para calcular cuándo vence un plazo legal en España. Dada una fecha y un plazo («10 días hábiles», «1 mes»), devuelve el último día para cumplirlo y explica cada día que cuenta o se salta, con su motivo y su fuente en el BOE.

Para TypeScript y Python (`plazos-es` en npm y PyPI), con los calendarios oficiales dentro y sin conexión a internet al calcular.

> **En desarrollo.** Esta es la base (hito M0): la aritmética de fechas, las pruebas compartidas y CI. El cálculo de plazos llega en M1. El plan está en el [diseño](docs/diseno.md#8-hitos).

## Por qué

«Diez días hábiles» excluye sábados, domingos y festivos, pero ¿cuáles? Los nacionales, los de la comunidad autónoma y los del municipio; si el interesado vive en un sitio y el órgano está en otro, los de los dos (artículo 30.6 de la Ley 39/2015). Un mes se cuenta de fecha a fecha, salvo que el mes de vencimiento no tenga ese día. Y en un juzgado agosto y del 24 de diciembre al 6 de enero no cuentan. Las librerías de festivos dicen qué días son festivos; ninguna calcula plazos con estas reglas.

## Así se usará

```ts
import { deadline } from "plazos-es";

const result = deadline({
  from: "2026-03-10", // día de la notificación
  amount: 10,
  unit: "business-days",
  regime: "administrative", // Ley 39/2015
  territories: ["ES-AN"], // Andalucía
});

result.lastDay; // "2026-03-24"
result.steps; // cada día contado o saltado, con el motivo y la fuente
```

## Qué hay dentro

- [Diseño](docs/diseno.md): alcance, reglas con su artículo, arquitectura, API, datos, calidad e hitos.
- [9 decisiones de arquitectura](docs/decisiones/README.md), cada una con su contexto y lo que se descartó.
- [Casos compartidos](conformance/README.md): las dos implementaciones pasan exactamente las mismas pruebas.

El código y los commits van en inglés; la documentación, en español ([decisión 0009](docs/decisiones/0009-codigo-en-ingles-documentacion-en-espanol.md)).

## Cómo está hecho

Lo construyo con [Claude Code](https://claude.com/claude-code) como asistente. Las decisiones son mías: qué construir, el diseño y cada decisión de arquitectura. Reviso cada cambio antes de que entre, y las reglas se contrastan con el texto del BOE.

## En local

```bash
npm ci && npm test --workspace plazos-es                    # TypeScript
cd packages/py && uv sync && uv run pytest                  # Python
```

## Licencia

MIT. Los calendarios proceden del Boletín Oficial del Estado, que se cita en cada día.
