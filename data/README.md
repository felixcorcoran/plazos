# Calendarios oficiales

Un archivo JSON por año con los días inhábiles a efectos de cómputo de plazos. Cada día cita la publicación oficial de la que sale ([decisión 0005](../docs/decisiones/0005-los-datos-salen-del-boe.md)).

Los sábados, los domingos y las reglas propias de cada régimen (agosto o del 24 de diciembre al 6 de enero en procesal civil) no están aquí: los aplica la librería.

## Formato

```json
{
  "year": 2026,
  "sources": {
    "BOE-A-2025-23702": {
      "title": "…",
      "url": "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-23702"
    }
  },
  "days": [
    {
      "date": "2026-03-19",
      "in": ["ES-GA", "ES-MC", "ES-NC", "ES-PV", "ES-VC"],
      "source": "BOE-A-2025-23702"
    },
    {
      "date": "2026-06-17",
      "in": ["ES-CT-ARAN"],
      "note": "Fiesta de Arán",
      "source": "BOE-A-2025-23702"
    }
  ]
}
```

- `in`: dónde es inhábil. Vale para ese territorio y todos los que cuelgan de él ([`territories.json`](territories.json)): `ES` es todo el país.
- `except`: territorios de dentro donde no lo es. Por ejemplo, el 26 de diciembre de 2024 es inhábil en Cataluña salvo en Arán, que lo cambia por el 17 de junio.
- `note`: aclaración del boletín (fiestas insulares de Canarias, Fiesta de Arán).

## De dónde sale cada año

| Año  | Resolución                                                                    | Revisión                                     |
| ---- | ----------------------------------------------------------------------------- | -------------------------------------------- |
| 2024 | [BOE-A-2023-23637](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2023-23637) | Revisado día a día contra el BOE, 01/12/2026 |
| 2025 | [BOE-A-2024-26935](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2024-26935) | Revisado día a día contra el BOE, 01/12/2026 |
| 2026 | [BOE-A-2025-23702](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-23702) | Revisado día a día contra el BOE, 01/12/2026 |
| 2027 | [BOE-A-2026-23826](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-23826) | Revisado día a día contra el BOE, 01/12/2026 |

Los genera el lector [`tools/boe/parse_resolution.py`](../tools/boe/parse_resolution.py) a partir del XML de cada resolución, guardado en `tools/boe/fixtures/`. Una prueba comprueba que el lector reproduce exactamente estos archivos.

Las notas de cada resolución sobre qué fiesta es «recuperable» (Cataluña y la Comunitat Valenciana) son de calendario laboral y no cambian los días inhábiles del anexo, así que no se leen.

## Festivos locales

Los de los municipios de Andalucía, en `local/ES-AN/<año>.json` ([decisión 0010](../docs/decisiones/0010-festivos-locales-de-andalucia.md)). Cada municipio, por su código del INE, con sus días y el boletín del que salen:

```json
{
  "year": 2026,
  "region": "ES-AN",
  "sources": {
    "BOJA-2025-197-28": {
      "title": "Resolución de 6 de octubre de 2025, …",
      "url": "https://www.juntadeandalucia.es/boja/2025/197/28"
    }
  },
  "municipalities": {
    "INE-29067": {
      "days": ["2026-08-19", "2026-09-08"],
      "source": "BOJA-2025-197-28"
    }
  }
}
```

Un municipio que no está en el archivo de un año no comunicó sus fiestas, o aún no se han publicado: el resultado avisa. Los nombres de los 785 municipios, con su código, están en [`municipalities/ES-AN.json`](municipalities/ES-AN.json).

| Año  | Resolución y correcciones (BOJA)                                                                                                                                                                                                                                                                                                             | Municipios | Revisión                                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------- |
| 2026 | [2025/197/28](https://www.juntadeandalucia.es/boja/2025/197/28), corregida por [2025/247/46](https://www.juntadeandalucia.es/boja/2025/247/46), [2026/32/52](https://www.juntadeandalucia.es/boja/2026/32/52), [2026/33/31](https://www.juntadeandalucia.es/boja/2026/33/31) y [2026/79/19](https://www.juntadeandalucia.es/boja/2026/79/19) | 774 de 785 | Las capitales, cada corrección y una muestra al azar contra el BOJA, 05/12/2026 |
| 2027 | [2026/210/25](https://www.juntadeandalucia.es/boja/2026/210/25)                                                                                                                                                                                                                                                                              | 766 de 785 | Las capitales y una muestra al azar contra el BOJA, 05/12/2026                  |

Los genera el lector [`tools/boja/parse_fiestas.py`](../tools/boja/parse_fiestas.py) a partir del texto de cada publicación, guardado en `tools/boja/fixtures/`. Una prueba comprueba que el lector reproduce exactamente estos archivos. Para añadir una corrección: guarda su texto (`pdftotext -layout`) en `fixtures/`, añádela al año en `tools/boja/sources.json` y ejecuta `python tools/boja/parse_fiestas.py <año> > data/local/ES-AN/<año>.json`.

## Lo que aún no está

Los festivos locales fuera de Andalucía. Los fija cada comunidad en su calendario (artículo 30.7 de la Ley 39/2015); mientras no estén, se pueden pasar en `extraNonWorkingDays` y el resultado avisa.

Después de cambiar algo aquí, `python tools/sync_data.py` lo copia a los dos paquetes.
