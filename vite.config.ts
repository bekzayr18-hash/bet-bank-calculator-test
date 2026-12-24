import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' — относительные пути к ассетам.
// Благодаря этому сборка работает на GitHub Pages при ЛЮБОМ имени репозитория
// (https://user.github.io/<любое-имя>/), а также на своём домене и локально.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
