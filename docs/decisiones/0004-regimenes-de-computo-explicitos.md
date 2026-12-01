# 0004. Regímenes de cómputo explícitos

Estado: Aceptada. Fecha: 01/12/2026.

## Contexto

El mismo «10 días hábiles» da fechas distintas según dónde se cuente. En la Ley 39/2015 agosto es hábil; en la Ley de Enjuiciamiento Civil no, y tampoco del 24 de diciembre al 6 de enero (artículo 130.2, en su redacción de la Ley Orgánica 14/2022). Una librería que elige por su cuenta da resultados correctos para unos y equivocados para otros, sin avisar.

## Decisión

- **Cada cálculo dice su régimen**: `"administrative"` (Ley 39/2015) o `"civil-procedure"` (LEC). Es un parámetro obligatorio, sin valor por defecto.
- **Un régimen es un conjunto de reglas con su base legal**: qué días son inhábiles además del calendario, cómo se cuentan días, meses y años, y cuándo se prorroga el último día.
- **Las reglas del régimen no se guardan en los datos**: agosto o las fiestas de Navidad en procesal civil son parte del régimen, no del calendario del año.
- Las excepciones conocidas se exponen como opciones con nombre, por ejemplo las actuaciones urgentes del artículo 133.2 de la LEC, en las que agosto cuenta.

## Consecuencias

- Quien usa la librería tiene que saber qué régimen aplica, igual que tendría que saberlo para contarlo a mano. La documentación explica cada uno con su artículo.
- Añadir otro orden jurisdiccional (contencioso, social) es añadir un régimen, sin tocar los demás.

## Alternativas descartadas

- **Administrativo por defecto**: el caso más común, pero un error silencioso para quien cuenta un plazo judicial.
- **Opciones sueltas** (`augustIsNonWorking`, `christmasIsNonWorking`…): obligan a quien la usa a conocer cada regla, y dejan combinar opciones que ninguna ley contempla.
