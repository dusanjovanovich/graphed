// Pure helpers for the pull-request flow on GitHub, kept apart so
// `pnpm test:scripts` can test them without git or a network: which pushes
// the pre-push hook refuses, whether a pull request changes only docs, and
// a release's notes.

// The refs git hands a pre-push hook on stdin, one push per line:
// `<local ref> <local sha> <remote ref> <remote sha>`. main moves only through
// a merged pull request and tags only through the Release workflow, so a push
// to either (a deletion too) is refused. Returns one reason per refused push.
export function refusedPushes(stdin) {
  return stdin
    .split('\n')
    .map((line) => line.trim().split(/\s+/)[2])
    .filter((ref) => ref !== undefined)
    .flatMap((ref) => {
      if (ref === 'refs/heads/main') return ['main moves only through a merged pull request']
      if (ref.startsWith('refs/tags/')) return [`${ref.slice(10)}: tags come only from Release`]
      return []
    })
}

// A change of only docs: Markdown anywhere, or files in the given folders,
// none of which is built or shipped. CI runs its cheap lane then.
export function docsOnly(paths, folders) {
  const files = paths.map((path) => path.trim()).filter(Boolean)
  return (
    files.length > 0 &&
    files.every((path) => path.endsWith('.md') || folders.some((dir) => path.startsWith(dir)))
  )
}

const HEADING = /^#{2,3} \[?(\d+\.\d+\.\d+)\]?/

// The notes of a GitHub release: the version's section of CHANGELOG.md, or a
// line of its own for the first release, which has no changelog.
export function releaseNotes(changelog, tag) {
  const version = tag.replace(/^v/, '')
  const lines = changelog.split('\n')
  const start = lines.findIndex((line) => HEADING.exec(line)?.[1] === version)
  if (start === -1) {
    if (tag === 'v0.1.0') return 'The first release of Graphed.\n'
    throw new Error(`CHANGELOG.md has no section for ${tag}`)
  }
  const end = lines.findIndex((line, i) => i > start && HEADING.test(line))
  const body = lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join('\n')
    .trim()
  return `${body || `${tag}: fixes and changes that need no notes.`}\n`
}
