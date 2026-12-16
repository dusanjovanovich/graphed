// pnpm clean: removes build output and caches in every workspace package,
// with Node's fs so it works the same on every OS.
import { globSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const outputs = [
  'dist',
  'coverage',
  'storybook-static',
  '.turbo',
  'test-results',
  'playwright-report',
  'node_modules/.cache',
]

const packages = ['apps', 'packages'].flatMap((group) =>
  readdirSync(join(root, group)).map((name) => join(root, group, name)),
)
for (const dir of [root, ...packages]) {
  for (const output of outputs) rmSync(join(dir, output), { recursive: true, force: true })
}
rmSync(join(root, '.lighthouseci'), { recursive: true, force: true })
// generated i18n output: compiled messages and the Serbian Cyrillic copies
rmSync(join(root, 'apps/web/src/paraglide'), { recursive: true, force: true })
const generated = globSync(
  ['{apps,packages}/*/**/messages/sr-Cyrl.json', 'apps/web/src/**/notes/*/sr-Cyrl.mdx'],
  {
    cwd: root,
    exclude: (path) => path.includes('node_modules'),
  },
)
for (const file of generated) rmSync(join(root, file), { force: true })
