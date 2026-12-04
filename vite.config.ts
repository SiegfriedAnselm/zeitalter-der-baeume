import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

export default defineConfig({
  base: './',
  plugins: [preact()],
  build: {
    rollupOptions: {
      // Zweite Seite: die 3D-Karte (Prototyp). Three.js landet nur in ihrem Bündel.
      input: { main: 'index.html', karte: 'karte.html' },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
} as any);
