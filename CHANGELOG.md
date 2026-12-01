# Cambios

Las dos implementaciones, `plazos-es` en npm y en PyPI, comparten número de versión y calendarios.

## 0.1.0

Primera versión.

- `deadline` en días hábiles, días naturales, meses y años, con la explicación de cada paso y su fuente.
- Regímenes administrativo (Ley 39/2015, artículo 30) y procesal civil (LEC, artículos 130, 133 y 135.5, con actuaciones urgentes).
- Varios territorios a la vez (artículo 30.6), islas de Canarias, Arán y municipios por su código del INE.
- `isBusinessDay`, `dayInfo`, `nonWorkingDays` y `electronicRegistryEffectiveDate` (artículo 31.2.b).
- El comando `plazos-es` en los dos paquetes, con la misma salida: la explicación, solo la fecha (`-q`) o el resultado en JSON (`--json`).
- Calendarios oficiales de 2024, 2025, 2026 y 2027, revisados día a día contra el BOE.
