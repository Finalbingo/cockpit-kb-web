<template>
  <aside class="tree-pane">
    <div class="view-mode-bar">
      <div class="mode-tabs" role="tablist">
        <button
          type="button"
          class="mode-tab"
          :class="{ active: viewMode === 'dir' }"
          @click="$emit('update:viewMode', 'dir')"
        >
          按目录
        </button>
        <button
          type="button"
          class="mode-tab"
          :class="{ active: viewMode === 'tag' }"
          @click="$emit('update:viewMode', 'tag')"
        >
          按 Tag 知识库
        </button>
      </div>
    </div>

    <div class="tree-summary-bar">
      <span class="summary-count">
        <template v-if="viewMode === 'tag' && tagGroups.hasFilter">
          交集命中 {{ tagGroups.matchedItems.length }} 份
        </template>
        <template v-else>
          {{ tree.totalVisible }} 份文档
        </template>
      </span>
      <div class="summary-actions">
        <button
          v-if="viewMode === 'tag' && tagGroups.hasFilter"
          type="button"
          class="clear-tags-btn"
          @click="$emit('clear-tags')"
        >
          清空筛选
        </button>
        <button
          v-if="tree.pendingReviewCount > 0"
          type="button"
          class="review-filter-btn"
          :class="{ active: onlyPendingReview }"
          @click="$emit('toggle-pending-review')"
        >
          <span class="dot-review"></span>
          <span>待复核 ({{ tree.pendingReviewCount }})</span>
        </button>
      </div>
    </div>

    <!-- 按 Tag 知识库：多维度可叠加交叉筛选 -->
    <div v-if="viewMode === 'tag'" class="tag-controls">
      <div class="facet-group">
        <div class="facet-label">功能域</div>
        <div class="tag-pills">
          <button
            v-for="item in tagGroups.facets.domains"
            :key="`dom-${item.tag}`"
            type="button"
            class="tag-chip"
            :class="{ active: selectedDomains.includes(item.tag) }"
            @click="$emit('toggle-tag', { dim: 'domain', tag: item.tag })"
          >
            <span>{{ item.tag }}</span>
            <span class="chip-cnt">{{ item.count }}</span>
          </button>
        </div>
      </div>

      <div class="facet-group">
        <div class="facet-label">文档类型</div>
        <div class="tag-pills">
          <button
            v-for="item in tagGroups.facets.types"
            :key="`type-${item.tag}`"
            type="button"
            class="tag-chip"
            :class="{ active: selectedTypes.includes(item.tag) }"
            @click="$emit('toggle-tag', { dim: 'type', tag: item.tag })"
          >
            <span>{{ item.tag }}</span>
            <span class="chip-cnt">{{ item.count }}</span>
          </button>
        </div>
      </div>

      <div v-if="tagGroups.facets.statuses.length > 0" class="facet-group">
        <div class="facet-label">状态与对外</div>
        <div class="tag-pills">
          <button
            v-for="item in tagGroups.facets.statuses"
            :key="`st-${item.tag}`"
            type="button"
            class="tag-chip"
            :class="{ active: selectedStatuses.includes(item.tag) }"
            @click="$emit('toggle-tag', { dim: 'status', tag: item.tag })"
          >
            <span>{{ item.tag }}</span>
            <span class="chip-cnt">{{ item.count }}</span>
          </button>
        </div>
      </div>
    </div>

    <div class="tree-scroll">
      <!-- 视图 A：按物理目录 -->
      <template v-if="viewMode === 'dir'">
        <div v-if="tree.groups.length === 0" class="empty-tree">
          当前条件下无可见文档
        </div>

        <div v-for="group in tree.groups" :key="group.dir" class="dir-group" :class="{ public: group.dir === '_公共资料' }">
          <button type="button" class="dir-header" @click="toggleDir(group.dir)">
            <svg
              class="chevron"
              :class="{ collapsed: collapsedDirs[group.dir] }"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
            >
              <path d="M4.5 6l3.5 3.5L11.5 6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <svg class="folder-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
              <path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.8l1.2 1.5h5A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5v-7z" />
            </svg>
            <span class="dir-name">{{ group.dir }}</span>
            <span class="dir-count">{{ group.count }}</span>
          </button>

          <ul v-show="!collapsedDirs[group.dir]" class="doc-list">
            <li v-for="doc in group.items" :key="doc.id">
              <button
                type="button"
                class="doc-item"
                :class="{
                  selected: selectedDocId === doc.id,
                  superseded: doc.t5 === '被取代',
                  draft: doc.t5 === '草稿'
                }"
                :title="`${doc.title} (${doc.version})`"
                @click="$emit('select-doc', doc.id)"
              >
                <span class="ext-badge mono" :class="extInfo(doc.title).cls">
                  {{ extInfo(doc.title).label }}
                </span>
                <span v-if="doc.t5 === '待复核'" class="dot-review" title="上游已变更，待复核"></span>
                <span class="doc-title">{{ stripExt(doc.title) }}</span>
                <span v-if="doc.t5 === '草稿'" class="draft-flag">草稿</span>
                <span v-else class="ver-flag mono">{{ doc.version }}</span>
              </button>
            </li>
          </ul>
        </div>
      </template>

      <!-- 视图 B：按 Tag 逻辑知识库 -->
      <template v-else>
        <!-- 已选 Tag 时展示精确交集结果 -->
        <template v-if="tagGroups.hasFilter">
          <div v-if="tagGroups.matchedItems.length === 0" class="empty-tree">
            当前 Tag 组合交集为空
          </div>
          <ul v-else class="doc-list flat-list">
            <li v-for="doc in tagGroups.matchedItems" :key="`match-${doc.id}`">
              <button
                type="button"
                class="doc-item"
                :class="{
                  selected: selectedDocId === doc.id,
                  superseded: doc.t5 === '被取代',
                  draft: doc.t5 === '草稿'
                }"
                :title="`${doc.title} (${doc.dir} · ${doc.version})`"
                @click="$emit('select-doc', doc.id)"
              >
                <span class="ext-badge mono" :class="extInfo(doc.title).cls">
                  {{ extInfo(doc.title).label }}
                </span>
                <span v-if="doc.t5 === '待复核'" class="dot-review" title="上游已变更，待复核"></span>
                <span class="doc-title">{{ stripExt(doc.title) }}</span>
                <span v-if="doc.t5 === '草稿'" class="draft-flag">草稿</span>
                <span v-else class="dir-pill mono">{{ shortDir(doc.dir) }}</span>
              </button>
            </li>
          </ul>
        </template>

        <!-- 未选筛选时按功能域分组浏览 -->
        <template v-else>
          <div v-if="tagGroups.groups.length === 0" class="empty-tree">
            当前条件下无可见文档
          </div>
          <div v-for="group in tagGroups.groups" :key="group.tag" class="dir-group">
            <div class="tag-group-header">
              <span class="tag-group-dot"></span>
              <span class="dir-name">{{ group.tag }}</span>
              <span class="dir-count">{{ group.count }}</span>
            </div>

            <ul class="doc-list">
              <li v-for="doc in group.items" :key="`${group.tag}-${doc.id}`">
                <button
                  type="button"
                  class="doc-item"
                  :class="{
                    selected: selectedDocId === doc.id,
                    superseded: doc.t5 === '被取代',
                    draft: doc.t5 === '草稿'
                  }"
                  :title="`${doc.title} (${doc.dir} · ${doc.version})`"
                  @click="$emit('select-doc', doc.id)"
                >
                  <span class="ext-badge mono" :class="extInfo(doc.title).cls">
                    {{ extInfo(doc.title).label }}
                  </span>
                  <span v-if="doc.t5 === '待复核'" class="dot-review" title="上游已变更，待复核"></span>
                  <span class="doc-title">{{ stripExt(doc.title) }}</span>
                  <span v-if="doc.t5 === '草稿'" class="draft-flag">草稿</span>
                  <span v-else class="dir-pill mono">{{ shortDir(doc.dir) }}</span>
                </button>
              </li>
            </ul>
          </div>
        </template>
      </template>
    </div>
  </aside>
</template>

<script setup>
import { reactive } from 'vue'

defineProps({
  tree: { type: Object, required: true },
  tagGroups: { type: Object, required: true },
  viewMode: { type: String, required: true },
  selectedTypes: { type: Array, required: true },
  selectedDomains: { type: Array, required: true },
  selectedStatuses: { type: Array, required: true },
  selectedDocId: { type: String, default: null },
  onlyPendingReview: { type: Boolean, default: false }
})

defineEmits([
  'select-doc',
  'toggle-pending-review',
  'update:viewMode',
  'toggle-tag',
  'clear-tags'
])

const collapsedDirs = reactive({})

function toggleDir(dir) {
  collapsedDirs[dir] = !collapsedDirs[dir]
}

function extInfo(title) {
  const lower = (title || '').toLowerCase()
  if (lower.endsWith('.docx') || lower.endsWith('.doc')) return { label: 'DOC', cls: 'ext-doc' }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) return { label: 'XLS', cls: 'ext-xls' }
  if (lower.endsWith('.pdf')) return { label: 'PDF', cls: 'ext-pdf' }
  if (lower.endsWith('.dbc')) return { label: 'DBC', cls: 'ext-dbc' }
  if (lower.endsWith('.md') || lower.endsWith('.txt')) return { label: 'MD', cls: 'ext-md' }
  return { label: 'FILE', cls: 'ext-md' }
}

function stripExt(title) {
  return (title || '').replace(/\.(docx?|xlsx?|csv|pdf|dbc|md|txt)$/i, '')
}

function shortDir(dir) {
  if (dir === '_公共资料') return '公共'
  const m = dir.match(/^(\d{2})_/)
  return m ? m[1] : dir
}
</script>

<style scoped>
.tree-pane {
  width: 316px;
  flex-shrink: 0;
  background: var(--bg-panel);
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.view-mode-bar {
  padding: 10px 10px 8px;
  border-bottom: 1px solid var(--border-color);
}

.mode-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: var(--bg-subtle);
  padding: 2px;
  border-radius: 5px;
  border: 1px solid var(--border-color);
}

.mode-tab {
  border: none;
  background: transparent;
  color: var(--text-secondary);
  padding: 5px 8px;
  border-radius: 3px;
  font-size: 12px;
  font-weight: 500;
}

.mode-tab:hover {
  color: var(--text-primary);
}

.mode-tab.active {
  background: var(--bg-panel);
  color: var(--accent);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}

.tree-summary-bar {
  padding: 8px 14px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.summary-count {
  font-size: 12px;
  color: var(--text-secondary);
  font-weight: 500;
}

.summary-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.clear-tags-btn {
  border: 1px solid var(--border-color);
  background: var(--bg-panel);
  color: var(--text-secondary);
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 3px;
}

.clear-tags-btn:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.review-filter-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border: 1px solid #FDE68A;
  border-radius: 3px;
  background: #FFFBEB;
  color: var(--status-review-fg);
  font-size: 11px;
  font-weight: 500;
}

.review-filter-btn.active {
  background: var(--status-review-bg);
  border-color: #F59E0B;
}

.dot-review {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #D97706;
  flex-shrink: 0;
}

.tag-controls {
  padding: 8px 12px 10px;
  border-bottom: 1px solid var(--border-color);
  background: var(--bg-canvas);
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 220px;
  overflow-y: auto;
}

.facet-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.facet-label {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--text-muted);
}

.tag-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--border-color);
  background: var(--bg-panel);
  color: var(--text-secondary);
  padding: 2px 7px;
  border-radius: 3px;
  font-size: 11px;
}

.tag-chip:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.tag-chip.active {
  border-color: var(--accent);
  background: var(--accent);
  color: #FFFFFF;
}

.chip-cnt {
  font-size: 10px;
  opacity: 0.78;
}

.tree-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 8px 8px 20px;
}

.empty-tree {
  padding: 32px 12px;
  text-align: center;
  color: var(--text-muted);
  font-size: 12px;
}

.dir-group {
  margin-bottom: 6px;
}

.dir-group.public {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--border-strong);
}

.dir-header,
.tag-group-header {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 6px;
  border: none;
  background: transparent;
  border-radius: 4px;
  color: var(--text-primary);
  font-weight: 600;
  font-size: 12.5px;
  text-align: left;
}

.dir-header:hover {
  background: var(--bg-hover);
}

.tag-group-dot {
  width: 6px;
  height: 6px;
  border-radius: 2px;
  background: var(--accent);
  flex-shrink: 0;
}

.chevron {
  width: 13px;
  height: 13px;
  color: var(--text-muted);
  transition: transform 0.12s ease;
  flex-shrink: 0;
}

.chevron.collapsed {
  transform: rotate(-90deg);
}

.folder-icon {
  width: 14px;
  height: 14px;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.dir-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dir-count {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-muted);
}

.doc-list {
  list-style: none;
  margin: 2px 0 4px 11px;
  padding: 0 0 0 10px;
  border-left: 1px solid var(--border-color);
}

.doc-list.flat-list {
  margin: 0;
  padding: 0;
  border-left: none;
}

.doc-item {
  width: 100%;
  text-align: left;
  border: none;
  background: transparent;
  border-radius: 4px;
  padding: 5px 7px;
  margin-bottom: 1px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.doc-item:hover {
  background: var(--bg-hover);
}

.doc-item.selected {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 500;
}

.ext-badge {
  width: 30px;
  text-align: center;
  font-size: 9.5px;
  font-weight: 600;
  line-height: 16px;
  border-radius: 2px;
  flex-shrink: 0;
  letter-spacing: 0.02em;
}

.ext-doc {
  color: #1D4ED8;
  background: #EFF6FF;
}

.ext-xls {
  color: #15803D;
  background: #F0FDF4;
}

.ext-pdf {
  color: #B91C1C;
  background: #FEF2F2;
}

.ext-dbc {
  color: #7E22CE;
  background: #FAF5FF;
}

.ext-md {
  color: #475569;
  background: #F1F5F9;
}

.doc-title {
  flex: 1;
  font-size: 12px;
  color: inherit;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.doc-item.superseded .doc-title {
  color: var(--text-muted);
  text-decoration: line-through;
}

.doc-item.draft .doc-title {
  color: var(--text-secondary);
}

.ver-flag,
.dir-pill {
  font-size: 10px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.draft-flag {
  font-size: 10px;
  color: var(--text-muted);
  background: var(--bg-subtle);
  padding: 0 4px;
  border-radius: 2px;
  flex-shrink: 0;
}
</style>
