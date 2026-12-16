import { Play } from 'lucide-react'
import { useNavigate } from 'react-router'

import { Button, PropertyList } from '@graphed/ui'
import { engineText } from '@/i18n'
import { m } from '@/paraglide/messages.js'
import { paths, useActiveStructure, useAlgorithm, type StructureKind } from '@/routing'
import { useAppDispatch } from '@/store'
import { loadPreset } from '@/store/presets'

import { runYours } from './run-yours'

// The components a note can use (passed to the MDX document, not imported
// by it, so notes stay text).

// time and space, as a small list
export function Complexity({ time, space }: { time: string; space: string }) {
  return (
    <PropertyList
      className="font-mono text-body"
      items={[
        { term: m.learn_time(), value: time },
        { term: m.learn_space(), value: space },
      ]}
    />
  )
}

// the button's words, named for the structure
const tryItOn: Record<StructureKind, (params: { name: string }) => string> = {
  graph: ({ name }) => m.learn_tryItOn({ graph: name }),
  tree: m.learn_tryItOnTree,
  heap: m.learn_tryItOnHeap,
  btree: m.learn_tryItOnTree,
  trie: m.learn_tryItOnTrie,
  huffman: m.learn_tryItOnHuffman,
  'union-find': m.learn_tryItOnForest,
  'segment-tree': m.learn_tryItOnValues,
}

// Opens Run on this algorithm; with a preset, on that graph (undoably
// replacing the current one, as the button says).
export function TryIt({ preset }: { preset?: string | undefined }) {
  const algorithm = useAlgorithm()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const structure = useActiveStructure()
  // the algorithm's own structure's presets
  const example = algorithm.structure.presets.find((p: { id: string }) => p.id === preset)
  return (
    <Button
      className="self-start"
      onClick={() => {
        const open = () => void navigate(paths.run(algorithm.structure.kind, algorithm.id))
        // Run opens on the example once it is in; if it can't load, on what is there
        if (example) void dispatch(loadPreset(algorithm.structure.kind, example.id)).then(open)
        else open()
      }}
    >
      <Play aria-hidden />
      {example ? tryItOn[structure]({ name: engineText(example.label) }) : runYours[structure]()}
    </Button>
  )
}
