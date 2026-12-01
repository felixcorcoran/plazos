# 0002. Dos implementaciones, TypeScript y Python, y una batería de casos compartida

Estado: Aceptada. Fecha: 01/12/2026.

## Contexto

Los programas que tratan con la Administración se escriben sobre todo en dos mundos: web (JavaScript y TypeScript) y datos, automatización y backends (Python). Una sola implementación deja fuera a la mitad. Dos implementaciones corren el riesgo de dar resultados distintos para el mismo plazo, que es lo peor que le puede pasar a esta librería.

## Decisión

- **Dos implementaciones a mano**, idiomáticas en cada lenguaje: `plazos-es` en npm y en PyPI.
- **Una batería de casos en JSON** (`conformance/`): cada caso es una entrada y el resultado esperado, con una nota de por qué. Las dos implementaciones la cargan en sus pruebas y tienen que pasarla entera.
- **Un caso nuevo se añade una vez** y prueba los dos lenguajes. Los fallos que se encuentren se convierten en casos.

## Consecuencias

- Las dos versiones no pueden separarse sin que falle CI.
- La batería sirve también de documentación: son ejemplos reales con su resultado.
- Cuesta mantener dos códigos, pero el núcleo es pequeño (aritmética de fechas y unas pocas reglas).

## Alternativas descartadas

- **Una implementación en Rust o WebAssembly para los dos lenguajes**: más compleja de compilar y publicar, y más difícil de leer y contribuir para quien solo conoce TypeScript o Python.
- **Solo TypeScript, y Python llamando a una API**: depende de la red ([decisión 0001](0001-libreria-pura-con-los-calendarios-dentro.md)).
