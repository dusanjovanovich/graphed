import { isAvlBalanced, isRedBlackColored, isSearchTree, TREE_LIMITS } from '@graphed/engine'
import { PropertyList } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectTree, selectTreeView } from '@/store/tree'

import { LimitHint } from '../../inspector/limit-hint'

// The tree as a whole: its size and height, whether its keys are in search
// order (what the search-tree algorithms need), whether it is balanced as
// AVL trees are, and, once any node has a colour, whether the colours
// follow the red-black rules.
export function TreeSummary() {
  const tree = useAppSelector(selectTree)
  const view = useAppSelector(selectTreeView)
  return (
    <>
      <PropertyList
        items={[
          { term: m.treeInspector_nodes(), value: view.size },
          { term: m.treeInspector_height(), value: view.height },
          {
            term: m.treeInspector_searchTree(),
            value: isSearchTree(tree) ? m.treeInspector_isSearch() : m.treeInspector_notSearch(),
          },
          {
            term: m.treeInspector_avl(),
            value: isAvlBalanced(tree) ? m.treeInspector_isAvl() : m.treeInspector_notAvl(),
          },
          ...(tree.nodes.some((n) => n.color !== undefined)
            ? [
                {
                  term: m.treeInspector_redBlack(),
                  value: isRedBlackColored(tree)
                    ? m.treeInspector_isRedBlack()
                    : m.treeInspector_notRedBlack(),
                },
              ]
            : []),
        ]}
      />
      {view.size >= TREE_LIMITS.nodes && (
        <LimitHint>{m.treeInspector_full({ max: TREE_LIMITS.nodes })}</LimitHint>
      )}
    </>
  )
}
