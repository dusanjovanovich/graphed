import {
  BTREE_LIMITS,
  BTREE_ORDERS,
  btreeMaxKeys,
  btreeMinKeys,
  type BtreeOrder,
} from '@graphed/engine'
import { PropertyList, SegmentedControl, Stack, Text } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { btreeOrderSet, selectBtreeView } from '@/store/btree'

import { LimitHint } from '../../inspector/limit-hint'
import { InsertField } from './insert-field'

// The tree as a whole: how many keys and nodes, its height, the field for
// a key to insert, and its order (the most children a node has), which
// rebuilds the tree from its keys.
export function BtreeSummary() {
  const view = useAppSelector(selectBtreeView)
  const dispatch = useAppDispatch()
  return (
    <>
      <PropertyList
        items={[
          { term: m.btreeInspector_keys(), value: view.allKeys().length },
          { term: m.btreeInspector_nodes(), value: view.nodes().length },
          { term: m.treeInspector_height(), value: view.height },
        ]}
      />
      {view.allKeys().length >= BTREE_LIMITS.keys && (
        <LimitHint>{m.btreeInspector_full({ max: BTREE_LIMITS.keys })}</LimitHint>
      )}
      <InsertField />
      <Stack gap="1">
        {/* the group's name is its label; this shows it */}
        <Text as="p" size="caption" tone="muted" aria-hidden>
          {m.btreeInspector_order()}
        </Text>
        <SegmentedControl<`${BtreeOrder}`>
          label={m.btreeInspector_order()}
          value={`${view.order}`}
          onValueChange={(value) =>
            dispatch(btreeOrderSet(BTREE_ORDERS.find((o) => `${o}` === value) ?? 3))
          }
          options={BTREE_ORDERS.map((order) => ({
            value: `${order}`,
            label: String(order),
            title: m.btreeInspector_orderTitle({
              min: btreeMinKeys(order),
              max: btreeMaxKeys(order),
            }),
          }))}
        />
        <Text as="p" size="caption" tone="muted">
          {m.btreeInspector_orderTitle({
            min: btreeMinKeys(view.order),
            max: btreeMaxKeys(view.order),
          })}
        </Text>
      </Stack>
    </>
  )
}
