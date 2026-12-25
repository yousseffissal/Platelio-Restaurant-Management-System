import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Pas de panneau de développement injecté dans l'interface.
export default defineConfig({
  devtools: false,
  plugins: [react()],
})
