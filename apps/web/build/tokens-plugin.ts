import type { Plugin } from 'vite'

import { prePaintScript } from '@graphed/tokens'

import { securityHeaders, securityPolicy } from './headers.ts'

// Injects the theme pre-paint script (owned by @graphed/tokens) into
// <head>, and emits `_headers` whose CSP allows exactly the page's inline
// scripts: that one and `others` (the first frame's). The preview server
// sends the same headers, so e2e runs under the real CSP (less the upgrade
// to HTTPS, which it doesn't serve).
export function tokensPlugin(site = '', others: () => readonly string[] = () => []): Plugin {
  const scripts = () => [prePaintScript, ...others()]
  return {
    name: 'graphed:tokens',
    transformIndexHtml() {
      return [{ tag: 'script', children: prePaintScript, injectTo: 'head-prepend' }]
    },
    configurePreviewServer(server) {
      const headers = securityPolicy(scripts(), 'http')
      server.middlewares.use((_request, response, next) => {
        for (const [name, value] of headers) response.setHeader(name, value)
        next()
      })
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: '_headers',
        source: securityHeaders(scripts(), site),
      })
    },
  }
}
