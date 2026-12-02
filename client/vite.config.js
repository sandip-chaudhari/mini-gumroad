import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The frontend always runs on 5173. strictPort means Vite fails loudly
// instead of silently moving to another port (which would break CORS).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
})
