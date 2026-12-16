// Coverage for every package's tests: v8, tests, stories and the public
// index left out, and the one floor every package keeps (70%). Each vitest config passes what it measures. The
// report is a summary: a file below the floor is named by the threshold
// check itself.
export function coverage({
  include = ['src/**/*.{ts,tsx}'],
  exclude = [],
}: { include?: string[]; exclude?: string[] } = {}) {
  return {
    provider: 'v8' as const,
    include,
    exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.stories.tsx', 'src/index.ts', ...exclude],
    thresholds: { statements: 70, branches: 70, functions: 70, lines: 70 },
    reporter: ['text-summary'],
  }
}
