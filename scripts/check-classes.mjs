// pnpm check-classes: the design rules that review used to catch alone.
// In the class strings of apps/web/src and packages/*/src it flags
//   - arbitrary values (`w-[28rem]`, `bg-[#fff]`): use a token or scale
//   - primitive colour variables (`--ink-500`, `--violet-400`) anywhere in
//     code: components use semantic tokens; primitives belong to themes
// Stock palette classes (`bg-blue-500`) need no check: the tokens' @theme
// removes them, so they make no CSS. A use that has a reason is allowed by
// `design-allow: <reason>` in a comment on the line or the line above.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ALLOW = /design-allow:\s*\S/
const PRIMITIVE = /--(?:ink|violet|flame|amber|pink|green|red)-\d+/
// a string literal: '…', "…" or `…` on one line (class strings are)
const STRING = /'([^'\n]*)'|"([^"\n]*)"|`([^`\n]*)`/g

// the utility a class token applies, without its variants
// (`md:data-[side=left]:w-4` -> `w-4`); colons inside brackets don't split
function utilityOf(token) {
  let depth = 0
  let start = 0
  for (let i = 0; i < token.length; i++) {
    const char = token[i]
    if (char === '[' || char === '(') depth++
    else if (char === ']' || char === ')') depth--
    else if (char === ':' && depth === 0) start = i + 1
  }
  return token.slice(start).replace(/^!/, '')
}

// `w-[28rem]`, `-translate-y-[2px]`, `grid-cols-[auto_1fr]`; not
// `[&_svg]:size-4` (a variant) or `duration-(--duration-fast)` (a token)
// (`transition-[fill]` names properties and `content-[…]` is text: not sizes
// or colours, so they're fine)
const isArbitraryValue = (utility) =>
  /^-?[a-z][a-z0-9-]*-\[[^\]]+\]$/.test(utility) && !/^(?:transition|content)-\[/.test(utility)

// Violations in one file's source: { line, text, rule }
export function findViolations(source) {
  const lines = source.split('\n')
  const found = []
  lines.forEach((text, i) => {
    if (ALLOW.test(text) || ALLOW.test(lines[i - 1] ?? '')) return
    if (PRIMITIVE.test(text)) found.push({ line: i + 1, text: text.trim(), rule: 'primitive' })
    for (const match of text.matchAll(STRING)) {
      const value = match[1] ?? match[2] ?? match[3] ?? ''
      for (const token of value.split(/\s+/)) {
        if (isArbitraryValue(utilityOf(token)))
          found.push({ line: i + 1, text: token, rule: 'arbitrary value' })
      }
    }
  })
  return found
}

const SOURCE = /\.(tsx?|mts)$/
const SKIP = /(?:\.test\.|\.d\.ts$|cn-tables\.ts$)/

function* sources(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'paraglide') yield* sources(path)
    } else if (SOURCE.test(entry.name) && !SKIP.test(entry.name)) yield path
  }
}

function main() {
  const root = join(fileURLToPath(import.meta.url), '../..')
  const packages = readdirSync(join(root, 'packages')).map((name) => join('packages', name, 'src'))
  let count = 0
  for (const dir of ['apps/web/src', ...packages]) {
    let files
    try {
      files = [...sources(join(root, dir))]
    } catch {
      continue // a package without src/ (config)
    }
    for (const file of files) {
      for (const v of findViolations(readFileSync(file, 'utf8'))) {
        count++
        console.error(`${relative(root, file)}:${v.line}: ${v.rule}: ${v.text}`)
      }
    }
  }
  if (count > 0) {
    console.error(
      `\n${count} design-rule violation(s). Use a token or scale, or add` +
        ' `// design-allow: <reason>` on the line above.',
    )
    process.exit(1)
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
