import type { Plugin } from 'vite'

import { allFrameTexts, firstFrame, frameScript } from './first-frame.ts'

const ROOT = '<div id="root"></div>'

// The first frame (first-frame.ts) at the top of the page's body, and the
// script that puts it in the visitor's language right after it, before
// the app's root. Read after the messages are compiled (sr-Cyrl is
// generated then).
export function firstFramePlugin(): Plugin {
  return {
    name: 'graphed:first-frame',
    transformIndexHtml(html) {
      if (!html.includes(ROOT)) throw new Error('first frame: index.html has no empty #root')
      const texts = allFrameTexts()
      return html.replace(
        ROOT,
        `${firstFrame(texts.en)}<script>${frameScript(texts)}</script>${ROOT}`,
      )
    },
  }
}

// the frame's script, for the CSP (the same text the page gets)
export const firstFrameScript = () => frameScript(allFrameTexts())
