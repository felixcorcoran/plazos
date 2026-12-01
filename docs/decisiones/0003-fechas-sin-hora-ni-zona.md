# 0003. Fechas de calendario, sin hora ni zona horaria

Estado: Aceptada. Fecha: 01/12/2026.

## Contexto

Un plazo en días se cuenta en días de calendario: «el 10 de marzo», no un instante. El objeto `Date` de JavaScript es un instante en UTC; según la zona horaria del equipo, la misma fecha puede caer en el día anterior. Es la fuente de errores más habitual en este tipo de cálculos.

## Decisión

- **Las fechas entran y salen como texto ISO, `"2026-03-10"`**, en las dos implementaciones.
- **Por dentro, un día es un número entero** (días desde una fecha fija), con conversiones propias y probadas. Sumar un día es sumar 1.
- En Python se acepta también `datetime.date`, que ya es una fecha sin hora.

## Consecuencias

- El resultado no depende de la zona horaria del equipo ni del horario de verano.
- La librería no puede equivocarse por la hora a la que se llame.
- Los plazos por horas (artículo 30.1) necesitarán su propio tipo cuando lleguen; no se mezclan con estos.

## Alternativas descartadas

- **`Date` de JavaScript**: el problema de las zonas horarias descrito arriba.
- **`Temporal.PlainDate`**: es lo correcto, pero aún no está en todos los entornos donde tiene que funcionar, y un polyfill sería una dependencia.
