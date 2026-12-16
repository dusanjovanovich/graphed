import { cn } from '@graphed/ui'

// A thin ring around the current node's disc: on the landing page, current
// and done are both filled, so the ring tells them apart by shape as well
// as color. With `pulse`, a second ring grows out of it and fades, slowly,
// behind the disc (not under reduced motion). Place it with an inset
// (`-inset-3` around a big disc, `-inset-1` around a small one).
export function CurrentRing({
  className,
  pulse = false,
}: {
  className?: string | undefined
  pulse?: boolean | undefined
}) {
  return (
    <>
      {pulse && <Ring className={cn('pulse-ring', className)} />}
      <Ring className={className} />
    </>
  )
}

function Ring({ className }: { className?: string | undefined }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={cn('absolute overflow-visible', className)}>
      <circle cx={50} cy={50} r={49} fill="none" className="stroke-node-current" strokeWidth={2} />
    </svg>
  )
}
