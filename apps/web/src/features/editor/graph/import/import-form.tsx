import { useRef, type DragEvent } from 'react'
import { FileUp } from 'lucide-react'

import {
  Button,
  DialogClose,
  DialogFooter,
  Field,
  Hint,
  Inline,
  SegmentedControl,
  Stack,
  Textarea,
} from '@graphed/ui'
import { IMPORT_LIMITS } from '@graphed/engine'
import { engineText } from '@/i18n'
import { m } from '@/paraglide/messages.js'

import { useImportDraft, type Draft, type FormatChoice } from './use-import-draft'

const ACCEPT = '.txt,.csv,.tsv,.json,text/plain,text/csv,application/json'

const placeholders: Record<FormatChoice, () => string> = {
  auto: () => 'A B 4\nA -> C\nB C',
  edgeList: () => 'A B 4\nA -> C\nB C',
  matrix: () => 'A B C\n0 4 1\n4 0 2\n1 2 0',
  json: () => '{ "format": "graphed", "version": 2, … }',
}

// The import dialog's body: a format, the text (pasted, typed, opened or
// dropped), what it parses to, and Import.
export function ImportForm({ onImport }: { onImport: (draft: Draft & { kind: 'graph' }) => void }) {
  const { text, setText, openFile, fileTooLarge, choice, setChoice, draft, final } =
    useImportDraft()
  const drop = (event: DragEvent) => {
    const [dropped] = event.dataTransfer.files
    if (!dropped) return
    event.preventDefault()
    void openFile(dropped)
  }
  const error = fileTooLarge
    ? m.import_fileTooLarge({ size: IMPORT_LIMITS.chars / 1000 })
    : problem(draft)

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault()
        const current = final()
        if (current.kind === 'graph') onImport(current)
      }}
    >
      <Stack gap="3">
        <SegmentedControl
          label={m.import_format()}
          value={choice}
          onValueChange={setChoice}
          options={[
            { value: 'auto', label: m.import_auto() },
            { value: 'edgeList', label: m.import_edgeList() },
            { value: 'matrix', label: m.import_matrix() },
            { value: 'json', label: 'JSON' },
          ]}
        />
        <Field label={m.import_text()} error={error}>
          {(field) => (
            <Textarea
              {...field}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={drop}
              placeholder={placeholders[choice]()}
              spellCheck={false}
              className="max-h-80 min-h-40 font-mono"
            />
          )}
        </Field>
        <Inline gap="3" justify="between" wrap>
          <OpenFileButton onFile={(picked) => void openFile(picked)} />
          {draft.kind === 'graph' && <Hint live>{summary(draft)}</Hint>}
        </Inline>
      </Stack>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {m.import_cancel()}
          </Button>
        </DialogClose>
        <Button type="submit" disabled={draft.kind !== 'graph'}>
          {m.import_confirm()}
        </Button>
      </DialogFooter>
    </form>
  )
}

// Opens a text or JSON file from the device.
function OpenFileButton({ onFile }: { onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
        <FileUp aria-hidden />
        {m.import_openFile()}
      </Button>
      {/* oxlint-disable-next-line react/forbid-elements -- a hidden file picker, opened by the button above; there is nothing to style */}
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        hidden
        aria-label={m.import_openFile()}
        onChange={(event) => {
          const picked = event.target.files?.[0]
          if (picked) onFile(picked)
          // so picking the same file again still reads it
          event.target.value = ''
        }}
      />
    </>
  )
}

function problem(draft: Draft): string | undefined {
  if (draft.kind === 'badJson') return m.import_badJson()
  if (draft.kind === 'error') return engineText(draft.error.key, draft.error.params)
  return undefined
}

// "6 nodes, 7 edges · weighted · directed"
function summary({ graph }: Draft & { kind: 'graph' }) {
  const parts = [
    `${m.inspector_nodeCount({ count: graph.nodes.length })}, ${m.inspector_edgeCount({ count: graph.edges.length })}`,
    graph.directed ? m.inspector_directed() : m.inspector_undirected(),
  ]
  if (graph.weighted) parts.push(m.inspector_weighted())
  return parts.join(' · ')
}
