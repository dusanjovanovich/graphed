import type { HtmlTagDescriptor, Plugin } from 'vite'

// Preloads the Latin text font and the Latin mono (ids, counts, the
// landing page's trace captions: on screen at the first paint of every
// page), so the first paint doesn't wait for CSS to discover them. Their
// hashed names are only known after bundling.
const FIRST_PAINT_FONTS = [
  /assets\/ubuntu-sans-latin-wght-normal-[\w-]+\.woff2$/,
  /assets\/ubuntu-sans-mono-latin-wght-normal-[\w-]+\.woff2$/,
]

export function fontsPlugin(): Plugin {
  return {
    name: 'graphed:fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }): HtmlTagDescriptor[] {
        const files = Object.keys(bundle ?? {})
        const fonts = FIRST_PAINT_FONTS.flatMap((font) => files.filter((file) => font.test(file)))
        return fonts.map((font): HtmlTagDescriptor => ({
          tag: 'link',
          attrs: {
            rel: 'preload',
            href: `/${font}`,
            as: 'font',
            type: 'font/woff2',
            crossorigin: '',
          },
          injectTo: 'head',
        }))
      },
    },
  }
}
