// The share code that loads on first use. Module-level loaders, because the
// React Compiler can't compile a hook that contains `import()` itself.
export const loadLink = () => import('./link')
export const loadSession = () => import('./session')
export const loadExport = () => import('@graphed/viz/export')
