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
    plugins: [
      Vue(),
      {
        name: 'check-vue-router',
        buildEnd(error) {
          if (error) return

          // Each copy has its own injection keys, so useRouter and useRoute can silently fail.
          const copies = new Set<string>()
          for (const id of this.getModuleIds()) {
            const root = id.match(/^.*\/node_modules\/vue-router\//)?.[0]
            if (root) copies.add(root)
          }
          if (copies.size > 1) {
            this.error(
              `Multiple copies of vue-router in the app:\n${[...copies].join('\n')}`,
            )
          }
        },
      },
    ],
    resolve: {
      preserveSymlinks: true,
      dedupe: ['vue', 'vue-router'],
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
