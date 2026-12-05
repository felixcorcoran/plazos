# 0010. Festivos locales: Andalucía, del BOJA, municipio a municipio

Estado: Aceptada. Fecha: 05/12/2026.

## Contexto

Un plazo en Málaga no cuenta el 19 de agosto ni el 8 de septiembre: son sus dos fiestas locales. Hasta la versión 0.1.0 la librería no las tenía, avisaba y dejaba que quien la usa las pasara en `extraNonWorkingDays`, lo que obliga a buscarlas en el boletín autonómico cada año.

En Andalucía, la orden anual de la Consejería de Justicia sobre el calendario de días inhábiles (para 2026, la Orden de 24 de septiembre de 2025, BOJA núm. 187; para 2027, la Orden de 17 de septiembre de 2026, BOJA núm. 184) dice que en cada municipio son inhábiles, a efectos de plazos administrativos, hasta dos días: las fiestas locales que fija la Consejería de Empleo. En procesal civil, el artículo 130.2 de la LEC ya incluye las fiestas «de la respectiva localidad».

Esas fiestas se publican en el BOJA: una resolución de la Dirección General de Trabajo, Seguridad y Salud Laboral con un anexo por provincias («MÁLAGA 19 DE AGOSTO 08 DE SEPTIEMBRE»), y después resoluciones que corrigen una línea («Debe decir:») o añaden municipios que las comunicaron tarde. En 2026 hubo cuatro: un lote de diecisiete municipios, Coín, Guarromán, Loja y seis municipios que movieron un día por las elecciones al Parlamento de Andalucía del 17 de mayo.

## Decisión

- **Andalucía primero, entera**: los 785 municipios, con su código del INE (`INE-29067`), sacados del anexo de la PATRICA de 2026 (BOJA núm. 249 de 2025). El nombre se guarda en orden de lectura («Los Gallardos») para buscarlo.
- **Un lector y una persona, como con el BOE** ([decisión 0005](0005-los-datos-salen-del-boe.md)): `tools/boja/parse_fiestas.py` lee el texto de la resolución y de cada corrección, guardado en `tools/boja/fixtures/`, en el orden de `tools/boja/sources.json`, y genera `data/local/ES-AN/<año>.json`. Se para ante cualquier línea que no entienda y ante cualquier corrección que no encaje en un único municipio cuyos días actuales sean los que la corrección dice que cambia. Una prueba comprueba que reproduce exactamente los datos publicados.
- **Cada municipio cita su boletín**: el de la resolución, o el de la última corrección que cambió sus días. La explicación lo nombra: «Inhábil en Málaga: fiesta local», con el enlace al BOJA.
- **Valen en los dos regímenes**: en administrativo por la orden de Justicia (artículo 30.7 de la Ley 39/2015) y en procesal civil por el 130.2 de la LEC.
- **El aviso, solo cuando falta algo**: un municipio da el aviso `no-local-holidays` solo si el plazo pasa por un año sin sus fiestas en los datos, y dice qué años: «Los festivos locales de Felix para 2026 aún no están en los datos». Un municipio que no comunicó sus fiestas no tiene días, y el aviso lo dice.
- **`municipalities()`** lista los municipios con nombre y código, para elegir uno por su nombre; la web lo usa.

## Consecuencias

- Un plazo en un municipio de Andalucía sale bien sin que quien la usa busque nada, para 2026 y 2027.
- Cada año hay que añadir a mano la resolución nueva y sus correcciones a `sources.json` y a `fixtures/`; el BOJA no tiene una API como la del BOE. Las correcciones llegan durante el año, así que una versión puede quedar desactualizada hasta la siguiente.
- 2024 y 2025 no tienen fiestas locales: un plazo que pasa por esos años avisa.
- El paquete crece unos 200 KB sin comprimir; la web entera ocupa 33 KB comprimida.

## Alternativas descartadas

- **Escribir a mano las correcciones**: son pocas, pero leerlas del texto del BOJA y comprobar que encajan evita copiar mal un día.
- **Rechazar los códigos del INE de Andalucía que no están en la lista**: un municipio nuevo daría error hasta la versión siguiente; mejor calcular con Andalucía y avisar.
- **Todas las comunidades a la vez**: cada boletín publica las fiestas a su manera. Mejor una comunidad bien hecha y la forma de añadir las demás.
