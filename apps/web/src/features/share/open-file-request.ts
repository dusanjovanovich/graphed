// How the Open a file command hands a file's text to the code that opens
// shared documents (it needs the router and the canvases, which a command
// doesn't have).
export const OPEN_FILE_EVENT = 'graphed:open-file'

export function requestOpenFile(text: string) {
  window.dispatchEvent(new CustomEvent<string>(OPEN_FILE_EVENT, { detail: text }))
}
