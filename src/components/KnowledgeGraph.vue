<template>
  <section class="graph-section">
    <div class="section-head">
      <div class="section-title-group">
        <h2 class="section-title">角色视角知识图谱</h2>
        <span class="section-count">
          {{ graph.role.name }}视角 · {{ graph.nodes.length }} 份文档 / {{ graph.edges.length }} 条派生关系
        </span>
      </div>

      <div class="graph-controls">
        <div class="legend">
          <span class="legend-item"><i class="leg-dot pub"></i>公共标准</span>
          <span class="legend-item"><i class="leg-dot req"></i>来源/需求</span>
          <span class="legend-item"><i class="leg-dot tech"></i>方案/研发</span>
          <span class="legend-item"><i class="leg-dot test"></i>测试</span>
          <span class="legend-item"><i class="leg-dot ext"></i>对外可承诺</span>
          <span class="legend-item"><i class="leg-dot rev"></i>待复核</span>
        </div>

        <button type="button" class="reheat-btn" @click="initSimulation">
          重新散开
        </button>

        <select
          class="graph-proj-select"
          aria-label="按功能域聚焦图谱"
          :value="graph.domainFilter"
          @change="$emit('update:graphDomain', $event.target.value)"
        >
          <option value="全部">全部功能域</option>
          <option v-for="dom in graph.availableDomains" :key="dom" :value="dom">
            聚焦：{{ dom }}
          </option>
        </select>

        <select
          class="graph-proj-select"
          aria-label="选择图谱项目"
          :value="graph.projectId"
          @change="$emit('update:graphProject', $event.target.value)"
        >
          <option v-for="proj in projects" :key="proj.id" :value="proj.id">
            {{ proj.name }}
          </option>
        </select>
      </div>
    </div>

    <div class="graph-card">
      <div v-if="graph.nodes.length === 0" class="graph-empty">
        当前角色在此项目下暂无可见的知识节点
      </div>

      <div v-else class="canvas-wrap">
        <svg
          ref="svgRef"
          viewBox="0 0 1000 460"
          class="kg-svg"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointerleave="onPointerUp"
        >
          <defs>
            <marker
              id="kg-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#94A3B8" />
            </marker>
            <marker
              id="kg-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1D4ED8" />
            </marker>
          </defs>

          <!-- 关系连线 -->
          <g>
            <line
              v-for="link in simLinks"
              :key="link.id"
              :x1="link.source.x"
              :y1="link.source.y"
              :x2="link.isDerive ? trimEndX(link) : link.target.x"
              :y2="link.isDerive ? trimEndY(link) : link.target.y"
              :stroke="linkStroke(link)"
              :stroke-width="linkWidth(link)"
              :stroke-dasharray="link.isDerive ? 'none' : '3 3'"
              :opacity="linkOpacity(link)"
              :marker-end="link.isDerive ? (isLinkHighlighted(link) ? 'url(#kg-arrow-active)' : 'url(#kg-arrow)') : undefined"
            />
          </g>

          <!-- 圆球节点 -->
          <g
            v-for="node in simNodes"
            :key="node.id"
            class="sphere-node"
            :class="{ clickable: node.kind === 'doc', dragging: dragNodeId === node.id }"
            :opacity="nodeOpacity(node)"
            @pointerdown.stop="onNodePointerDown($event, node)"
            @mouseenter="hoveredId = node.id"
            @mouseleave="hoveredId = null"
          >
            <!-- 待复核外光环 -->
            <circle
              v-if="node.t5 === '待复核'"
              :cx="node.x"
              :cy="node.y"
              :r="node.r + 5"
              fill="none"
              stroke="#F59E0B"
              stroke-width="1.5"
              stroke-dasharray="3 2"
            />

            <!-- 悬停光环 -->
            <circle
              v-if="hoveredId === node.id"
              :cx="node.x"
              :cy="node.y"
              :r="node.r + 4"
              fill="none"
              stroke="#1D4ED8"
              stroke-width="1.6"
              opacity="0.65"
            />

            <!-- 球体 -->
            <circle
              :cx="node.x"
              :cy="node.y"
              :r="hoveredId === node.id ? node.r + 1.5 : node.r"
              :fill="node.color"
              stroke="#FFFFFF"
              stroke-width="2"
            />

            <!-- 中心枢纽球内字 -->
            <text
              v-if="node.kind === 'hub'"
              :x="node.x"
              :y="node.y + 4"
              text-anchor="middle"
              class="hub-inner-text"
            >
              {{ node.shortLabel }}
            </text>

            <!-- 圆球下方标签 -->
            <text
              v-if="node.kind !== 'hub'"
              :x="node.x"
              :y="node.y + node.r + 13"
              text-anchor="middle"
              class="sphere-label"
              :class="{ stage: node.kind === 'stage', active: hoveredId === node.id }"
            >
              {{ node.label }}
            </text>
          </g>
        </svg>

        <!-- 左下角悬停详情浮层 -->
        <div v-if="hoveredNodeInfo" class="hover-pill">
          <span class="hover-title">{{ hoveredNodeInfo.fullTitle }}</span>
          <span v-if="hoveredNodeInfo.sub" class="hover-sub">{{ hoveredNodeInfo.sub }}</span>
        </div>
      </div>

      <div class="graph-footer">
        <span>操作提示：按住任意圆球可拖拽调整布局，悬停查看上下游连线，单击文档圆球直接打开正文阅读。</span>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'

const props = defineProps({
  graph: { type: Object, required: true },
  projects: { type: Array, required: true }
})

const emit = defineEmits(['update:graphProject', 'update:graphDomain', 'open-node'])

const W = 1000
const H = 460
const CX = W / 2
const CY = H / 2

const svgRef = ref(null)
const simNodes = ref([])
const simLinks = ref([])
const hoveredId = ref(null)
const dragNodeId = ref(null)

let dragStartScreen = { x: 0, y: 0 }
let hasDragged = false
let rafId = null
let simTicks = 0

function colorByDoc(doc) {
  if (doc.t5 === '待复核') return '#D97706'
  if (doc.t6 === '对外可承诺') return '#0284C7'
  if (doc.dir === '_公共资料') return '#6D28D9'
  if (doc.dir === '00_项目来源' || doc.dir === '01_产品需求') return '#2563EB'
  if (doc.dir === '02_技术方案' || doc.dir === '03_研发实现') return '#0D9488'
  if (doc.dir === '04_测试') return '#15803D'
  return '#475569'
}

function clipLabel(str, maxLen) {
  if (!str) return ''
  return str.length > maxLen ? `${str.slice(0, maxLen)}…` : str
}

function buildGraphElements() {
  const g = props.graph
  if (!g.nodes || g.nodes.length === 0) {
    simNodes.value = []
    simLinks.value = []
    return
  }

  const nodes = []
  const links = []
  const nodeById = new Map()

  // 1. 中心角色枢纽球
  const hubNode = {
    id: '__hub__',
    kind: 'hub',
    shortLabel: g.role.name,
    label: `${g.role.name} · ${g.projectId}`,
    fullTitle: `${g.projectId}（${g.role.name}视角）`,
    sub: `共 ${g.nodes.length} 份可见文档`,
    r: 24,
    color: '#1D4ED8',
    x: CX,
    y: CY,
    vx: 0,
    vy: 0
  }
  nodes.push(hubNode)
  nodeById.set(hubNode.id, hubNode)

  // 2. 计算每个文档的连接度（决定圆球大小）
  const degreeMap = new Map()
  for (const e of g.edges) {
    degreeMap.set(e.from, (degreeMap.get(e.from) || 0) + 1)
    degreeMap.set(e.to, (degreeMap.get(e.to) || 0) + 1)
  }

  // 3. 阶段分类球（均匀分布在中心周围）
  const colCount = g.columns.length
  g.columns.forEach((col, cIdx) => {
    const angle = (cIdx / Math.max(1, colCount)) * Math.PI * 2 - Math.PI / 2
    const stageId = `__stage_${col.id}__`
    const stageNode = {
      id: stageId,
      kind: 'stage',
      label: col.label.replace(/^\d{2}_/, ''),
      fullTitle: col.label,
      sub: `${col.items.length} 份文档`,
      r: 13,
      color: '#64748B',
      x: CX + Math.cos(angle) * 115,
      y: CY + Math.sin(angle) * 95,
      vx: 0,
      vy: 0
    }
    nodes.push(stageNode)
    nodeById.set(stageId, stageNode)

    links.push({
      id: `hub-${stageId}`,
      source: hubNode,
      target: stageNode,
      isDerive: false,
      dist: 110
    })

    // 4. 文档圆球围绕阶段球展开
    col.items.forEach((doc, iIdx) => {
      const spreadAngle = angle + ((iIdx - (col.items.length - 1) / 2) * 0.42)
      const deg = degreeMap.get(doc.id) || 0
      const radius = Math.min(18, 10 + deg * 2)
      const docNode = {
        id: doc.id,
        kind: 'doc',
        project: doc.project,
        dir: doc.dir,
        t2: doc.t2,
        t5: doc.t5,
        t6: doc.t6,
        label: clipLabel(doc.shortTitle, 10),
        fullTitle: doc.title,
        sub: `${doc.dir} · ${doc.t5} / ${doc.t6}（点击打开正文）`,
        r: radius,
        color: colorByDoc(doc),
        x: stageNode.x + Math.cos(spreadAngle) * 95 + (Math.random() - 0.5) * 12,
        y: stageNode.y + Math.sin(spreadAngle) * 85 + (Math.random() - 0.5) * 12,
        vx: 0,
        vy: 0
      }
      nodes.push(docNode)
      nodeById.set(doc.id, docNode)

      links.push({
        id: `${stageId}-${doc.id}`,
        source: stageNode,
        target: docNode,
        isDerive: false,
        dist: 82
      })
    })
  })

  // 5. 真实文档间派生关系实线
  for (const e of g.edges) {
    const src = nodeById.get(e.from)
    const dst = nodeById.get(e.to)
    if (src && dst) {
      links.push({
        id: `derive-${e.id}`,
        source: src,
        target: dst,
        isDerive: true,
        dist: 130
      })
    }
  }

  simNodes.value = nodes
  simLinks.value = links
}

function stepPhysics() {
  const nodes = simNodes.value
  const links = simLinks.value
  if (nodes.length === 0) return

  // 1. 节点间斥力
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i]
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j]
      let dx = b.x - a.x
      let dy = b.y - a.y
      let distSq = dx * dx + dy * dy
      if (distSq < 1) {
        dx = 0.5
        dy = 0.5
        distSq = 1
      }
      const dist = Math.sqrt(distSq)
      const minGap = a.r + b.r + 34
      const repulse = dist < minGap ? 2200 / distSq : 1250 / distSq
      const fx = (dx / dist) * repulse
      const fy = (dy / dist) * repulse
      if (a.id !== dragNodeId.value) {
        a.vx -= fx
        a.vy -= fy
      }
      if (b.id !== dragNodeId.value) {
        b.vx += fx
        b.vy += fy
      }
    }
  }

  // 2. 连线弹簧引力
  for (const link of links) {
    const { source: s, target: t, dist: targetDist, isDerive } = link
    const dx = t.x - s.x
    const dy = t.y - s.y
    const dist = Math.sqrt(dx * dx + dy * dy) || 1
    const k = isDerive ? 0.025 : 0.045
    const force = (dist - targetDist) * k
    const fx = (dx / dist) * force
    const fy = (dy / dist) * force
    if (s.id !== dragNodeId.value) {
      s.vx += fx
      s.vy += fy
    }
    if (t.id !== dragNodeId.value) {
      t.vx -= fx
      t.vy -= fy
    }
  }

  // 3. 中心向心力与阻尼更新
  for (const n of nodes) {
    if (n.id === dragNodeId.value) continue
    const centerPull = n.kind === 'hub' ? 0.08 : 0.008
    n.vx = (n.vx + (CX - n.x) * centerPull) * 0.82
    n.vy = (n.vy + (CY - n.y) * centerPull) * 0.82
    n.x += n.vx
    n.y += n.vy

    // 画布边界保护（留出下方文字空间）
    const padX = n.r + 38
    const padTop = n.r + 16
    const padBottom = n.r + 28
    if (n.x < padX) { n.x = padX; n.vx *= -0.3 }
    if (n.x > W - padX) { n.x = W - padX; n.vx *= -0.3 }
    if (n.y < padTop) { n.y = padTop; n.vy *= -0.3 }
    if (n.y > H - padBottom) { n.y = H - padBottom; n.vy *= -0.3 }
  }
}

function runLoop() {
  stepPhysics()
  simTicks += 1
  if (simTicks < 180 || dragNodeId.value) {
    rafId = requestAnimationFrame(runLoop)
  } else {
    rafId = null
  }
}

function initSimulation() {
  if (rafId) cancelAnimationFrame(rafId)
  buildGraphElements()
  simTicks = 0
  rafId = requestAnimationFrame(runLoop)
}

function wakeSimulation() {
  simTicks = 100
  if (!rafId) {
    rafId = requestAnimationFrame(runLoop)
  }
}

watch(
  () => [props.graph.projectId, props.graph.role.id, props.graph.domainFilter, props.graph.nodes.length],
  () => {
    hoveredId.value = null
    initSimulation()
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
})

function screenToSvg(e) {
  const svg = svgRef.value
  if (!svg) return { x: CX, y: CY }
  const rect = svg.getBoundingClientRect()
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H
  }
}

function onNodePointerDown(e, node) {
  dragNodeId.value = node.id
  dragStartScreen = { x: e.clientX, y: e.clientY }
  hasDragged = false
  wakeSimulation()
}

function onPointerMove(e) {
  if (!dragNodeId.value) return
  const distMove = Math.hypot(e.clientX - dragStartScreen.x, e.clientY - dragStartScreen.y)
  if (distMove > 5) {
    hasDragged = true
  }
  const node = simNodes.value.find((n) => n.id === dragNodeId.value)
  if (node) {
    const pt = screenToSvg(e)
    node.x = Math.max(node.r + 30, Math.min(W - node.r - 30, pt.x))
    node.y = Math.max(node.r + 14, Math.min(H - node.r - 26, pt.y))
    node.vx = 0
    node.vy = 0
  }
}

function onPointerUp() {
  if (!dragNodeId.value) return
  const currentId = dragNodeId.value
  dragNodeId.value = null

  if (!hasDragged) {
    const node = simNodes.value.find((n) => n.id === currentId)
    if (node && node.kind === 'doc') {
      emit('open-node', { projectId: node.project, docId: node.id })
    }
  }
}

const neighborSet = computed(() => {
  const set = new Set()
  if (!hoveredId.value) return set
  set.add(hoveredId.value)
  for (const l of simLinks.value) {
    if (l.source.id === hoveredId.value) set.add(l.target.id)
    if (l.target.id === hoveredId.value) set.add(l.source.id)
  }
  return set
})

const hoveredNodeInfo = computed(() => {
  if (!hoveredId.value) return null
  return simNodes.value.find((n) => n.id === hoveredId.value) || null
})

function isLinkHighlighted(link) {
  if (!hoveredId.value) return false
  return link.source.id === hoveredId.value || link.target.id === hoveredId.value
}

function linkStroke(link) {
  if (isLinkHighlighted(link)) return '#1D4ED8'
  return link.isDerive ? '#94A3B8' : '#E2E8F0'
}

function linkWidth(link) {
  if (isLinkHighlighted(link)) return 2
  return link.isDerive ? 1.4 : 1
}

function linkOpacity(link) {
  if (!hoveredId.value) return link.isDerive ? 0.85 : 0.75
  return isLinkHighlighted(link) ? 1 : 0.14
}

function nodeOpacity(node) {
  if (!hoveredId.value) return 1
  return neighborSet.value.has(node.id) ? 1 : 0.22
}

// 缩短实线终点至目标圆球边缘，使箭头紧贴球面
function trimEndX(link) {
  const dx = link.target.x - link.source.x
  const dy = link.target.y - link.source.y
  const dist = Math.sqrt(dx * dx + dy * dy) || 1
  const offset = link.target.r + 5
  return link.target.x - (dx / dist) * offset
}

function trimEndY(link) {
  const dx = link.target.x - link.source.x
  const dy = link.target.y - link.source.y
  const dist = Math.sqrt(dx * dx + dy * dy) || 1
  const offset = link.target.r + 5
  return link.target.y - (dy / dist) * offset
}
</script>

<style scoped>
.graph-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.section-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.section-count {
  font-size: 11.5px;
  color: var(--text-secondary);
  background: var(--bg-subtle);
  padding: 1px 7px;
  border-radius: 3px;
}

.graph-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 11px;
  color: var(--text-secondary);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.leg-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

.leg-dot.pub { background: #6D28D9; }
.leg-dot.req { background: #2563EB; }
.leg-dot.tech { background: #0D9488; }
.leg-dot.test { background: #15803D; }
.leg-dot.ext { background: #0284C7; }
.leg-dot.rev { background: #D97706; }

.reheat-btn {
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background: var(--bg-panel);
  color: var(--text-secondary);
  font-size: 11.5px;
}

.reheat-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.graph-proj-select {
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  background: var(--bg-panel);
  color: var(--text-primary);
  font-size: 12px;
  outline: none;
}

.graph-card {
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  overflow: hidden;
}

.graph-empty {
  padding: 36px;
  text-align: center;
  color: var(--text-muted);
  font-size: 12.5px;
}

.canvas-wrap {
  position: relative;
  background: radial-gradient(circle at 50% 50%, #FFFFFF 0%, #F8FAFC 100%);
  user-select: none;
}

.kg-svg {
  width: 100%;
  height: 460px;
  display: block;
}

.sphere-node {
  cursor: grab;
}

.sphere-node.clickable:hover {
  cursor: pointer;
}

.sphere-node.dragging {
  cursor: grabbing;
}

.hub-inner-text {
  font-size: 11.5px;
  font-weight: 600;
  fill: #FFFFFF;
  pointer-events: none;
}

.sphere-label {
  font-size: 10.5px;
  fill: #334155;
  pointer-events: none;
}

.sphere-label.stage {
  font-weight: 600;
  fill: #475569;
}

.sphere-label.active {
  font-weight: 600;
  fill: #1D4ED8;
}

.hover-pill {
  position: absolute;
  left: 12px;
  bottom: 12px;
  background: rgba(15, 23, 42, 0.9);
  color: #FFFFFF;
  padding: 6px 11px;
  border-radius: 4px;
  font-size: 11.5px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  pointer-events: none;
  max-width: 460px;
}

.hover-title {
  font-weight: 600;
}

.hover-sub {
  font-size: 10.5px;
  color: #CBD5E1;
}

.graph-footer {
  padding: 8px 14px;
  border-top: 1px solid var(--border-color);
  background: var(--bg-canvas);
  font-size: 11.5px;
  color: var(--text-muted);
}
</style>
