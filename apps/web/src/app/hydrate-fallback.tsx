// What shows while the first route's code loads: the frame's shape in the
// frame's colours, so the page doesn't flash white or jump when it arrives.
// No text and no spinner; the wait is short.
export function HydrateFallback() {
  return (
    <div aria-busy="true" className="flex h-dvh flex-col bg-surface-1">
      <div className="h-topbar shrink-0 border-b border-border-subtle bg-topbar" />
    </div>
  )
}
