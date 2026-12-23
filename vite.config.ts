import { defineConfig, type ViteDevServer, type PreviewServer } from 'vite'
import react from '@vitejs/plugin-react'
import { tutorHandler } from './server/tutor.mjs'

function addTutor(server: ViteDevServer | PreviewServer) {
  server.middlewares.use('/api/tutor', tutorHandler)
}

export default defineConfig({
  base: './',
  plugins: [react(), { name: 'ink-tutor', configureServer: addTutor, configurePreviewServer: addTutor }],
})
