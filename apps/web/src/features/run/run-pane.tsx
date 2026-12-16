import { useKeptState } from '@graphed/hooks'
import { Heading, Inline, Tabs, TabsContent, TabsList, TabsTrigger } from '@graphed/ui'
import { NotePane } from '@/features/note'
import { m } from '@/paraglide/messages.js'

import { CodeTab } from './code-tab'
import { StateTab } from './state-tab'
import { useAlgorithm, useStructure } from '@/routing'

// The Run view's details pane: the algorithm's state, its code and its
// theory note.
export function RunPane() {
  const algorithm = useAlgorithm()
  const structure = useStructure()
  // kept across a remount, so a language switch stays on the same tab
  const [tab, setTab] = useKeptState(`run-pane-tab:${structure ?? ''}`, 'state')
  return (
    <Tabs value={tab} onValueChange={setTab} className="min-h-0 gap-0">
      {/* a header row like the Build inspector's (PaneHeader): the pane's
          heading, then its tabs, which are what the eye reads as the title */}
      <Inline as="header" className="h-commandbar shrink-0 border-b px-2">
        <Heading level={2} className="sr-only">
          {m.rail_run()}
        </Heading>
        <TabsList>
          <TabsTrigger value="state">{m.pane_state()}</TabsTrigger>
          <TabsTrigger value="code">{m.pane_code()}</TabsTrigger>
          <TabsTrigger value="learn">{m.pane_learn()}</TabsTrigger>
        </TabsList>
      </Inline>
      <TabsContent value="state" className="overflow-y-auto">
        <StateTab />
      </TabsContent>
      <TabsContent value="code" className="overflow-y-auto">
        <CodeTab />
      </TabsContent>
      <TabsContent value="learn" className="overflow-y-auto">
        <NotePane algorithm={algorithm} />
      </TabsContent>
    </Tabs>
  )
}
