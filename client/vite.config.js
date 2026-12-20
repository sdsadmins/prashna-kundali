import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const buildId = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12)

// APP_BASE=/prashna/ builds the app to live under a sub-path (kundali.org.in/prashna/)
const base = process.env.APP_BASE || '/'

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  define: {
    __BUILD_ID__: JSON.stringify(buildId),
    __API_BASE__: JSON.stringify(base.replace(/\/$/, '')),
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3002',
    },
  },
})
