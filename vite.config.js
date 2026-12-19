import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// One repo, several games. Each folder with an index.html is its own page.
// base './' makes the build work under https://<user>.github.io/talgalaksen/
const page = (p) => resolve(import.meta.dirname, p);
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: {
        main: page('index.html'),
        sim: page('sim/index.html'),
        eventyr: page('eventyr/index.html'),
        forsvar: page('forsvar/index.html'),
        koloni: page('koloni/index.html'),
      },
    },
  },
});
