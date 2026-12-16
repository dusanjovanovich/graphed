// Saves text as a file through a temporary object URL and a[download]: no
// server, nothing leaves the device.
export function downloadText(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // after the click has started the download
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

// a part of a file name: lower-case letters, digits and dashes only
const slug = (part: string | number) =>
  String(part)
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '')

// "graphed-2026-11-09", plus any parts, as a file name without extension
export function fileName(...parts: (string | number)[]) {
  const date = new Date().toISOString().slice(0, 10)
  return ['graphed', ...parts.map(slug).filter(Boolean), date].join('-')
}
