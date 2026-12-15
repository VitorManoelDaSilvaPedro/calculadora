import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './resources/js'),
    },
  },
  build: {
    // O build do front é servido pelo ASP.NET Core (src/Calculadora.Web).
    outDir: 'src/Calculadora.Web/wwwroot',
    emptyOutDir: true,
  },
  server: {
    port: 8000,
  },
})
