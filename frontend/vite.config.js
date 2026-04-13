import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const makeProxy = (target, prefix) => ({
  target,
  changeOrigin: true,
  rewrite: (path) => path.replace(prefix, ''),
});

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': makeProxy('http://localhost:8083', '/api'),
    },
  },
  build: {
    outDir: 'dist',
  },
});
