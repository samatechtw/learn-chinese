import { defineConfig } from 'vitest/config'
import { tsconfigBaseAliases } from '../frontend/tsconfig-base-aliases.ts'

export default defineConfig({
  resolve: {
    alias: {
      ...tsconfigBaseAliases(),
    },
  },
  test: {
    include: ['src/**/*.spec.ts'],
  },
})
