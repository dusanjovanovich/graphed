// Serbian Latin to Cyrillic. The two scripts map one to one, except the
// digraphs lj, nj and dž, which are single Cyrillic letters. Kept as they
// are: placeholders ({node}), tokens with a digit (F2), and the Latin
// acronyms in LATIN. Everything else is transliterated, single capitals
// included ("U redu" -> "У реду"). Anything else that must stay Latin goes
// in a messages/sr-Cyrl.overrides.json.

// acronyms and names written in Latin in Cyrillic text too
const LATIN = new Set([
  'AVL',
  'BFS',
  'BST',
  'C++',
  'DAG',
  'DFS',
  'E',
  'Graphed',
  'JSON',
  'MIT',
  'Python',
  'STL',
  'SVG',
  'TypeScript',
])

// words where n+j or d+ž are two letters, not one (prefix + root)
const SPLIT = [
  ['konjunkc', 'конјункц'],
  ['injekc', 'инјекц'],
  ['nadživ', 'наджив'],
  ['podžupan', 'поджупан'],
]

const digraphs = [
  ['DŽ', 'Џ'],
  ['Dž', 'Џ'],
  ['dž', 'џ'],
  ['LJ', 'Љ'],
  ['Lj', 'Љ'],
  ['lj', 'љ'],
  ['NJ', 'Њ'],
  ['Nj', 'Њ'],
  ['nj', 'њ'],
]

const letters = Object.fromEntries(
  // single code points on both sides, so splitting is safe
  Array.from('abvgdđežzijklmnoprstćufhcčš', (latin, i) => [
    latin,
    'абвгдђежзијклмнопрстћуфхцчш'[i],
  ]),
)
for (const [latin, cyr] of Object.entries({ ...letters }))
  letters[latin.toUpperCase()] = cyr.toUpperCase()

function word(token) {
  let out = ''
  for (let i = 0; i < token.length; i++) {
    const split = SPLIT.find(([latin]) => token.toLowerCase().startsWith(latin, i))
    if (split) {
      const [latin, cyr] = split
      const source = token.slice(i, i + latin.length)
      out += source === source.toLowerCase() ? cyr : cyr[0].toUpperCase() + cyr.slice(1)
      i += latin.length - 1
      continue
    }
    const pair = digraphs.find(([latin]) => token.startsWith(latin, i))
    if (pair) {
      out += pair[1]
      i += pair[0].length - 1
    } else out += letters[token[i]] ?? token[i]
  }
  return out
}

const keep = (token) => /^\{\w+\}$/.test(token) || /\d/.test(token) || LATIN.has(token)

export function transliterate(text) {
  // words (letters and digits, Serbian letters included, and C++) and
  // placeholders
  return text
    .split(/(\{\w+\}|C\+\+|[\p{L}\d]+)/u)
    .map((part, i) => (i % 2 === 1 && keep(part) ? part : word(part)))
    .join('')
}

// An MDX note: only the prose. Code (fenced and inline), JSX tags,
// {expressions} and link targets stay as written.
export function transliterateMdx(source) {
  let fenced = false
  return source
    .split('\n')
    .map((line) => {
      if (/^\s*```/.test(line)) {
        fenced = !fenced
        return line
      }
      if (fenced) return line
      return line
        .split(/(`[^`]*`|<[^>]*>|\{[^}]*\}|\]\([^)]*\))/)
        .map((part, i) => (i % 2 === 1 ? part : transliterate(part)))
        .join('')
    })
    .join('\n')
}
