import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { api } from './server.mjs'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'mas-local',
      configureServer(server) {
        server.middlewares.use(api)
      },
    },
  ],
  server: { fs: { deny: ['**/.data/**', '**/.env*', '**/*.{crt,pem}', '**/.git/**'] } },
  build: {
    reportCompressedSize: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@firebase/firestore/')) return 'firestore'
          if (id.includes('/node_modules/@firebase/')) return 'firebase'
        },
      },
    },
  },
})
