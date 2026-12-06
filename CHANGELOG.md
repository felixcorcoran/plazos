# Cambios

Las dos implementaciones, `plazos-es` en npm y en PyPI, comparten número de versión y calendarios.

## Sin publicar

- La web pone el título de la pestaña en inglés cuando está en inglés.
- Una Action abre una issue para añadir las fiestas locales de Andalucía del año siguiente y para buscar correcciones del BOJA.

## 0.2.0

- Fiestas locales de los 785 municipios de Andalucía en 2026 y 2027, del BOJA: la resolución anual de la Dirección General de Trabajo y sus correcciones. Un municipio (`INE-29067`) las cuenta como inhábiles en los dos regímenes, y la explicación lo dice: «Inhábil en Málaga: fiesta local», con el enlace al BOJA.
- El aviso `no-local-holidays` solo sale si el plazo pasa por un año sin las fiestas de ese municipio, y dice cuáles.
- `municipalities()` lista los municipios con su nombre y su código del INE.
- En la web, al elegir Andalucía se puede escribir el municipio («malaga» vale) y se guarda en el enlace.

## 0.1.0

Primera versión.

- `deadline` en días hábiles, días naturales, meses y años, con la explicación de cada paso y su fuente.
- Regímenes administrativo (Ley 39/2015, artículo 30) y procesal civil (LEC, artículos 130, 133 y 135.5, con actuaciones urgentes).
- Varios territorios a la vez (artículo 30.6), islas de Canarias, Arán y municipios por su código del INE.
- `isBusinessDay`, `dayInfo`, `nonWorkingDays` y `electronicRegistryEffectiveDate` (artículo 31.2.b).
- El comando `plazos-es` en los dos paquetes, con la misma salida: la explicación, solo la fecha (`-q`) o el resultado en JSON (`--json`).
- Calendarios oficiales de 2024, 2025, 2026 y 2027, revisados día a día contra el BOE.
