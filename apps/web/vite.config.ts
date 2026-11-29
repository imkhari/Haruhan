import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command, mode }) => {
  const isPublishedTest = mode === 'e2e-published'
  const catalog = isPublishedTest ? 'e2e-published' : command === 'serve' ? 'preview' : 'published'
  const apiTarget = process.env.HARU_API_URL || 'http://127.0.0.1:3001'
  const apiProxy = {
    '/api': {
      target: apiTarget,
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
  }
  return {
    plugins: [react(), tailwindcss()],
    server: { proxy: apiProxy },
    preview: { proxy: apiProxy },
    build: isPublishedTest
      ? { outDir: '../../packages/content/generated/e2e-web-dist', emptyOutDir: true }
      : undefined,
    resolve: {
      alias: [{
        find: /^@haru\/content$/,
        replacement: fileURLToPath(new URL(`../../packages/content/generated/${catalog}/web.ts`, import.meta.url)),
      }],
    },
  }
})
