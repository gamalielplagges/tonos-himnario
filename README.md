# Tonos Himnario — Iglesia Cristiana Unida

Buscador de cantos por número, tono y texto, con letra, tono numérico, nota y armonía.

- `docs/`: la app (sitio estático publicado con GitHub Pages).
- `docs/diseno.css` y `docs/diseno.js`: las pantallas de la app de tonos (inicio con teclado, lista y canción en el atril). La búsqueda, los datos y la edición siguen en `app.js`, `catalog-manager.js` y `auth.js`.
- `docs/papel/`: Himnario Digital ICU, el himnario como libro de papel, una app aparte que solo lee la planilla (se publica en `/papel/`).
- `docs/alabanzas/`: la libreta de alabanzas de la ICU Mendoza como libro de papel (se publica en `/alabanzas/`). Usa el libro de `docs/papel/` y su letra está en `alabanzas.json`.
- `docs/coro/`: la app del coro: la carpeta, 24 partituras que se hojean, con audio por voz, letra y línea que siguen la música y PDF de cada canto. Se abre con contraseña y todo el contenido va cifrado en `c/`. No subir aquí partituras, audios ni la contraseña sin cifrar: este repositorio es público. Para cambiar el contenido se usa `herramientas/coro.mjs` (`abrir` en una carpeta fuera del repositorio, cambiar los archivos y `armar`); `c/` no se edita a mano. Futuros himnos es otra app, con otra contraseña.
- `docs/futuros-himnos/`: himnos que más adelante pasarán a la carpeta del coro (se publica en `/futuros-himnos/`). Se abre con contraseña y todo el contenido va cifrado en `c/`. No subir aquí partituras, audios ni la contraseña sin cifrar: este repositorio es público. Se arma con un script fuera del repositorio; no editar a mano.
- `docs/material-biblico/`: Material Bíblico ICU 2027 (Escuela Dominical adultos y niños, y Mujeres de Fe, en español y portugués), una app aparte que no usa la planilla (se publica en `/material-biblico/`). Es también la entrada a las tres apps siguientes y guarda los archivos que comparten.
- `docs/escuela-dominical/`, `docs/ninos/` y `docs/mujeres-de-fe/`: Escuela Dominical ICU, Niños ICU y Mujeres de Fe ICU. Cada una tiene solo su portada, nombre, ícono y guardado sin internet; lo demás lo lee de `docs/material-biblico/`.
- `docs/avisos/`: Avisos ICU, los avisos de la semana (se publica en `/avisos/`). Se escriben en `avisos.json`, una entrada por semana en `semanas`: `desde`, `hasta`, `dias` (`fecha`, `nota`, `notaDe` (localidad de la nota, si es de una sola), `lugares` con `lugar`, `direccion`, `mapa` (lo que se busca en Google Maps), `general` (para todas las localidades) y `actividades` de `hora` (se omite si no la hay, como en «no habrá reunión») y `texto`), `peticiones` y `saludo`. La página muestra sola la semana vigente y oculta las vencidas. El filtro va por localidad: Brisamar y Templo Central salen siempre juntos en Michaihue. Las peticiones llevan nombres y se publican desde la semana del 4 de enero de 2027, por decisión de Gamaliel (29-12-2026).
- `apps-script/Registro.gs`: registro de quién entra a la carpeta del coro. Va dentro de una planilla privada aparte (no en la de tonos) y la app solo puede agregar ingresos, nunca leerlos. Su dirección está en `REGISTRO`, en `docs/coro/app.js`.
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
