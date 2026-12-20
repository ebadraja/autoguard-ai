import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // Pre-bundled so the first PDF download in development does not reload the page.
  optimizeDeps: { include: ['@react-pdf/renderer'] },
  build: { chunkSizeWarningLimit: 2000 },
  test: { include: ['tests/**/*.test.ts'] },
})
