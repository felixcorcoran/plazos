# Publicar

Lo que necesita a una persona con las cuentas: activar la web, dejar que la Action anual abra pull requests y publicar en npm y PyPI. Todo se hace desde el navegador. El código, las pruebas y los workflows ya están listos.

## 1. La web (GitHub Pages), una sola vez

1. En GitHub, el repositorio **plazos** → **Settings** → **Pages**.
2. En **Build and deployment** → **Source**, elige **GitHub Actions**.
3. **Actions** → workflow **Web** → **Run workflow** (o espera al próximo cambio en `main`).

La calculadora queda en https://felixcorcoran.github.io/plazos/.

## 2. Que la Action anual pueda abrir pull requests, una sola vez

**Settings** → **Actions** → **General** → **Workflow permissions** → marca **Allow GitHub Actions to create and approve pull requests** → **Save**.

Sin esto también funciona, pero en vez de un pull request abre una issue con el enlace a la rama.

## 3. PyPI, una sola vez

1. Crea una cuenta en https://pypi.org (pide activar la verificación en dos pasos).
2. **Account settings** → **Publishing** → **Add a new pending publisher** → pestaña **GitHub**:
   - PyPI Project Name: `plazos-es`
   - Owner: `felixcorcoran`
   - Repository name: `plazos`
   - Workflow name: `release.yml`
   - Environment name: `pypi`
3. **Add**.

No hay contraseña ni token que guardar: PyPI confía en ese workflow de ese repositorio («trusted publishing»).

## 4. npm, una sola vez

1. Crea una cuenta en https://www.npmjs.com con la verificación en dos pasos.
2. Tu avatar → **Access Tokens** → **Generate New Token** → **Granular Access Token**:
   - Token name: `plazos release`
   - Expiration: la que quieras (por ejemplo 30 días; solo hace falta para la primera versión)
   - Packages and scopes: **Read and write**, **All packages** (el paquete aún no existe)
   - Si aparece la opción de saltarse la verificación en dos pasos para este token, márcala: el workflow no puede escribir un código.
3. Copia el token. En GitHub: **Settings** → **Secrets and variables** → **Actions** → **New repository secret** → nombre `NPM_TOKEN`, valor el token. No lo pegues en ningún otro sitio.

Después de la primera versión, si quieres prescindir del token: en npmjs.com, el paquete `plazos-es` → **Settings** → **Trusted publisher** → **GitHub Actions** (`felixcorcoran`, `plazos`, `release.yml`). Luego borra el secreto `NPM_TOKEN` y el token.

## 5. Publicar la versión 0.1.0

1. En GitHub: **Releases** → **Draft a new release**.
2. **Choose a tag** → escribe `v0.1.0` → **Create new tag: v0.1.0 on publish**. Target: `main`.
3. Título: `plazos-es 0.1.0`. La descripción se rellena sola desde el `CHANGELOG.md`.
4. **Publish release**.

El workflow **Release** comprueba que la etiqueta coincide con la versión de los dos paquetes, pasa todas las pruebas y publica en npm y en PyPI. Si un paso falla porque falta algo de arriba, se arregla y se repite con **Re-run failed jobs**: lo que ya se publicó no se vuelve a publicar.

Comprobación: https://www.npmjs.com/package/plazos-es y https://pypi.org/project/plazos-es/.

## Una versión nueva

Igual que el paso 5, con la etiqueta de la versión (`v0.2.0`). La versión de `packages/js/package.json`, `packages/py/pyproject.toml`, `VERSION` en los dos `cli` y la entrada del `CHANGELOG.md` (renombra «Sin publicar» con el número) tienen que coincidir; las pruebas lo comprueban.

Mientras npm publique con el token `NPM_TOKEN`, la versión no sale directamente: npm la deja «en espera» y hay que aprobarla con la verificación en dos pasos, como hiciste con la 0.1.0 (`npm login`, luego `npm stage list` para verla y `npm stage approve` para publicarla; `npm help stage` tiene los detalles). Para no tener que hacerlo cada vez, configura el «Trusted publisher» del paso 4: con él, el workflow publica sin token y sin espera.

Comprobación: `npm view plazos-es version` y https://pypi.org/project/plazos-es/ muestran la versión nueva.

## Cada año

En otoño, la Action **BOE calendar** abre un pull request con el calendario del año siguiente. Revisa cada día contra el BOE (el pull request trae la tabla y la lista), añade la fila en `data/README.md` y fusiónalo. Las fiestas locales de Andalucía se añaden a mano, porque el BOJA no tiene una API como la del BOE; la Action **BOJA reminder** abre una issue con la lista de pasos cuando toca: desde octubre, si aún faltan las del año siguiente, y cada tres meses, para buscar correcciones. Los pasos completos están en [`data/README.md`](../data/README.md#festivos-locales). Después sube la versión (por ejemplo `0.3.0`, «Calendario de 2028») y publícala como se explica arriba.
