import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    // Quick Tunnels use a random *.trycloudflare.com hostname.
    allowedHosts: ['.trycloudflare.com'],
    // Keep the backend private; the browser accesses it through this same-origin proxy.
    proxy: {
      '/api': {
        target: 'http://backend:3000',
        changeOrigin: true,
      },
    },
  },
})
