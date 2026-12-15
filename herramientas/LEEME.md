# Herramientas para armar Escuadra

- `index-fuente.html`: el `index.html` con la lista de archivos que `bundle.py` junta en `escuadra.min.js` (entre `app:inicio` y `app:fin`).
- `bundle.py`: junta y comprime los scripts y arregla el service worker.
- `release.py VERSION 'cambios' 'título' 'dónde' 'para qué'`: sube la versión (app.js, sw.js y Novedades del manual).
- `manual_pdf.mjs`: rehace `ayuda/manual-escuadra.pdf`.
- `ship.sh VERSION`: arma, corre las pruebas (`pruebas/`) y deja el zip.

Para trabajar: copia el repositorio a una carpeta `escuadra/`, pon `herramientas/index-fuente.html` como `index.html` y corre `bundle.py`.
