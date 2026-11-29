import { readdirSync } from 'node:fs'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const uiComponentCount = readdirSync(path.resolve(__dirname, './src/components/ui')).filter(
  (f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx')
).length

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  define: {
    __UI_COMPONENT_COUNT__: JSON.stringify(uiComponentCount),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  esbuild: {
    legalComments: 'none',
    drop: ['debugger'],
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
  },
})
