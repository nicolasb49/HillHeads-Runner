import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: { freestyle: 'index.html', classic: 'klassik/index.html' },
      output: {
        manualChunks: { phaser: ['phaser'] },
      },
    },
  },
})
