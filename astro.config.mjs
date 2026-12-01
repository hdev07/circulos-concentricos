import { defineConfig } from 'astro/config';

// Sitio estático. Vercel detecta Astro y ejecuta `astro build` → dist/.
// La key de CARTO se inyecta en build desde la env var PUBLIC_CARTO_KEY.
export default defineConfig({
  build: {
    format: 'directory',
  },
});
