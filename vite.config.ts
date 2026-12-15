import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages base path.
// The app uses HashRouter (URLs look like /#/syllabus), so every route is served
// by index.html and relative asset paths ('./') work under ANY repository name.
// To pin an absolute base instead, set BASE_PATH, e.g. BASE_PATH=/gate-cse-2027/
export default defineConfig({
  base: process.env.BASE_PATH ?? './',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) return 'charts'
          if (id.includes('node_modules/react')) return 'react'
          return undefined
        },
      },
    },
  },
})
