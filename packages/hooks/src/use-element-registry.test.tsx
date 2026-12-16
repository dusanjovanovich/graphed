import { render } from '@testing-library/react'
import { useEffect } from 'react'
import { describe, expect, it } from 'vitest'

import { useElementRegistry } from './use-element-registry'

function Items({
  ids,
  onMount,
}: {
  ids: string[]
  onMount: (ids: string[], sizes: number[]) => void
}) {
  const { get, register } = useElementRegistry<HTMLSpanElement>()
  useEffect(() => {
    onMount(
      [...get().keys()],
      [...get().values()].map((list) => list.length),
    )
  })
  return (
    <div>
      {ids.map((id) => (
        <span key={id}>
          <span ref={register(id, 0)} />
          <span ref={register(id, 1)} />
        </span>
      ))}
    </div>
  )
}

describe('useElementRegistry', () => {
  it('collects elements per id and forgets unmounted ones', () => {
    const seen: [string[], number[]][] = []
    const onMount = (ids: string[], sizes: number[]) => seen.push([ids, sizes])
    const { rerender } = render(<Items ids={['a', 'b']} onMount={onMount} />)
    rerender(<Items ids={['b']} onMount={onMount} />)
    expect(seen[0]).toEqual([
      ['a', 'b'],
      [2, 2],
    ])
    expect(seen.at(-1)).toEqual([['b'], [2]])
  })
})
