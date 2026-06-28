# Tablero financiero personal

Tablero interactivo para registrar ingresos y gastos, ver gráficos automáticos
y un estado de resultados mensual. Es 100% estático (HTML, CSS y JavaScript
puro) y no necesita backend ni base de datos: tus movimientos se guardan en
el `localStorage` de tu propio navegador.

## Archivos

- `index.html` — estructura del tablero
- `style.css` — estilos (soporta modo claro y oscuro automáticamente)
- `app.js` — lógica: registrar movimientos, calcular totales, dibujar gráficos

## Cómo subirlo a GitHub

1. Crea un repositorio nuevo en GitHub (puede ser público o privado).
2. Desde esta carpeta, en una terminal:

   ```bash
   git init
   git add .
   git commit -m "Tablero financiero inicial"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
   git push -u origin main
   ```

## Cómo publicarlo gratis con GitHub Pages

1. En tu repositorio en GitHub, ve a **Settings → Pages**.
2. En "Build and deployment", selecciona **Deploy from a branch**.
3. Elige la rama `main` y la carpeta `/ (root)`.
4. Guarda. Después de uno o dos minutos tu tablero quedará disponible en:

   ```
   https://TU-USUARIO.github.io/TU-REPO/
   ```

No se necesita ningún paso de build: como son archivos estáticos, GitHub
Pages los sirve directamente.

## Importante sobre tus datos

- Los datos se guardan en el `localStorage` del navegador que estés usando.
  Esto significa que:
  - Si abres el tablero desde otro computador o navegador, no verás los
    mismos datos (cada navegador tiene su propio almacenamiento).
  - Si borras el caché o los datos de navegación del sitio, perderás los
    movimientos guardados.
  - Nadie más puede ver tus datos: no se envían a ningún servidor, ni
    siquiera a GitHub.
- Si quieres tener tus datos disponibles desde varios dispositivos, la
  solución sería agregar una base de datos (por ejemplo Firebase o
  Supabase, que también tienen planes gratuitos), pero eso requiere
  cambios adicionales en `app.js`.

## Personalizar

- **Categorías**: edita las listas `CATEGORIES_GASTO` y `CATEGORIES_INGRESO`
  al inicio de `app.js`.
- **Moneda/formato**: la función `fmt()` en `app.js` usa el formato de
  número de Colombia (`es-CO`). Puedes cambiar el locale o agregar un
  símbolo de moneda distinto ahí mismo.
- **Colores**: están definidos como variables CSS en `style.css`, dentro de
  `:root` (modo claro) y `@media (prefers-color-scheme: dark)` (modo oscuro).
