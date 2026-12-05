import Vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import path from 'path'
import { tsconfigBaseAliases } from './tsconfig-base-aliases.ts'

const resolve = (p: string): string => path.resolve(import.meta.dirname, p)

export default defineConfig(({ command, isPreview, mode }) => {
  if (command === 'serve' && !isPreview) {
    throw new Error('Use pnpm dev:web:run to build and serve the frontend.')
  }
  return {
    assetsInclude: /\.(pdf|jpg|png|webm|mp4|svg|wasm)$/,
    plugins: [Vue()],
    resolve: {
      preserveSymlinks: true,
      alias: {
        '@theme/': `${resolve('./src/theme')}/`,
        '@samatech/learn-chinese': resolve('../learn-chinese/src/index.ts'),
        '@samatech/learn-vietnamese': resolve('../learn-vietnamese/src/index.ts'),
        ...tsconfigBaseAliases(),
      },
    },
    build: {
      outDir: './dist',
      emptyOutDir: true,
      sourcemap: mode !== 'development',
      minify: 'terser',
      rolldownOptions: {
        output: {
          format: 'es',
        },
      },
    },
  }
})
