# Casos compartidos

Las dos implementaciones, TypeScript y Python, cargan estos archivos en sus pruebas y tienen que pasarlos enteros ([decisión 0002](../docs/decisiones/0002-dos-implementaciones-y-casos-compartidos.md)). Un caso nuevo se añade aquí una sola vez y prueba los dos lenguajes.

Cada caso lleva un campo `why` que explica qué comprueba.

| Archivo      | Qué cubre                                                           |
| ------------ | ------------------------------------------------------------------- |
| `dates.json` | Fechas: número de día, día de la semana y valores que no son fechas |
