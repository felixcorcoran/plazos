# plazos: diseño

Librería de código abierto que calcula cuándo vence un plazo legal en España: dada una fecha y un plazo («10 días hábiles», «1 mes»), dice el último día para cumplirlo y explica cómo lo ha calculado. Para TypeScript y Python, con los calendarios oficiales dentro y una web para probarla.

## 1. El problema

Contar un plazo administrativo parece fácil y no lo es. «Diez días hábiles» excluye sábados, domingos y festivos, pero ¿qué festivos? Los nacionales, los de la comunidad autónoma y los del municipio, y si el interesado vive en un sitio y el órgano está en otro, los de los dos. Un mes se cuenta «de fecha a fecha», salvo que el mes de vencimiento no tenga ese día. Si el último día es inhábil, se pasa al siguiente hábil. Y en un juzgado las reglas cambian: agosto y del 24 de diciembre al 6 de enero no cuentan.

Gestorías, despachos, ayuntamientos y cualquier programa que trate con la Administración hacen esta cuenta a mano o con hojas de cálculo. Las librerías de festivos que existen (por ejemplo `date-holidays` en npm) dicen qué días son festivos, pero no calculan plazos ni aplican estas reglas.

## 2. Para quién

- **Desarrolladores** que necesitan el vencimiento de un plazo dentro de su programa: gestión de expedientes, avisos de notificaciones, software de despachos.
- **Cualquier persona** que quiera comprobar un plazo, desde la web de la calculadora.
- **Quien revise el proyecto** (selección de personal): una librería pequeña, bien diseñada, probada y documentada, que usa gente.

## 3. Alcance

**Primera versión:**

- Plazos en días hábiles, días naturales, meses y años.
- Dos regímenes de cómputo, cada uno con su base legal:
  - **Administrativo**: artículo 30 de la Ley 39/2015.
  - **Procesal civil**: artículos 130 y 133 de la Ley de Enjuiciamiento Civil (agosto y del 24 de diciembre al 6 de enero, inhábiles).
- Festivos nacionales y autonómicos (incluidas Ceuta, Melilla y las islas de Canarias) de 2024 en adelante, sacados del BOE.
- Varios territorios a la vez: el del interesado y el del órgano (artículo 30.6).
- Presentación en registro electrónico en día inhábil (artículo 31.2.b).
- Días inhábiles añadidos por quien usa la librería (los festivos locales, mientras no estén en los datos).
- Festivos locales de los municipios de Andalucía, del BOJA (versión 0.2.0, [decisión 0010](decisiones/0010-festivos-locales-de-andalucia.md)).
- Cada resultado explica su cálculo, día a día y con la fuente.
- Paquetes en npm y PyPI, y una web con la calculadora.

**Después:**

- Festivos locales de otras comunidades, con la puerta abierta a contribuciones.
- Plazos por horas (artículo 30.1).
- Otros órdenes jurisdiccionales (contencioso, social), cada uno como su propio régimen.
- Una API HTTP pública.

**Fuera:**

- Plazos sustantivos del Código Civil (prescripción, caducidad), que no excluyen inhábiles y tienen sus propios matices. Se documenta para que nadie use la librería para eso.
- Asesoramiento jurídico: la librería aplica la regla general; una ley especial puede decir otra cosa, y la documentación lo advierte.

## 4. Las reglas, con su fuente

Texto literal en el BOE: Ley 39/2015, [artículo 30](https://www.boe.es/buscar/act.php?id=BOE-A-2015-10565#a30) y [artículo 31](https://www.boe.es/buscar/act.php?id=BOE-A-2015-10565#a31); Ley de Enjuiciamiento Civil, [artículo 130](https://www.boe.es/buscar/act.php?id=BOE-A-2000-323#a130) y [artículo 133](https://www.boe.es/buscar/act.php?id=BOE-A-2000-323#a133).

### Administrativo (Ley 39/2015)

| Regla                                                                                                                                                       | Artículo |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Los días son hábiles salvo que una ley diga «naturales». Se excluyen sábados, domingos y festivos                                                           | 30.2     |
| Los días se cuentan desde el siguiente a la notificación o publicación                                                                                      | 30.3     |
| Meses y años: desde el día siguiente, y vencen el mismo día del mes o año de vencimiento en que se notificó; si ese mes no tiene ese día, el último del mes | 30.4     |
| Si el último día es inhábil, se prorroga al primer hábil siguiente (también en días naturales, meses y años)                                                | 30.5     |
| Un día hábil donde vive el interesado e inhábil en la sede del órgano, o al revés, es inhábil                                                               | 30.6     |
| El calendario de inhábiles lo fija cada Administración; el autonómico incluye los locales                                                                   | 30.7     |
| En registro electrónico, lo presentado en día inhábil cuenta como presentado a primera hora del siguiente hábil                                             | 31.2.b   |
| El calendario del registro electrónico es solo el de su sede: no se aplica el 30.6                                                                          | 31.3     |

### Procesal civil (LEC)

| Regla                                                                                                                         | Artículo |
| ----------------------------------------------------------------------------------------------------------------------------- | -------- |
| Inhábiles: sábados, domingos, del 24 de diciembre al 6 de enero, fiestas nacionales, festivos autonómicos y locales, y agosto | 130.2    |
| Desde el día siguiente al acto de comunicación; el día del vencimiento cuenta entero                                          | 133.1    |
| En los plazos por días se excluyen los inhábiles; en actuaciones urgentes, agosto sí cuenta                                   | 133.2    |
| Meses y años, de fecha a fecha; si no hay día equivalente, el último del mes                                                  | 133.3    |
| Si acaba en inhábil, se prorroga al siguiente hábil                                                                           | 133.4    |
| Un escrito sujeto a plazo puede presentarse hasta las 15:00 del día hábil siguiente al vencimiento                            | 135.5    |

## 5. Arquitectura

```
plazos/
  data/                 calendarios oficiales, un JSON por año, con la referencia del BOE
  conformance/          casos de prueba compartidos (entrada y salida esperada, en JSON)
  packages/
    js/                 plazos-es para TypeScript (npm), sin dependencias
    py/                 plazos-es para Python (PyPI), sin dependencias
  tools/boe/            lee la resolución anual del BOE y propone el JSON del año
  web/                  calculadora (página estática en GitHub Pages que usa el paquete de TypeScript)
  docs/                 este diseño y las decisiones
```

- **Una sola fuente de datos** (`data/`), copiada dentro de cada paquete al publicarlo ([decisión 0005](decisiones/0005-los-datos-salen-del-boe.md)).
- **Una sola batería de casos** (`conformance/`) que las dos implementaciones tienen que pasar igual ([decisión 0002](decisiones/0002-dos-implementaciones-y-casos-compartidos.md)).
- **Nada se conecta a internet al calcular**: los calendarios van dentro del paquete ([decisión 0001](decisiones/0001-libreria-pura-con-los-calendarios-dentro.md)).

### La API (TypeScript; la de Python es igual con nombres en snake_case)

```ts
import { deadline } from "plazos-es";

const result = deadline({
  from: "2026-03-10", // día de la notificación o publicación
  amount: 10,
  unit: "business-days", // "business-days" | "calendar-days" | "months" | "years"
  regime: "administrative", // "administrative" | "civil-procedure"
  territories: ["ES-AN"], // comunidad, isla o municipio; varios = art. 30.6
  extraNonWorkingDays: [], // p. ej. festivos locales que aún no están en los datos
});

result.lastDay; // "2026-03-24"
result.steps; // cada día contado o saltado, con el motivo y la fuente
```

En procesal civil, el resultado trae además `filingGrace`: el día hábil siguiente, hasta las 15:00, en que aún se puede presentar un escrito (LEC, art. 135.5). No cambia `lastDay`, que es el vencimiento del plazo.

En Python la función es la misma con nombres en snake_case, salvo `from`, que es palabra reservada: `deadline(from_="2026-03-10", amount=10, unit="business-days", regime="administrative", territories=["ES-AN"])`.

También:

- `isBusinessDay(date, options)` y `dayInfo(date, options)`, que dice además por qué un día no cuenta.
- `nonWorkingDays(year, options)`: los días inhábiles del año que no son sábado ni domingo, con su motivo.
- `electronicRegistryEffectiveDate(date, options)`: el día en que cuenta una presentación hecha en día inhábil (artículo 31.2.b).
- El comando `plazos-es` en los dos paquetes, con la misma salida (`conformance/cli.json`): `plazos-es 2026-03-10 10 business-days -r administrative -t ES-AN`.

Los territorios usan códigos ISO 3166-2 (`ES-AN` Andalucía, `ES-CN` Canarias) y, para islas y municipios, códigos propios documentados ([decisión 0006](decisiones/0006-territorios-y-varios-a-la-vez.md)).

### Datos

Un archivo por año, por ejemplo `data/2026.json`:

```json
{
  "year": 2026,
  "sources": [
    {
      "id": "BOE-A-2025-23702",
      "title": "Calendario de días inhábiles de la AGE para 2026"
    }
  ],
  "days": [
    { "date": "2026-01-01", "scope": ["ES"], "source": "BOE-A-2025-23702" },
    {
      "date": "2026-03-19",
      "scope": ["ES-GA", "ES-MC", "ES-PV", "ES-VC", "ES-NC"],
      "source": "BOE-A-2025-23702"
    }
  ]
}
```

- Los sábados y domingos no se guardan: los aplica la regla.
- Las reglas propias de un régimen (agosto, del 24 de diciembre al 6 de enero) tampoco: son parte del régimen, no del calendario.
- Si se pide un año sin datos, la librería da un error claro. Nunca supone que no hay festivos ([decisión 0005](decisiones/0005-los-datos-salen-del-boe.md)).

### Actualizar los datos cada año

Cada noviembre el BOE publica la resolución con los días inhábiles del año siguiente. Una GitHub Action programada la busca en la API de datos abiertos del BOE, convierte su anexo («Día 19: Inhábil en las Comunidades Autónomas de…») en el JSON del año y abre un pull request. Una persona lo revisa contra el BOE antes de publicar una versión nueva.

## 6. Calidad

- **Casos compartidos** con los ejemplos difíciles: 31 de enero más un mes, plazos que cruzan Semana Santa, el 30.6 con dos comunidades, agosto en procesal civil, un plazo que acaba en sábado, años bisiestos.
- **Pruebas por propiedades**: por ejemplo, el último día de un plazo nunca es inhábil, y sumar más días nunca da una fecha anterior.
- **Pruebas de los datos**: cada día del JSON es una fecha válida del año, con un territorio conocido y una fuente.
- **CI** en cada cambio: las dos implementaciones, tipos, formato y la batería compartida.

## 7. Coste

Cero: npm, PyPI y GitHub Actions (en un repositorio público) son gratuitos, y la web es una página estática en GitHub Pages, que se publica desde el mismo repositorio sin otra cuenta.

## 8. Hitos

| Hito    | Contenido                                                                                                                                                                                                  |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0 ✅   | Repositorio, estructura, CI, licencia y decisiones                                                                                                                                                         |
| M1 ✅   | Días hábiles y naturales en régimen administrativo, con datos de 2024 a 2027 revisados a mano contra el BOE, en TypeScript y Python, con la batería compartida                                             |
| M2 ✅   | Meses y años, varios territorios (30.6), municipios por su código del INE, registro electrónico (31), extraNonWorkingDays y la explicación de cada cálculo, igual palabra por palabra en los dos lenguajes |
| M3 ✅   | Régimen procesal civil, con las actuaciones urgentes (agosto cuenta) y el plazo de gracia hasta las 15:00 del día hábil siguiente (LEC, art. 135.5)                                                        |
| M4 ✅   | Lector del BOE y la Action anual que busca la resolución en el sumario diario del BOE y propone los datos en un pull request                                                                               |
| M5 ✅   | Paquetes 0.1.0 en npm y PyPI, workflow de publicación, calculadora web y README con ejemplos                                                                                                               |
| M6      | Fiestas locales de Andalucía (785 municipios, 2026 y 2027), leídas del BOJA, y elegir el municipio por su nombre en la web: versión 0.2.0                                                                  |
| Después | Festivos locales de otras comunidades, plazos por horas, otros órdenes jurisdiccionales                                                                                                                    |
