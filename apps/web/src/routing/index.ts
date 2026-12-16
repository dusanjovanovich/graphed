// URLs and route state shared by the app shell and features.
export { algorithmRoute } from './algorithm-loader'
export { useAlgorithm } from './use-algorithm'
export {
  useActiveStructure,
  useCurrentView,
  useMatchedAlgorithm,
  useStructure,
  ViewStructure,
} from './hooks'
export {
  CPP_PAGE,
  defaultStructure,
  isCppPage,
  paths,
  pathUnder,
  structureKinds,
  structureOf,
  viewHandle,
  type StructureKind,
  type View,
} from './paths'
export { useRouteMeta } from './use-route-meta'
