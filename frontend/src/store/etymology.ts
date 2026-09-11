import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { CognateSet } from '../types'
import { COGNATE_SETS, LANGUAGE_FAMILIES, buildGraph } from '../mock/data'
export { LANGUAGE_FAMILIES, COGNATE_SETS }

// 对照表固定列 + 从数据中收集出现的语言列（保持出现顺序）
export const BASE_COLUMNS = ['root', 'meaning'] as const
export const LANGUAGE_COLUMNS = [...new Set(COGNATE_SETS.flatMap(cs => Object.keys(cs.languages)))]
export const ALL_COLUMNS = [...BASE_COLUMNS, ...LANGUAGE_COLUMNS]

export type SortDir = 'asc' | 'desc'

export const useEtymologyStore = defineStore('etymology', () => {
  const graph = ref(buildGraph())
  const selectedNode = ref<any>(null)
  const searchQuery = ref('')
  const selectedFamily = ref('all')

  // 列显示与排序状态
  const visibleColumns = ref<string[]>([...ALL_COLUMNS])
  const sortKey = ref<string>('root')
  const sortDir = ref<SortDir>('asc')

  function toggleColumn(key: string) {
    const i = visibleColumns.value.indexOf(key)
    if (i >= 0) {
      // 至少保留一列，避免对照表变空
      if (visibleColumns.value.length > 1) visibleColumns.value.splice(i, 1)
    } else {
      // 按 ALL_COLUMNS 的原始顺序插回，保持列顺序稳定
      visibleColumns.value = ALL_COLUMNS.filter(c => c === key || visibleColumns.value.includes(c))
    }
  }

  function toggleSort(key: string) {
    if (sortKey.value === key) {
      sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
    } else {
      sortKey.value = key
      sortDir.value = 'asc'
    }
  }

  const filteredCognates = computed(() =>
    COGNATE_SETS.filter(cs => {
      const q = searchQuery.value.toLowerCase()
      const matchSearch = !q || cs.root.toLowerCase().includes(q) || cs.meaning.includes(q) || Object.values(cs.languages).some((w: string) => w.toLowerCase().includes(q))
      const matchFamily = selectedFamily.value === 'all' || cs.family === selectedFamily.value
      return matchSearch && matchFamily
    })
  )

  function cellText(cs: CognateSet, key: string): string {
    if (key === 'root') return cs.root
    if (key === 'meaning') return cs.meaning
    return cs.languages[key] || ''
  }

  const sortedCognates = computed(() => {
    const rows = [...filteredCognates.value]
    const key = sortKey.value
    const dir = sortDir.value === 'asc' ? 1 : -1
    return rows.sort((a, b) => {
      const va = cellText(a, key), vb = cellText(b, key)
      // 缺失词形的语言列始终排在最后，不随升降序翻转
      if (!va && !vb) return 0
      if (!va) return 1
      if (!vb) return -1
      return va.localeCompare(vb, 'zh') * dir
    })
  })

  return {
    graph, selectedNode, searchQuery, selectedFamily, filteredCognates,
    visibleColumns, sortKey, sortDir, toggleColumn, toggleSort, sortedCognates, cellText,
  }
})
