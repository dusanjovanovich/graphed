import { MAX_WORDS, parsePrefix, parseWords } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'

import type { FieldProps } from '../run-parts'
import { TextOption } from '../text-option'

// The words a trie run takes, typed as `cat car dog`.
export function WordsField(props: FieldProps) {
  return (
    <TextOption
      {...props}
      parse={parseWords}
      invalid={m.trieFromWords_invalid({ max: MAX_WORDS })}
      width="w-40"
    />
  )
}

// The prefix a listing starts from.
export function PrefixField(props: FieldProps) {
  return (
    <TextOption
      {...props}
      parse={parsePrefix}
      invalid={m.trieInspector_wordInvalid()}
      width="w-24"
    />
  )
}
