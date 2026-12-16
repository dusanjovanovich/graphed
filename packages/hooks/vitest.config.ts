import { defineConfig } from 'vitest/config'
import { coverage } from '@graphed/config/vitest'

export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    coverage: coverage(),
  },
})
