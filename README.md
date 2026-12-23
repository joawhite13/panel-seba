# Panel de métricas · Curiosidades con Seba

Página con las métricas de Instagram y YouTube que se actualiza sola dos veces por día (7:00 y 19:00, hora Argentina) con GitHub Actions.

- `scripts/instagram.mjs` baja seguidores y métricas de cada publicación y las guarda en `data/instagram.json`.
- `index.html` es el panel. Se publica con GitHub Pages.
- La clave de YouTube va como `YT_KEY`.
- El token de Instagram va en **Settings > Secrets and variables > Actions** como `IG_TOKEN`. Dura 60 días y el script lo renueva; si GitHub muestra un aviso de que cambió, hay que pegar el nuevo.
- Para actualizar a mano: pestaña **Actions > Actualizar métricas > Run workflow**.
