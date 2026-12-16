// Text written into markup as a string (a page's head, the first frame):
// safe as an element's text and inside a double-quoted attribute.
export const escape = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
