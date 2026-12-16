import { useRef } from 'react'

import { useCommitKeys } from '@graphed/hooks'
import { cn, Input, Stack } from '@graphed/ui'

// A draft being edited: what the label and weight drafts have in common.
interface Draft {
  value: string
  setValue: (value: string) => void
  error: string | null
  commit: () => void
}

interface CanvasFieldProps {
  draft: Draft
  label: string
  // where the field goes, in canvas pixels
  at: { x: number; y: number }
  // centred on the point, or just below it
  placement: 'center' | 'below'
  inputMode?: 'text' | 'decimal' | undefined
  className?: string | undefined
  onDone: () => void
}

// An input placed over the canvas to edit something in place. Enter or blur
// commits, Esc cancels; an invalid draft shows its error and commits nothing.
export function CanvasField({
  draft,
  label,
  at,
  placement,
  inputMode,
  className,
  onDone,
}: CanvasFieldProps) {
  // Escape unmounts the field, and browsers then fire blur, which would
  // commit; the flag makes that blur a no-op
  const cancelled = useRef(false)
  const onKeyDown = useCommitKeys({
    onCommit: () => {
      draft.commit()
      onDone()
    },
    onCancel: () => {
      cancelled.current = true
      onDone()
    },
  })

  return (
    <Stack
      gap="1"
      align="center"
      className={cn('absolute z-10 -translate-x-1/2', placement === 'center' && '-translate-y-1/2')}
      style={{ left: at.x, top: at.y }}
    >
      {/* focus follows the user's own double-click or F2, so this is expected */}
      {/* oxlint-disable jsx-a11y/no-autofocus */}
      <Input
        autoFocus
        inputMode={inputMode}
        aria-label={label}
        aria-invalid={draft.error ? true : undefined}
        value={draft.value}
        onChange={(e) => draft.setValue(e.target.value)}
        onFocus={(e) => e.target.select()}
        onKeyDown={onKeyDown}
        onBlur={() => {
          if (cancelled.current) return
          draft.commit()
          onDone()
        }}
        className={cn('h-7 w-auto bg-surface-3 px-2 text-center', className)}
      />
      {/* oxlint-enable jsx-a11y/no-autofocus */}
      {draft.error && (
        <span
          role="alert"
          className="border border-destructive bg-surface-3 px-1.5 text-caption text-destructive"
        >
          {draft.error}
        </span>
      )}
    </Stack>
  )
}
