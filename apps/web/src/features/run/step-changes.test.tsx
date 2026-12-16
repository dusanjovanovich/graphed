import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StepChanges } from './step-changes'

const name = (id: string) => ({ n1: 'A', n2: 'B', n3: 'C' })[id] ?? id

describe('StepChanges', () => {
  it('lists a badge whose value changed, not a first or a cleared one', () => {
    render(
      <StepChanges
        index={2}
        name={name}
        diff={{
          roles: [],
          aux: [],
          annotations: [
            { id: 'n2', from: '7', to: '4' },
            { id: 'n1', from: undefined, to: '0' },
            { id: 'n3', from: '1', to: undefined },
          ],
        }}
      />,
    )
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['B: 7 → 4'])
  })

  it('says nothing changed when no badge changed value', () => {
    render(
      <StepChanges
        index={2}
        name={name}
        diff={{ roles: [], aux: [], annotations: [{ id: 'n1', from: undefined, to: '0' }] }}
      />,
    )
    expect(screen.getByText('Nothing changed')).toBeInTheDocument()
  })

  it('says what a step added or removed, and not again as roles', () => {
    render(
      <StepChanges
        index={2}
        name={name}
        changes={{ added: ['n3'], removed: ['n2', 'e9'] }}
        diff={{
          roles: [
            { id: 'n2', from: 'frontier', to: undefined },
            { id: 'n1', from: 'current', to: 'done' },
          ],
          aux: [],
          annotations: [],
        }}
      />,
    )
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Added: C',
      'Removed: B',
      'A: Current → Done',
    ])
  })

  it('leaves out an element going back to its plain look, and says so when only that happened', () => {
    render(
      <StepChanges
        index={2}
        name={name}
        diff={{
          roles: [
            { id: 'n1', from: 'visited', to: undefined },
            { id: 'n2', from: 'current', to: undefined },
          ],
          aux: [],
          annotations: [],
        }}
      />,
    )
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    expect(screen.getByText('The marks of the last step were cleared')).toBeInTheDocument()
  })

  it('shows four lines at most, what entered a structure first, and counts the rest', () => {
    const many = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'].map((id) => ({
      id,
      from: undefined,
      to: 'frontier',
    }))
    render(
      <StepChanges
        index={2}
        name={name}
        diff={{
          roles: many,
          aux: [{ id: 'queue', label: 'algorithm_queue', added: ['n1'], removed: [] }],
          annotations: [],
        }}
      />,
    )
    const lines = screen.getAllByRole('listitem').map((li) => li.textContent)
    expect(lines).toHaveLength(5)
    expect(lines[0]).toMatch(/^Into /)
    expect(lines[4]).toBe('and 3 more')
  })
})
