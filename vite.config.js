import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createApi } from './server/api.js'

function attachApi(server) {
  const api = createApi()
  server.middlewares.use(api)
  server.httpServer?.once('close', api.close)
}

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'battle-grid-api',
    configureServer: attachApi,
    configurePreviewServer: attachApi
  }],
})
