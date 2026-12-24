import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Для GitHub Pages: если репозиторий называется bet-bank-calculator,
// то base = '/bet-bank-calculator/'
// Измените на '/' для пользовательского домена или корневого деплоя
export default defineConfig({
  plugins: [react()],
  base: '/bet-bank-calculator/',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});