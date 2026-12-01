# 0009. Código en inglés, documentación en español, licencia MIT

Estado: Aceptada. Fecha: 01/12/2026.

## Contexto

La librería trata de leyes españolas y la usarán sobre todo personas en España, pero el código lo leen también personas de fuera y se integra en programas escritos en inglés. Los datos vienen del BOE, que permite su reutilización citando la fuente.

## Decisión

- **Código, nombres de la API y commits en inglés**: `deadline`, `isBusinessDay`, `regime: "administrative"`.
- **Documentación en español** (este diseño, las decisiones y el README), con un `README.en.md` en inglés. Los términos legales se explican con su nombre en español y su artículo.
- **Licencia MIT** para el código. Los datos citan su origen en el BOE en cada día.

## Consecuencias

- Quien busca «días hábiles» o «Ley 39/2015» encuentra la documentación; quien integra la librería lee una API en inglés como el resto de su código.
- Los mensajes de error y de los pasos se dan en los dos idiomas, a elegir, porque acaban delante de usuarios finales.

## Alternativas descartadas

- **API en español** (`plazo`, `esDiaHabil`): natural para el dominio, pero rara en un programa escrito en inglés.
- **Licencia que obligue a compartir cambios** (GPL): frena su uso en software comercial, que es justo donde más falta hace.
