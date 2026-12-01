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

## Lo que aún no está

Los festivos locales de cada municipio. Los fija cada comunidad en su calendario (artículo 30.7 de la Ley 39/2015); mientras no estén, se pueden pasar en `extraNonWorkingDays` y el resultado avisa.

Después de cambiar algo aquí, `python tools/sync_data.py` lo copia a los dos paquetes.
