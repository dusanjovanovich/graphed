// The page's first frame (static, in index.html) covers the app while its
// code loads. Once a page has painted what the frame stands for, the frame
// fades out (two frames later, so the page's own first paint is done) and
// leaves. Safe to call more than once.
export function releaseFirstFrame() {
  const frame = typeof document === 'undefined' ? null : document.getElementById('first-frame')
  if (!frame || 'done' in frame.dataset) return
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      frame.dataset['done'] = ''
      // after the fade (a moment longer than the frame's transition)
      setTimeout(() => frame.remove(), 200)
    }),
  )
}
