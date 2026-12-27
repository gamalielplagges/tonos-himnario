# Tonos Himnario — Iglesia Cristiana Unida

Buscador de cantos por número, tono y texto, con letra, tono numérico, nota y armonía.

- `docs/`: la app (sitio estático publicado con GitHub Pages).
- `docs/papel/`: el himnario como libro de papel, una app aparte que solo lee la planilla (se publica en `/papel/`).
- `apps-script/Code.gs`: servicio de Google Apps Script que lee y guarda en la planilla «base de datos tonos Gama».
- `tests/`: pruebas (`node tests/catalog.cjs`, etc.).

## Edición protegida

Cualquiera puede consultar. Para editar se pulsa «Modo edición» y se escribe la clave.
La clave vive solo en el servicio (Apps Script → Configuración del proyecto → Propiedades del script → `EDIT_KEY`),
nunca en este repositorio. Si `EDIT_KEY` no existe, toda edición queda bloqueada.
Tras 10 intentos fallidos, el servicio bloquea nuevos intentos por 15 minutos.

## Datos

La planilla es el archivo madre. Este repositorio no guarda canciones; la app las lee en vivo.
`tests/fixtures/data.js` es solo un conjunto de prueba antiguo.
