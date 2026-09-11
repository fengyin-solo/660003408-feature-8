<template>
  <div class="min-h-screen bg-slate-900 text-slate-200">
    <header class="border-b border-slate-700 px-6 py-4">
      <h1 class="text-2xl font-bold text-cyan-400">语言词源图谱与多语系演化追踪</h1>
      <p class="text-sm text-slate-500 mt-1">D3.js力导向图 · 印欧语系演化 · 同源词对照 · 500+词根</p>
    </header>
    <div class="p-4 space-y-4">
      <div class="grid lg:grid-cols-3 gap-4">
        <div class="lg:col-span-2 bg-slate-800 rounded-lg p-4 border border-slate-700">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-sm font-bold text-slate-400">词源力导向网络</h3>
            <div class="flex gap-3 text-xs">
              <span v-for="f in LANGUAGE_FAMILIES" :key="f.id" class="flex items-center gap-1">
                <span class="w-3 h-3 rounded-full" :style="{backgroundColor: f.color}"></span>{{ f.name }}
              </span>
            </div>
          </div>
          <svg ref="svgRef" class="w-full bg-slate-900 rounded" style="height:460px"></svg>
        </div>
        <div class="space-y-4">
          <div class="bg-slate-800 rounded-lg p-4 border border-slate-700">
            <h3 class="text-sm font-bold text-slate-400 mb-3">语系概览</h3>
            <div class="space-y-2">
              <div v-for="f in LANGUAGE_FAMILIES" :key="f.id" class="flex items-start gap-2 text-sm">
                <span class="w-3 h-3 rounded-full mt-0.5 flex-shrink-0" :style="{backgroundColor: f.color}"></span>
                <div><div class="font-bold">{{ f.name }}</div><div class="text-xs text-slate-500">{{ f.era }} · {{ f.languages.join('/') }}</div></div>
              </div>
            </div>
          </div>
          <div v-if="store.selectedNode" class="bg-slate-800 rounded-lg p-4 border border-slate-700">
            <h3 class="text-sm font-bold text-slate-400 mb-2">选中节点</h3>
            <div class="text-lg font-bold text-cyan-400">{{ store.selectedNode.word }}</div>
            <div class="text-sm text-slate-400">{{ store.selectedNode.language }} — {{ store.selectedNode.meaning }}</div>
          </div>
          <div class="bg-slate-800 rounded-lg p-4 border border-slate-700 text-xs text-slate-400">
            <h3 class="text-sm font-bold text-slate-400 mb-2">Grimm定律</h3>
            <div class="space-y-1">
              <div class="bg-slate-900 rounded p-2"><span class="text-cyan-400">p→f: </span>pater → father</div>
              <div class="bg-slate-900 rounded p-2"><span class="text-green-400">t→θ: </span>tres → three</div>
              <div class="bg-slate-900 rounded p-2"><span class="text-orange-400">k→h: </span>cord → heart</div>
            </div>
          </div>
        </div>
      </div>
      <div class="bg-slate-800 rounded-lg p-4 border border-slate-700">
        <h3 class="text-sm font-bold text-slate-400 mb-3">同源词对照表</h3>
        <div class="flex gap-2 mb-3">
          <input v-model="store.searchQuery" placeholder="搜索词根/含义..." class="flex-1 bg-slate-900 border border-slate-600 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-cyan-500" />
          <select v-model="store.selectedFamily" class="bg-slate-900 border border-slate-600 rounded px-2 text-sm text-slate-300">
            <option value="all">全部语系</option>
            <option v-for="f in LANGUAGE_FAMILIES" :key="f.id" :value="f.id">{{ f.name }}</option>
          </select>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 mb-3">
          <span class="text-xs text-slate-500">显示列</span>
          <button v-for="col in columnDefs" :key="col.key" @click="store.toggleColumn(col.key)"
            class="px-2 py-0.5 rounded text-xs border transition-colors"
            :class="store.visibleColumns.includes(col.key) ? col.chip : 'border-slate-600 text-slate-500 hover:text-slate-300'">
            {{ col.label }}
          </button>
          <span class="text-xs text-slate-500 ml-auto">点击表头排序 · 共 {{ store.sortedCognates.length }} 条</span>
        </div>
        <div class="overflow-x-auto max-h-64 overflow-y-auto">
          <table class="w-full text-xs">
            <thead class="sticky top-0 bg-slate-700">
              <tr>
                <th v-for="col in visibleColumnDefs" :key="col.key" @click="store.toggleSort(col.key)"
                  class="px-2 py-2 text-left cursor-pointer select-none whitespace-nowrap hover:bg-slate-600"
                  :class="col.header">
                  {{ col.label }}
                  <span v-if="store.sortKey === col.key" class="text-[10px]">{{ store.sortDir === 'asc' ? '▲' : '▼' }}</span>
                  <span v-else class="text-[10px] text-slate-500">⇅</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="cs in store.sortedCognates" :key="cs.root" class="border-t border-slate-700 hover:bg-slate-700">
                <td v-for="col in visibleColumnDefs" :key="col.key" class="px-2 py-1.5" :class="col.cell">
                  {{ store.cellText(cs, col.key) || '—' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import * as d3 from 'd3'
import { useEtymologyStore, LANGUAGE_FAMILIES, LANGUAGE_COLUMNS } from './store/etymology'

const store = useEtymologyStore()
const svgRef = ref<SVGSVGElement | null>(null)
const COLORS: Record<string, string> = { ie: '#3b82f6', st: '#22c55e', aa: '#f59e0b', ural: '#8b5cf6' }

// 对照表列定义：固定列 + 语言列（颜色沿用原硬编码配色，未知语言用回退色板）
interface ColumnStyle { header: string; cell: string; chip: string }
interface ColumnDef extends ColumnStyle { key: string; label: string }

const LANG_STYLES: Record<string, ColumnStyle> = {
  '英语': { header: 'text-cyan-400', cell: 'font-mono text-cyan-300', chip: 'border-cyan-500 text-cyan-300 bg-cyan-500/10' },
  '法语': { header: 'text-blue-400', cell: 'font-mono text-blue-300', chip: 'border-blue-500 text-blue-300 bg-blue-500/10' },
  '德语': { header: 'text-green-400', cell: 'font-mono text-green-300', chip: 'border-green-500 text-green-300 bg-green-500/10' },
  '西班牙语': { header: 'text-orange-400', cell: 'font-mono text-orange-300', chip: 'border-orange-500 text-orange-300 bg-orange-500/10' },
  '俄语': { header: 'text-purple-400', cell: 'font-mono text-purple-300', chip: 'border-purple-500 text-purple-300 bg-purple-500/10' },
  '拉丁语': { header: 'text-yellow-400', cell: 'font-mono text-yellow-300', chip: 'border-yellow-500 text-yellow-300 bg-yellow-500/10' },
}
const FALLBACK_STYLES: ColumnStyle[] = [
  { header: 'text-rose-400', cell: 'font-mono text-rose-300', chip: 'border-rose-500 text-rose-300 bg-rose-500/10' },
  { header: 'text-emerald-400', cell: 'font-mono text-emerald-300', chip: 'border-emerald-500 text-emerald-300 bg-emerald-500/10' },
  { header: 'text-sky-400', cell: 'font-mono text-sky-300', chip: 'border-sky-500 text-sky-300 bg-sky-500/10' },
  { header: 'text-fuchsia-400', cell: 'font-mono text-fuchsia-300', chip: 'border-fuchsia-500 text-fuchsia-300 bg-fuchsia-500/10' },
]
const BASE_STYLE: ColumnStyle = { header: 'text-slate-300', cell: '', chip: 'border-slate-400 text-slate-200 bg-slate-500/10' }

const columnDefs: ColumnDef[] = [
  { key: 'root', label: '词根', ...BASE_STYLE, cell: 'font-mono text-slate-200 font-bold' },
  { key: 'meaning', label: '含义', ...BASE_STYLE, cell: 'text-slate-400' },
  ...LANGUAGE_COLUMNS.map((lang, i): ColumnDef => {
    const s = LANG_STYLES[lang] || FALLBACK_STYLES[i % FALLBACK_STYLES.length]
    return { key: lang, label: lang, ...s }
  }),
]
const visibleColumnDefs = computed(() => columnDefs.filter(c => store.visibleColumns.includes(c.key)))

function drawGraph() {
  if (!svgRef.value) return
  const svg = d3.select(svgRef.value)
  svg.selectAll('*').remove()
  const W = svgRef.value.getBoundingClientRect().width || 700, H = 460
  const nodes = store.graph.nodes.map((n: any) => ({ ...n }))
  const links = store.graph.links.map((l: any) => ({ ...l }))
  const sim = d3.forceSimulation(nodes as any)
    .force('link', d3.forceLink(links as any).id((d: any) => d.id).distance(55))
    .force('charge', d3.forceManyBody().strength(-100))
    .force('center', d3.forceCenter(W / 2, H / 2))
    .force('collision', d3.forceCollide(22))
  const g = svg.append('g')
  svg.call(d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.2, 3]).on('zoom', (e) => g.attr('transform', e.transform)) as any)
  const link = g.append('g').selectAll('line').data(links).join('line')
    .attr('stroke', '#475569').attr('stroke-width', 1).attr('opacity', 0.5)
  const node = g.append('g').selectAll('g').data(nodes).join('g')
    .call(d3.drag<any, any>()
      .on('start', (e, d: any) => { if (!e.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y })
      .on('drag', (e, d: any) => { d.fx = e.x; d.fy = e.y })
      .on('end', (e, d: any) => { if (!e.active) sim.alphaTarget(0); d.fx = null; d.fy = null }))
    .on('click', (_: any, d: any) => { store.selectedNode = d })
  node.append('circle')
    .attr('r', (d: any) => d.language === 'Proto-IE' ? 12 : 7)
    .attr('fill', (d: any) => COLORS[d.family] || '#64748b')
    .attr('stroke', '#1e293b').attr('stroke-width', 1.5)
  node.append('text').attr('dy', -14).attr('text-anchor', 'middle').attr('font-size', 9).attr('fill', '#e2e8f0')
    .text((d: any) => d.word.length > 8 ? d.word.slice(0, 8) + '…' : d.word)
  node.append('title').text((d: any) => `${d.word} (${d.language}): ${d.meaning}`)
  sim.on('tick', () => {
    link.attr('x1', (d: any) => d.source.x).attr('y1', (d: any) => d.source.y)
      .attr('x2', (d: any) => d.target.x).attr('y2', (d: any) => d.target.y)
    node.attr('transform', (d: any) => `translate(${d.x},${d.y})`)
  })
}

onMounted(() => { setTimeout(drawGraph, 100) })
</script>
