# Casos compartidos

Las dos implementaciones, TypeScript y Python, cargan estos archivos en sus pruebas y tienen que pasarlos enteros ([decisión 0002](../docs/decisiones/0002-dos-implementaciones-y-casos-compartidos.md)). Un caso nuevo se añade aquí una sola vez y prueba los dos lenguajes.

Cada caso lleva un campo `why` que explica qué comprueba; en los plazos, la cuenta día a día hecha a mano con los calendarios del BOE.

| Archivo          | Qué cubre                                                                                                                                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dates.json`     | Fechas: número de día, día de la semana y valores que no son fechas                                                                                                                                        |
| `deadlines.json` | Plazos calculados a mano (días hábiles y naturales, meses, años, procesal civil, Arán, islas, municipios), errores, días sueltos, registro electrónico y tres explicaciones completas, palabra por palabra |
| `cli.json`       | El comando `plazos-es`: la salida exacta, el JSON, los códigos de error y de salida                                                                                                                        |

Los nombres de los campos son los de TypeScript (`from`, `extraNonWorkingDays`); la prueba de Python los traduce (`from_`, `extra_non_working_days`).
