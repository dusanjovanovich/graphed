import { act, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderApp } from '@/test/render-app'

import { addLocalePreparer, changeLocale, getLocale } from './locale'

describe('switching language', () => {
  it('re-renders every part of the shell in the new language, keeping the graph', async () => {
    renderApp()
    await act(() => changeLocale('de'))

    const rail = screen.getAllByRole('navigation', { name: 'Ansichten' })[0]!
    expect(within(rail).getByRole('link', { name: 'Erstellen' })).toBeInTheDocument()
    const toolbar = screen.getByRole('group', { name: 'Befehle' })
    expect(within(toolbar).getByRole('button', { name: 'Knoten hinzufügen' })).toBeInTheDocument()
    expect(screen.getByText('7 Knoten · 6 Kanten')).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('de')

    await act(() => changeLocale('sr-Cyrl'))
    expect(screen.getAllByRole('link', { name: 'Израда' })[0]).toBeInTheDocument()
    expect(screen.getByText('7 чворова · 6 грана')).toBeInTheDocument()
  })
})

describe('a language chosen in another tab', () => {
  it('applies here too', async () => {
    renderApp()
    await act(async () => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'graphed:locale:v1', newValue: 'de' }),
      )
    })
    expect(screen.getByRole('button', { name: 'Knoten hinzufügen' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('de')
  })

  it('loads what the views need in the new language before switching', async () => {
    renderApp()
    const seen: string[] = []
    const remove = addLocalePreparer(async (next) => {
      // still the old language while the new one's content loads
      seen.push(`${getLocale()} -> ${next}`)
    })
    await act(() => changeLocale('de'))
    remove()
    expect(seen).toEqual(['en -> de'])
    expect(getLocale()).toBe('de')
  })

  it('switches anyway when that takes too long (offline)', async () => {
    vi.useFakeTimers()
    renderApp()
    const remove = addLocalePreparer(() => new Promise(() => {}))
    const switching = changeLocale('de')
    await vi.advanceTimersByTimeAsync(1500)
    await act(() => switching)
    remove()
    vi.useRealTimers()
    expect(getLocale()).toBe('de')
  })

  it('keeps the last language picked when an earlier switch was slower', async () => {
    renderApp()
    let releaseSlow = () => {}
    const remove = addLocalePreparer((next) =>
      next === 'de' ? new Promise<void>((done) => (releaseSlow = done)) : Promise.resolve(),
    )
    // German waits on its note; Serbian, picked after it, is ready at once
    const slow = changeLocale('de')
    await act(() => changeLocale('sr-Latn'))
    releaseSlow()
    await act(() => slow)
    remove()
    expect(getLocale()).toBe('sr-Latn')
  })

  it('follows another tab when it picks a language while a switch here still waits', async () => {
    renderApp()
    let release = () => {}
    const remove = addLocalePreparer(() => new Promise<void>((done) => (release = done)))
    const waiting = changeLocale('de')
    await act(async () => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'graphed:locale:v1', newValue: 'sr-Latn' }),
      )
    })
    release()
    await act(() => waiting)
    remove()
    // the other tab's choice stands; this tab doesn't write German back
    expect(getLocale()).toBe('sr-Latn')
  })
})
