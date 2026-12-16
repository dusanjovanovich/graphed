import { useEffect } from 'react'

export interface PageMeta {
  title: string
  description?: string | undefined
  // e.g. 'noindex' for a page that shouldn't be in search results
  robots?: string | undefined
  // the page's own address, for the canonical link and og:url
  canonical?: string | undefined
}

// <link rel="canonical"> and <meta property="og:url">: updated where the
// built page has them, created (and removed again) where it doesn't, as in
// development
function setCanonical(url: string | undefined): () => void {
  if (url === undefined) return () => {}
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  let og = document.head.querySelector<HTMLMetaElement>('meta[property="og:url"]')
  const created = { link: !link, og: !og }
  link ??= Object.assign(document.createElement('link'), { rel: 'canonical' })
  if (!og) {
    og = document.createElement('meta')
    og.setAttribute('property', 'og:url')
  }
  const before = { href: link.href, content: og.content }
  link.href = url
  og.content = url
  if (created.link) document.head.append(link)
  if (created.og) document.head.append(og)
  return () => {
    if (created.link) link.remove()
    else link.href = before.href
    if (created.og) og.remove()
    else og.content = before.content
  }
}

function setMeta(name: string, content: string | undefined): () => void {
  if (content === undefined) return () => {}
  let element = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  const created = !element
  element ??= Object.assign(document.createElement('meta'), { name })
  const before = element.content
  element.content = content
  if (created) document.head.append(element)
  return () => {
    if (created) element.remove()
    else element.content = before
  }
}

// The document's title, meta description, robots and canonical address
// while a page is shown, put back as they were when it goes: what tabs,
// history and search engines show for each route of a single-page app.
export function usePageMeta({ title, description, robots, canonical }: PageMeta): void {
  useEffect(() => {
    const before = document.title
    document.title = title
    const restore = [
      setMeta('description', description),
      setMeta('robots', robots),
      setCanonical(canonical),
    ]
    return () => {
      document.title = before
      for (const undo of restore) undo()
    }
  }, [title, description, robots, canonical])
}
