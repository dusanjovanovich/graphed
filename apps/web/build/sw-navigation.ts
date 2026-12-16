// Whether a navigation goes to one of the app's routes, which the service
// worker answers with the precached page, rather than to a file served as
// itself (robots.txt, the sitemap, /.well-known/security.txt): a route's
// last segment has no extension. Inlined into sw.js by its source text, so
// it uses nothing from outside its own body.
export function isAppRoute(pathname: string): boolean {
  if (pathname.startsWith('/.well-known/')) return false
  const last = pathname.slice(pathname.lastIndexOf('/') + 1)
  return !/\.[A-Za-z0-9]+$/.test(last)
}
