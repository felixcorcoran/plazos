# 0001. Una librería pura, con los calendarios dentro

Estado: Aceptada. Fecha: 01/12/2026.

## Contexto

Calcular un plazo necesita dos cosas: las reglas y el calendario de días inhábiles. El calendario cambia una vez al año y es pequeño (unas decenas de días por año). Quien usa la librería suele hacerlo dentro de otro programa: un servidor, una tarea programada o una hoja de cálculo con Python.

## Decisión

- **Funciones puras**: la misma entrada da siempre la misma salida. Nada lee el reloj del sistema ni la red.
- **Los calendarios van dentro del paquete**, en JSON. Un año nuevo es una versión nueva del paquete.
- **Sin dependencias** en ninguna de las dos implementaciones.

## Consecuencias

- Funciona sin conexión, en un navegador, en una función serverless o en un servidor sin salida a internet.
- Un resultado se puede reproducir: con la misma versión del paquete, el mismo plazo da el mismo día.
- Para tener el calendario de un año nuevo hay que actualizar el paquete. La documentación y el error de «año sin datos» lo dicen.

## Alternativas descartadas

- **Consultar una API de festivos en cada cálculo**: depende de la red y de un tercero, y el resultado puede cambiar sin que cambie el código.
- **Que cada usuario cargue su calendario**: es justo el trabajo que la librería tiene que ahorrar. Se permite añadir días (los locales), no reemplazar los oficiales.
