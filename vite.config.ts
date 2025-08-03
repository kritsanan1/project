import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@/components': path.resolve(__dirname, './src/components'),
      '@/screens': path.resolve(__dirname, './src/screens'),
      '@/utils': path.resolve(__dirname, './src/utils'),
      '@/assets': path.resolve(__dirname, './src/assets'),
      '@/state': path.resolve(__dirname, './src/state'),
      '@/api': path.resolve(__dirname, './src/api'),
      '@/config': path.resolve(__dirname, './src/config'),
      '@/navigation': path.resolve(__dirname, './src/navigation'),
      '@/testing': path.resolve(__dirname, './src/testing'),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
