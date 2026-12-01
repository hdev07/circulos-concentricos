# Observatorio CTM El Risco

Análisis geoespacial de incidentes delictivos en CTM El Risco, reconstruido en **Astro** (sitio estático). Cinco módulos de análisis — mapa de delitos, zonas de riesgo, hot spots, círculos de Burgess y base de datos — más la portada.

La lógica de los mapas (Leaflet + Turf) se conserva tal cual del proyecto original; Astro aporta el build, el layout compartido y, sobre todo, el manejo de la key de CARTO fuera del repo.

## Requisitos

- Node 18+ y npm.

## Comandos

```bash
npm install        # instalar dependencias
npm run dev        # servidor de desarrollo (http://localhost:4321)
npm run build      # build de producción → dist/
npm run preview    # servir el build localmente
```

> En PowerShell con la política de scripts restringida, usa `cmd /c "npm run dev"`.

## La key de CARTO

Los basemaps oscuros de CARTO ahora exigen una API key. **No está en el código.** Vive en una variable de entorno y se inyecta en el build.

1. Copia `.env.example` a `.env` y pon tu key:

   ```
   PUBLIC_CARTO_KEY=cb1_tu_key_real
   ```

2. En el código, cada módulo con mapa usa el placeholder `__CARTO_KEY__` dentro de la URL de las tiles (`src/scripts/*.js`). En build, la página `.astro` lo sustituye por el valor de `PUBLIC_CARTO_KEY`:

   ```astro
   const cartoKey = import.meta.env.PUBLIC_CARTO_KEY ?? '';
   const scriptBody = pageJsRaw.replaceAll('__CARTO_KEY__', cartoKey);
   ```

3. **El `.env` está en `.gitignore`.** La key nunca se commitea. El repo solo tiene el placeholder.

### Importante sobre la key

- Un basemap es client-side: la key **siempre** acaba visible en el navegador (en las peticiones de red). Eso es inevitable y es el diseño normal de CARTO (son keys de frontend). Sacarla del repo evita que quede escrita en GitHub, no que el visitante la vea.
- La única protección real es **restringir la key por dominio** en el dashboard de CARTO (dominios/referrers permitidos). Hazlo antes de publicar.

## Deploy en Vercel

1. Importa el repo en Vercel. Detecta Astro solo → `astro build`, output `dist/`.
2. En **Project Settings → Environment Variables** añade:

   ```
   PUBLIC_CARTO_KEY = cb1_tu_key_real
   ```

   (para los entornos Production y Preview).
3. Deploy. Vercel inyecta la variable en build y la key queda baked en el HTML servido, sin aparecer nunca en el repo.

## Estructura

```
src/
  layouts/Layout.astro      # <head> común: fuentes, meta, theme-color
  pages/                    # una ruta por módulo (index, delitos, riesgo, hot-spot, burgess, datos)
  partials/*.html           # HTML del cuerpo de cada página (topbar + contenido)
  scripts/*.js              # lógica Leaflet/Turf de cada módulo (con placeholder __CARTO_KEY__)
public/
  theme.css                 # sistema de diseño compartido (dark analytics)
  styles/*.css              # CSS propio de cada módulo (se carga antes de theme.css)
  datos/                    # datos (delitos.js, poligonos_zonas.js)
```

Los `<script>` se emiten como `is:inline` para preservar los handlers globales (`onclick`) y la lógica imperativa del original sin reescribirla.
