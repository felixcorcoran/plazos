# plazos-es

Calcula cuándo vence un plazo legal en España y explica cada día que cuenta o se salta, con su fuente en el BOE. Días hábiles, naturales, meses y años, según la Ley 39/2015 (administrativo) o la Ley de Enjuiciamiento Civil (procesal civil), con los calendarios oficiales de 2024 a 2027 dentro del paquete. Sin dependencias y sin conexión a internet al calcular.

_Works out when a legal deadline in Spain runs out, and explains every day it counted or skipped. English explanations with `language="en"`._

```bash
pip install plazos-es
```

```python
from plazos_es import deadline

result = deadline(
    from_="2026-03-10",  # día de la notificación (from es palabra reservada)
    amount=10,
    unit="business-days",  # "business-days" | "calendar-days" | "months" | "years"
    regime="administrative",  # Ley 39/2015; o "civil-procedure" (LEC)
    territories=["ES-AN"],  # comunidad, isla o "INE-29067" (municipio); varios = art. 30.6
)

result.last_day  # "2026-03-24"
for step in result.steps:
    print(step.date, step.text)
```

Desde la terminal: `plazos-es 2026-03-10 10 business-days -r administrative -t ES-AN` o `python -m plazos_es …` (`--help` para el resto).

También: `is_business_day`, `day_info`, `non_working_days` y `electronic_registry_effective_date` (artículo 31.2.b).

Documentación, reglas con su artículo, territorios y limitaciones: https://github.com/felixcorcoran/plazos

MIT. Los calendarios proceden del Boletín Oficial del Estado.
