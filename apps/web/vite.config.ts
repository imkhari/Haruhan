import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => {
  const catalog = command === 'serve' ? 'preview' : 'published'
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: [{
        find: /^@haru\/content$/,
        replacement: fileURLToPath(new URL(`../../packages/content/generated/${catalog}/web.ts`, import.meta.url)),
      }],
    },
  }
})
