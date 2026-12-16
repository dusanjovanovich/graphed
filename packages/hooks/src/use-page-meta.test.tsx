import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { usePageMeta } from './use-page-meta'

const content = (name: string) =>
  document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content

describe('usePageMeta', () => {
  it('sets the title and meta tags while mounted, and puts them back after', () => {
    document.title = 'Home'
    const description = Object.assign(document.createElement('meta'), {
      name: 'description',
      content: 'The app',
    })
    document.head.append(description)
    const { rerender, unmount } = renderHook((props) => usePageMeta(props), {
      initialProps: { title: 'Run · BFS', description: 'Step through BFS', robots: 'noindex' },
    })
    expect(document.title).toBe('Run · BFS')
    expect(content('description')).toBe('Step through BFS')
    expect(content('robots')).toBe('noindex')
    rerender({ title: 'Run · DFS', description: 'Step through DFS', robots: 'noindex' })
    expect(document.title).toBe('Run · DFS')
    unmount()
    expect(document.title).toBe('Home')
    expect(content('description')).toBe('The app')
    expect(content('robots')).toBeUndefined()
    description.remove()
  })

  it('points the canonical link and og:url at the page while it is shown', () => {
    const link = Object.assign(document.createElement('link'), {
      rel: 'canonical',
      href: 'https://example.org/',
    })
    const og = document.createElement('meta')
    og.setAttribute('property', 'og:url')
    og.content = 'https://example.org/'
    document.head.append(link, og)
    const { unmount } = renderHook(() =>
      usePageMeta({ title: 'Learn', canonical: 'https://example.org/graph/learn/bfs' }),
    )
    expect(link.href).toBe('https://example.org/graph/learn/bfs')
    expect(og.content).toBe('https://example.org/graph/learn/bfs')
    unmount()
    expect(link.href).toBe('https://example.org/')
    expect(og.content).toBe('https://example.org/')
    link.remove()
    og.remove()
  })

  it('adds the canonical link and og:url when the page has none, and takes them away', () => {
    const { unmount } = renderHook(() =>
      usePageMeta({ title: 'Run', canonical: 'https://example.org/graph/run/bfs' }),
    )
    const link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    const og = document.head.querySelector<HTMLMetaElement>('meta[property="og:url"]')
    expect(link?.href).toBe('https://example.org/graph/run/bfs')
    expect(og?.content).toBe('https://example.org/graph/run/bfs')
    unmount()
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull()
    expect(document.head.querySelector('meta[property="og:url"]')).toBeNull()
  })
})
