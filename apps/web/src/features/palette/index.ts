// The command palette (⌘K). Loaded on first open; it opens once the
// algorithms it lists and their texts are there (`ready`).
import { loadAllAlgorithmTexts } from '@/i18n/algorithm-texts'
import { loadAllAlgorithms } from '@/lib/algorithms'

export const ready = () => Promise.all([loadAllAlgorithmTexts(), loadAllAlgorithms()])

export { CommandPalette } from './command-palette'
