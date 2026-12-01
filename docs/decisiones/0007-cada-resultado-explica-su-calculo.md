# 0007. Cada resultado explica su cálculo

Estado: Aceptada. Fecha: 01/12/2026.

## Contexto

Un vencimiento sin explicación no da confianza: quien lo usa en un despacho o un expediente tiene que poder justificarlo. Y cuando dos personas no coinciden en una fecha, la pregunta es siempre la misma: qué día se ha saltado y por qué.

## Decisión

- **El resultado trae los pasos**: el día en que empieza a contar, cada día saltado con su motivo (sábado, domingo, festivo con su fuente, agosto en procesal civil…) y la prórroga del último día si la hubo.
- **Cada motivo cita su origen**: el artículo de la regla o la referencia del BOE del festivo.
- **Avisos** cuando el resultado puede no estar completo: un municipio sin festivos locales en los datos, o un régimen con excepciones que la librería no conoce.

## Consecuencias

- La web de la calculadora enseña el razonamiento, no solo la fecha.
- Depurar una diferencia con un cálculo a mano es leer la lista de pasos.
- El resultado ocupa más que una fecha. Quien solo quiere la fecha usa `lastDay`.

## Alternativas descartadas

- **Devolver solo la fecha**: más simple, pero no se puede comprobar.
- **Una función aparte para explicar**: dos cálculos que podrían no coincidir.
