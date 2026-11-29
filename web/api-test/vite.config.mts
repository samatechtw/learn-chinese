import Vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import { tsconfigBaseAliases } from '../frontend/tsconfig-base-aliases.ts'

export default defineConfig({
  assetsInclude: /\.(pdf|jpg|png|webm|mp4|svg|wasm)$/,
  plugins: [Vue()],
  resolve: {
    preserveSymlinks: true,
    alias: {
      ...tsconfigBaseAliases(),
    },
  },
  test: {
    setupFiles: ['./vitest-setup.ts'],
    isolate: false,
    fileParallelism: false,
    printConsoleTrace: true,
  },
})
