import { defineConfig } from 'vite';

export default defineConfig({
  base: process.env.BASE_PATH ?? '/TalkTimer/',
  build: { target: 'es2022', sourcemap: false },
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['onnxruntime-web'] },
});
