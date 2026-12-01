# plazos-es

Calcula cuándo vence un plazo legal en España y explica cada día que cuenta o se salta, con su fuente en el BOE. Días hábiles, naturales, meses y años, según la Ley 39/2015 (administrativo) o la Ley de Enjuiciamiento Civil (procesal civil), con los calendarios oficiales de 2024 a 2027 dentro del paquete. Sin dependencias y sin conexión a internet al calcular.

_Works out when a legal deadline in Spain runs out, and explains every day it counted or skipped. English explanations with `language: "en"`._

```bash
npm install plazos-es
```

```ts
import { deadline } from "plazos-es";

const result = deadline({
  from: "2026-03-10", // día de la notificación
  amount: 10,
  unit: "business-days", // "business-days" | "calendar-days" | "months" | "years"
  regime: "administrative", // Ley 39/2015; o "civil-procedure" (LEC)
  territories: ["ES-AN"], // comunidad, isla o "INE-29067" (municipio); varios = art. 30.6
});

result.lastDay; // "2026-03-24"
for (const step of result.steps) console.log(step.date, step.text);
// 2026-03-10 Notificación o publicación el 10 de marzo de 2026. Plazo de 10 días hábiles; …
// 2026-03-11 Día hábil 1 de 10
// 2026-03-14 Sábado
// …
```

Desde la terminal: `npx plazos-es 2026-03-10 10 business-days -r administrative -t ES-AN` (`--help` para el resto).

También: `isBusinessDay`, `dayInfo`, `nonWorkingDays` y `electronicRegistryEffectiveDate` (artículo 31.2.b).

Documentación, reglas con su artículo, territorios y limitaciones: https://github.com/felixcorcoran/plazos

MIT. Los calendarios proceden del Boletín Oficial del Estado.
