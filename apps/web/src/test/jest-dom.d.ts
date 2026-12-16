// jest-dom's matchers on Vitest's expect. jest-dom ships this augmentation,
// but pnpm links it to the Vitest instance that has the browser-mode peer
// (used by @graphed/ui's Storybook tests), so it doesn't reach this
// package's Vitest. Declaring it here resolves 'vitest' from apps/web.
import type { TestingLibraryMatchers } from '@testing-library/jest-dom/matchers'

declare module 'vitest' {
  // oxlint-disable-next-line typescript/no-explicit-any -- mirrors jest-dom's own declaration
  interface Assertion<T = any> extends TestingLibraryMatchers<unknown, T> {}
  interface AsymmetricMatchersContaining extends TestingLibraryMatchers<unknown, unknown> {}
}
