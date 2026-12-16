import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import babel from '@rolldown/plugin-babel'
import mdx from '@mdx-js/rollup'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import sonda from 'sonda/vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { coverage } from '@graphed/config/vitest'

import { firstFramePlugin, firstFrameScript } from './build/first-frame-plugin.ts'
import { fontsPlugin } from './build/fonts-plugin.ts'
import { highlightPlugin } from './build/highlight-plugin.ts'
import { i18nPlugin } from './build/i18n-plugin.ts'
import { pwaPlugin } from './build/pwa-plugin.ts'
import { seoPlugin } from './build/seo.ts'
import { tokensPlugin } from './build/tokens-plugin.ts'

// a structure's whole C++ implementation (`?cpp`), or its starter
// (`?starter`), its kind and which captured
const CPP =
  /packages[\\/]engine[\\/]src[\\/]implementations[\\/]([\w-]+)[\\/]index\.ts\?(cpp|starter)$/

// Named groups instead of Rolldown's heuristic split:
// a framework chunk that only changes when a dependency does, so it
// stays cached across deploys; the code listings (highlighted) as one
// lazy chunk instead of a hundred tiny ones; each structure's C++ as a
// chunk of its own. (Grouping the compiled messages by route
// was tried: every route grew.)
const codeSplitting = {
  groups: [
    {
      name: 'framework',
      test: /node_modules[\\/].*[\\/](react|react-dom|scheduler|react-router|react-redux|@reduxjs|redux|immer|reselect)[\\/]/,
      priority: 30,
    },
    {
      name: 'code-listings',
      test: /packages[\\/]engine[\\/]src[\\/]algorithms[\\/].*[\\/]code[\\/][^?]*\?highlight$/,
      priority: 20,
    },
    {
      // each structure's whole C++ implementation (`?cpp`), one chunk per
      // structure (cpp-graph, cpp-tree, ...), loaded by its C++ page, and
      // its starter's apart (cpp-starter-graph, ...), loaded after it
      name: (id: string) => {
        const [, kind, which] = CPP.exec(id) ?? []
        if (!kind) return null
        return which === 'starter' ? `cpp-starter-${kind}` : `cpp-${kind}`
      },
      test: CPP,
      priority: 20,
    },
  ],
}

// what the React Compiler leaves alone: dependencies (Babel's default) and
// the dev server's compiled messages (a module per language, 1.4 MB, with
// no components or hooks). The build's messages still go through it, so
// what ships stays the same.
const NOT_REACT = [/[\\/]node_modules[\\/]/, /[\\/]src[\\/]paraglide[\\/]dev[\\/]/]

export default defineConfig(({ mode }) => {
  const site = loadEnv(mode, import.meta.dirname, 'VITE_')['VITE_SITE_URL'] ?? ''
  return {
    plugins: [
      // Learn notes (src/features/note/notes); compiled before React's transform
      { enforce: 'pre', ...mdx({ include: /\.mdx$/ }) },
      react(),
      // React Compiler: automatic memoization for the app and the packages it
      // compiles from source (ui, viz). Off in unit tests, so coverage counts
      // our branches, not the compiler's cache checks; e2e runs compiled code.
      !process.env['VITEST'] && babel({ presets: [reactCompilerPreset()], exclude: NOT_REACT }),
      tailwindcss(),
      tokensPlugin(site, () => [firstFrameScript()]),
      i18nPlugin(),
      // the code listings, highlighted while building (`?highlight` imports)
      highlightPlugin(),
      firstFramePlugin(),
      pwaPlugin(),
      fontsPlugin(),
      seoPlugin(site),
      // `pnpm analyze` writes Sonda's report (dist/sonda/): what each route
      // is made of, module by module, from the sourcemaps, so sizes are
      // what ships after minification, with brotli
      ...(process.env['ANALYZE']
        ? [sonda({ outputDir: 'dist/sonda', brotli: true, gzip: true, deep: true, open: false })]
        : []),
    ],
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, './src') },
    },
    server: {
      // the dev server transforms the entry and every route module (and
      // what they import) as it starts, so the first visit to a page
      // doesn't wait for each file to be compiled on request
      warmup: {
        clientFiles: [
          './src/main.tsx',
          './src/app/landing-route.tsx',
          './src/app/app-layout.tsx',
          './src/features/editor/index.ts',
          './src/features/run/index.ts',
          './src/features/learn/index.ts',
          './src/features/learn/cpp-route.ts',
        ],
      },
    },
    build: {
      // no source maps in a normal build, so the source can't ship by
      // accident; `pnpm analyze` writes them (Sonda reads them), unreferenced
      sourcemap: process.env['ANALYZE'] ? 'hidden' : false,
      reportCompressedSize: true,
      // the real budget is size-limit (.size-limit.js); this only silences Vite's generic warning
      chunkSizeWarningLimit: 800,
      rolldownOptions: { output: { codeSplitting } },
    },
    test: {
      coverage: coverage({ exclude: ['src/test/**', 'src/main.tsx', 'src/paraglide/**'] }),
      // a component test that types and clicks takes a second or two alone,
      // and several times that beside other work or on a small runner: the
      // default (5 s) failed tests that had nothing wrong with them
      testTimeout: 20_000,
      projects: [
        {
          extends: true,
          test: {
            name: 'logic',
            include: ['src/**/*.test.ts', 'build/**/*.test.ts'],
            environment: 'node',
          },
        },
        {
          extends: true,
          test: {
            name: 'ui',
            include: ['src/**/*.test.tsx'],
            environment: 'jsdom',
            setupFiles: ['src/test/setup.ts'],
          },
        },
        // the same component tests on code the React Compiler compiled, as
        // the build ships it: a bug only compiled code has (a value cached
        // past a change) fails here, not first in e2e. Not in coverage:
        // the compiler adds branches of its own (`pnpm test:compiled`).
        {
          extends: true,
          plugins: [babel({ presets: [reactCompilerPreset()] })],
          test: {
            name: 'ui-compiled',
            include: ['src/**/*.test.tsx'],
            environment: 'jsdom',
            setupFiles: ['src/test/setup.ts'],
          },
        },
      ],
    },
  }
})
