# Tonos Himnario — Iglesia Cristiana Unida

Buscador de cantos por número, tono y texto, con letra, tono numérico, nota y armonía.

- `docs/`: la app (sitio estático publicado con GitHub Pages).
- `docs/papel/`: el himnario como libro de papel, una app aparte que solo lee la planilla (se publica en `/papel/`).
- `docs/alabanzas/`: la libreta de alabanzas de la ICU Mendoza como libro de papel (se publica en `/alabanzas/`). Usa el libro de `docs/papel/` y su letra está en `alabanzas.json`.
- `docs/coro/`: la app del coro, con dos secciones: la carpeta (24 partituras) y Futuros himnos (`/coro/?futuros`). Se hojean, con audio por voz, letra y línea que siguen la música y PDF de cada canto. Se abre con contraseña y todo el contenido va cifrado en `c/`. No subir aquí partituras, audios ni la contraseña sin cifrar: este repositorio es público. Para cambiar el contenido se usa `herramientas/coro.mjs` (`abrir` en una carpeta fuera del repositorio, cambiar los archivos y `armar`); `c/` no se edita a mano.
- `docs/futuros-himnos/`: solo redirige a la sección Futuros himnos de la app del coro.
- `docs/material-biblico/`: Material Bíblico ICU 2027 (Escuela Dominical adultos y niños, y Mujeres de Fe, en español y portugués), una app aparte que no usa la planilla (se publica en `/material-biblico/`). Es también la entrada a las tres apps siguientes y guarda los archivos que comparten.
- `docs/escuela-dominical/`, `docs/ninos/` y `docs/mujeres-de-fe/`: Escuela Dominical ICU, Niños ICU y Mujeres de Fe ICU. Cada una tiene solo su portada, nombre, ícono y guardado sin internet; lo demás lo lee de `docs/material-biblico/`.
- `apps-script/Code.gs`: servicio de Google Apps Script que lee y guarda en la planilla «base de datos tonos Gama».
- `tests/`: pruebas (`node tests/catalog.cjs`, etc.).

## Edición protegida

Cualquiera puede consultar. Para editar se pulsa «Modo edición» y se escribe la clave.
La clave vive solo en el servicio (Apps Script → Configuración del proyecto → Propiedades del script → `EDIT_KEY`),
nunca en este repositorio. Si `EDIT_KEY` no existe, toda edición queda bloqueada.
Tras 10 intentos fallidos, el servicio bloquea nuevos intentos por 15 minutos.

## Datos

La planilla es el archivo madre. Este repositorio no guarda canciones; la app las lee en vivo. La excepción es la libreta de Mendoza (`docs/alabanzas/alabanzas.json`).
`tests/fixtures/data.js` es solo un conjunto de prueba antiguo.
