// pnpm i18n: transliterates Serbian Cyrillic, checks the catalogs, then
// compiles the message functions into src/paraglide (git-ignored).
import { compileMessages } from './i18n.ts'

try {
  await compileMessages()
} catch (error) {
  // a failed catalog check says why on stderr
  const stderr = error instanceof Error && 'stderr' in error ? String(error.stderr) : ''
  console.error(stderr || error)
  process.exit(1)
}
