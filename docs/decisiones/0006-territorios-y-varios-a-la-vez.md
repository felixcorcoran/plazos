# 0006. Territorios con códigos estándar, y varios a la vez

Estado: Aceptada. Fecha: 01/12/2026.

> Nota (01/12/2026), al implementarla: los códigos de islas son `ES-CN-HI` (El Hierro), `ES-CN-FV`, `ES-CN-GC`, `ES-CN-GO` (La Gomera), `ES-CN-LP`, `ES-CN-LZ`, `ES-CN-GR` (La Graciosa) y `ES-CN-TF`, y Arán es `ES-CT-ARAN`; están en `data/territories.json`. Un municipio `INE-` sabe su comunidad por las dos primeras cifras, que son la provincia: no hace falta una tabla de 8.000 municipios para aplicar los festivos nacionales y autonómicos. No sabe su isla ni si está en Arán: el resultado avisa de que faltan los festivos locales y, en Canarias, de que conviene indicar la isla.

## Contexto

Un día puede ser inhábil en todo el país, en una comunidad autónoma, en una isla (Canarias) o en un municipio. Y el artículo 30.6 de la Ley 39/2015 dice que si un día es hábil donde vive el interesado e inhábil en la sede del órgano, o al revés, es inhábil en todo caso. En cambio, para el registro electrónico solo cuenta el calendario de su sede (artículo 31.3).

## Decisión

- **Códigos ISO 3166-2 para comunidades y ciudades autónomas**: `ES-AN` (Andalucía), `ES-MD` (Madrid), `ES-CE` (Ceuta)…
- **Islas y municipios con códigos propios y documentados**: islas como `ES-CN-TF` (Tenerife); municipios con el código del INE, `INE-29067` (Málaga). Cada uno sabe a qué comunidad pertenece, así que `INE-29067` incluye los inhábiles de Andalucía y los nacionales.
- **`territories` es una lista**: un día es inhábil si lo es en cualquiera de ellos. Así se aplica el 30.6 pasando el territorio del interesado y el del órgano.
- `electronicRegistryEffectiveDate` acepta un solo territorio, el de la sede, como dice el 31.3.

## Consecuencias

- El caso habitual es un solo código; el 30.6 no complica la API, es pasar dos.
- Pedir un municipio sin datos locales no da error: aplica los nacionales y autonómicos, y el resultado avisa de que faltan los locales. Desde la versión 0.2.0, los municipios de Andalucía tienen sus fiestas locales ([decisión 0010](0010-festivos-locales-de-andalucia.md)).

## Alternativas descartadas

- **Nombres en texto** («Andalucía», «Comunitat Valenciana»): variantes de escritura y de idioma.
- **Un parámetro para el interesado y otro para el órgano**: más rígido, y no sirve para otros usos de varios territorios.
