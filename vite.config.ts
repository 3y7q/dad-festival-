import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // على GitHub Pages يُنشر الموقع تحت /اسم-المستودع/ ؛ على Vercel يبقى /
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
        },
      },
    },
  },
});
