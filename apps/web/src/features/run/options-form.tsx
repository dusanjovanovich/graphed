import type { AnyAlgorithm } from '@graphed/engine'
import { engineText } from '@/i18n'
import { useActiveStructure } from '@/routing'
import { useAppSelector } from '@/store'
import { selectEffectiveOptions } from '@/store/player'

import { optionSpecs } from './algorithm-options'
import { widgetsFor } from './structures'

// The algorithm's options, built from its specs. A field starts over from
// the value when the algorithm or the value changes (another algorithm, a
// link, a commit shown the way it's typed), so no draft outlives them.
export function OptionsForm({ algorithm }: { algorithm: AnyAlgorithm }) {
  const values = useAppSelector((s) => selectEffectiveOptions(s, algorithm.id))
  const widgets = widgetsFor(useActiveStructure())
  return optionSpecs(algorithm).map(([name, spec]) => {
    const Widget = widgets[spec.kind]
    return Widget ? (
      <Widget
        key={`${algorithm.id}:${name}:${JSON.stringify(values?.[name] ?? null)}`}
        algorithm={algorithm.id}
        name={name}
        label={engineText(spec.label)}
        value={values?.[name]}
      />
    ) : null
  })
}
