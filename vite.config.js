import { defineConfig } from 'vite';

// En GitHub Pages la web cuelga de https://aaron-nm.github.io/UrbanEye/,
// así que el build usa esa base (en minúsculas: la ruta distingue mayúsculas).
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/UrbanEye/' : '/',
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['onnxruntime-web'] },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
}));
