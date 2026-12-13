import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()],
  // Libraries change rarely; in their own files they stay cached across app updates.
  build: { rollupOptions: { output: { manualChunks: id => (/node_modules\/@?firebase\//.test(id) ? 'firebase' : /node_modules\/(react|react-dom|scheduler)\//.test(id) ? 'react' : undefined) } } } });
