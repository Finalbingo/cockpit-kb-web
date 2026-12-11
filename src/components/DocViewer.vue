<template>
  <main class="doc-viewer">
    <div v-if="!doc" class="empty-doc">
      <p>请在左侧目录或 Tag 筛选结果中选择一份文档</p>
    </div>

    <template v-else>
      <div class="viewer-topbar">
        <div class="breadcrumb">
          <span class="crumb-path">{{ doc.project }}</span>
          <span class="crumb-sep">/</span>
          <span class="crumb-dir">{{ doc.dir }}</span>
        </div>

        <div class="viewer-actions">
          <button
            v-if="doc.t5 === '待复核'"
            type="button"
            class="btn-approve"
            @click="$emit('approve-review', doc.id)"
          >
            确认复核通过
          </button>
          <button
            v-if="doc.t5 === '草稿'"
            type="button"
            class="btn-approve"
            @click="$emit('approve-review', doc.id)"
          >
            确认发布为现行
          </button>
          <button
            type="button"
            class="info-toggle-btn"
            :class="{ active: showInfo }"
            @click="showInfo = !showInfo"
          >
            <svg class="btn-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="8" cy="8" r="6" />
              <path d="M8 7.5v3.5M8 5h.01" stroke-linecap="round" />
            </svg>
            <span>文档信息</span>
          </button>
        </div>
      </div>

      <div class="viewer-body">
        <article ref="articleRef" class="doc-content-scroll">
          <div class="doc-paper">
            <header class="doc-header-block">
              <h1 class="doc-main-title">{{ doc.title }}</h1>

              <div class="doc-byline">
                <select
                  v-if="doc.versionHistory && doc.versionHistory.length > 1"
                  class="ver-select mono"
                  aria-label="切换文档版本"
                  :value="doc.id"
                  @change="$emit('select-doc', $event.target.value)"
                >
                  <option v-for="vh in doc.versionHistory" :key="vh.id" :value="vh.id">
                    {{ vh.version }} ({{ vh.t5 }})
                  </option>
                </select>
                <span v-else class="ver-text mono">{{ doc.version }}</span>

                <span v-if="doc.owner">主笔：{{ doc.owner }}</span>
                <span v-if="doc.updatedAt">更新于 {{ doc.updatedAt }}</span>
                <span v-if="doc.t6 === '对外可承诺'" class="badge-public">对外可承诺</span>
                <span v-if="doc.t5 === '待复核'" class="badge-review">待复核</span>
                <span v-if="doc.t5 === '被取代'" class="badge-superseded">已取代</span>
                <span v-if="doc.t5 === '草稿'" class="badge-draft">草稿</span>
              </div>

              <div v-if="isStandardDoc" class="doc-std-alert">
                合规提示：引用标准原文不等于声称符合标准，对外合规结论须以测试报告或《对外合规与验证摘要》为依据。
              </div>

              <div v-if="doc.t5 === '待复核'" class="doc-review-alert">
                {{ doc.reviewReason || '上游依赖文档已发布新版本，请核对受影响条款后点击右上角「确认复核通过」。' }}
              </div>

              <div v-if="doc.t5 === '被取代'" class="doc-superseded-alert">
                当前为历史归档版本（已取代），默认工作台检索不会命中该文件，仅供溯源查阅。
              </div>

              <div v-if="doc.t5 === '草稿'" class="doc-draft-alert">
                当前为草稿状态，仅在知识库内可见，确认无误后点击右上角「确认发布为现行」才会进入各工作台检索池。
              </div>

              <p v-if="doc.summary" class="doc-summary">{{ doc.summary }}</p>
            </header>

            <div class="doc-sections">
              <section
                v-for="(sec, idx) in doc.sections"
                :key="sec.clause"
                :ref="(el) => setSectionRef(sec.clause, el)"
                class="doc-section-block"
              >
                <div class="sec-head">
                  <h2 class="sec-title">
                    <span class="sec-idx mono">{{ String(idx + 1).padStart(2, '0') }}</span>
                    <span>{{ sec.clause }}</span>
                  </h2>
                </div>

                <p class="sec-text">{{ sec.text }}</p>

                <div v-if="sec.table" class="sec-table-wrap">
                  <table class="sec-table">
                    <thead>
                      <tr>
                        <th v-for="h in sec.table.headers" :key="h">{{ h }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(row, rIdx) in sec.table.rows" :key="rIdx">
                        <td v-for="(cell, cIdx) in row" :key="cIdx" :class="{ mono: cIdx === 0 }">
                          {{ cell }}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <div v-if="doc.relatedSignals && doc.relatedSignals.length > 0" class="dbc-block">
              <h2 class="dbc-block-title">结构化 DBC / 信号矩阵原表</h2>
              <div class="sec-table-wrap">
                <table class="sec-table">
                  <thead>
                    <tr>
                      <th>信号名</th>
                      <th>报文 ID / 名称</th>
                      <th>起始字节 / 位</th>
                      <th>长度</th>
                      <th>精度 / 偏移</th>
                      <th>信号说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="sig in doc.relatedSignals" :key="sig.signalName">
                      <td class="mono sig-hl">{{ sig.signalName }}</td>
                      <td class="mono">{{ sig.msgId }} ({{ sig.msgName }})</td>
                      <td class="mono">Byte {{ sig.startByte }} / Bit {{ sig.startBit }}</td>
                      <td class="mono">{{ sig.bitLength }} bit</td>
                      <td class="mono">{{ sig.scaleOffset }}</td>
                      <td>{{ sig.description }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </article>

        <!-- 按需展开的文档信息轻抽屉 -->
        <aside v-if="showInfo" class="info-drawer">
          <div class="drawer-head">
            <span class="drawer-title">文档信息与溯源</span>
            <div class="drawer-head-actions">
              <button
                v-if="!editingMeta"
                type="button"
                class="edit-meta-btn"
                @click="startEditMeta"
              >
                编辑属性
              </button>
              <button type="button" class="close-drawer-btn" @click="showInfo = false">关闭</button>
            </div>
          </div>

          <div class="drawer-body">
            <!-- 属性编辑态 -->
            <div v-if="editingMeta" class="edit-meta-panel">
              <div class="edit-field">
                <label class="edit-label">文档类型 T2（标准字典）</label>
                <div class="edit-pills">
                  <button
                    v-for="t in editTypeOptions"
                    :key="t"
                    type="button"
                    class="edit-pill"
                    :class="{ selected: metaForm.t2.includes(t) }"
                    @click="toggleMetaItem(metaForm.t2, t)"
                  >
                    {{ t }}
                  </button>
                </div>
              </div>

              <div class="edit-field">
                <label class="edit-label">可见角色 T3</label>
                <div class="edit-pills">
                  <button
                    v-for="r in ['产品', '售前', '研发', '测试']"
                    :key="r"
                    type="button"
                    class="edit-pill"
                    :class="{ selected: metaForm.t3.includes(r) }"
                    @click="toggleMetaItem(metaForm.t3, r)"
                  >
                    {{ r }}
                  </button>
                </div>
              </div>

              <div class="edit-field">
                <label class="edit-label">功能域 T4</label>
                <div class="edit-pills">
                  <button
                    v-for="dom in editDomainOptions"
                    :key="dom"
                    type="button"
                    class="edit-pill"
                    :class="{ selected: metaForm.t4.includes(dom) }"
                    @click="toggleMetaItem(metaForm.t4, dom)"
                  >
                    {{ dom }}
                  </button>
                </div>
                <div class="custom-tag-row">
                  <input
                    v-model="customEditDomain"
                    type="text"
                    maxlength="20"
                    class="custom-tag-input"
                    placeholder="自定义功能域（支持防重联想）..."
                    @keydown.enter.prevent="addCustomEditDomain"
                  />
                  <button type="button" class="custom-tag-btn" :disabled="!customEditDomain.trim()" @click="addCustomEditDomain">
                    + 添加
                  </button>
                </div>
                <div v-if="editDomainSuggestions.length > 0" class="suggest-row">
                  <span class="suggest-label">已有：</span>
                  <button
                    v-for="sug in editDomainSuggestions"
                    :key="sug"
                    type="button"
                    class="suggest-chip"
                    @click="pickSuggestedEditDomain(sug)"
                  >
                    {{ sug }}
                  </button>
                </div>
              </div>

              <div class="edit-field-row">
                <div class="edit-field">
                  <label class="edit-label">状态 T5</label>
                  <select v-model="metaForm.t5" class="edit-select">
                    <option value="草稿">草稿</option>
                    <option value="现行">现行</option>
                    <option value="即将实施">即将实施</option>
                    <option value="待复核">待复核</option>
                    <option value="被取代">被取代</option>
                  </select>
                </div>
                <div class="edit-field">
                  <label class="edit-label">对外级别 T6</label>
                  <select v-model="metaForm.t6" class="edit-select">
                    <option value="内部">内部</option>
                    <option value="对外可承诺">对外可承诺</option>
                    <option value="受限">受限</option>
                  </select>
                </div>
              </div>

              <div v-if="metaRedlineWarning" class="edit-redline-warn">
                合规提醒：敏感内部文档不宜向售前开放或标记为「对外可承诺」。
              </div>

              <div class="edit-actions">
                <button type="button" class="btn-cancel-sm" @click="editingMeta = false">取消</button>
                <button type="button" class="btn-save-sm" @click="saveMeta">保存属性</button>
              </div>
            </div>

            <!-- 常规查看态 -->
            <template v-else>
              <div class="rail-section">
                <h3 class="rail-title">章节目录</h3>
                <ul class="toc-list">
                  <li v-for="sec in doc.sections" :key="sec.clause">
                    <button type="button" class="toc-btn" @click="scrollToClause(sec.clause)">
                      {{ sec.clause }}
                    </button>
                  </li>
                </ul>
              </div>

              <div class="rail-section">
                <h3 class="rail-title">文档属性（点击标签可筛选同类）</h3>
                <dl class="tag-dl">
                  <div class="tag-row">
                    <dt>文档编号</dt>
                    <dd class="mono">{{ doc.doc_id }}</dd>
                  </div>
                  <div class="tag-row">
                    <dt>适用项目</dt>
                    <dd>{{ doc.t1.join(', ') }}</dd>
                  </div>
                  <div class="tag-row">
                    <dt>文档类型</dt>
                    <dd class="link-pills">
                      <button
                        v-for="t2Item in doc.t2"
                        :key="t2Item"
                        type="button"
                        class="jump-tag-btn"
                        @click="$emit('jump-to-tag', { dim: 'type', tag: t2Item })"
                      >
                        {{ t2Item }}
                      </button>
                    </dd>
                  </div>
                  <div class="tag-row">
                    <dt>可见角色</dt>
                    <dd>{{ doc.t3.join(' / ') }}</dd>
                  </div>
                  <div class="tag-row">
                    <dt>功能域</dt>
                    <dd class="link-pills">
                      <button
                        v-for="dom in doc.t4"
                        :key="dom"
                        type="button"
                        class="jump-tag-btn"
                        @click="$emit('jump-to-tag', { dim: 'domain', tag: dom })"
                      >
                        {{ dom }}
                      </button>
                    </dd>
                  </div>
                  <div class="tag-row">
                    <dt>对外级别</dt>
                    <dd>{{ doc.t6 }}</dd>
                  </div>
                </dl>
              </div>

              <div v-if="doc.upstreamNodes.length > 0 || doc.downstreamNodes.length > 0" class="rail-section">
                <h3 class="rail-title">上下游派生关系</h3>

                <div v-if="doc.upstreamNodes.length > 0" class="rel-group">
                  <div class="rel-label">上游依据</div>
                  <button
                    v-for="node in doc.upstreamNodes"
                    :key="node.id"
                    type="button"
                    class="rel-card"
                    @click="$emit('select-doc', node.id)"
                  >
                    <span class="rel-name">{{ node.title }}</span>
                    <span class="rel-meta">{{ node.dir }} · {{ node.t5 }}</span>
                  </button>
                </div>

                <div v-if="doc.downstreamNodes.length > 0" class="rel-group">
                  <div class="rel-label">下游派生 / 验证</div>
                  <button
                    v-for="node in doc.downstreamNodes"
                    :key="node.id"
                    type="button"
                    class="rel-card"
                    @click="$emit('select-doc', node.id)"
                  >
                    <span class="rel-name">{{ node.title }}</span>
                    <span class="rel-meta">{{ node.dir }} · {{ node.t5 }}</span>
                  </button>
                </div>
              </div>

              <div v-if="doc.downstreamNodes.length > 0 && doc.t5 !== '被取代'" class="rail-section">
                <h3 class="rail-title">版本变更操作</h3>
                <template v-if="!confirmPublish">
                  <button
                    type="button"
                    class="btn-publish-full"
                    @click="confirmPublish = true"
                  >
                    发布新版本（触发下游待复核）
                  </button>
                  <p class="publish-hint">
                    将生成新版并把当前版本置为「被取代」，同时将下游依赖标为「待复核」。
                  </p>
                </template>
                <div v-else class="confirm-box">
                  <p class="confirm-text">
                    确认发布新版？受影响的 {{ doc.downstreamNodes.length }} 份直接下游及闭包文档将自动置为「待复核」：
                    {{ doc.downstreamNodes.map((n) => n.title).join('、') }}
                  </p>
                  <div class="confirm-actions">
                    <button type="button" class="btn-cancel-sm" @click="confirmPublish = false">取消</button>
                    <button type="button" class="btn-save-sm" @click="executePublish">确认发布</button>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </aside>
      </div>
    </template>
  </main>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { ALL_T2_TYPES, ALL_T4_DOMAINS, SYNONYM_GROUPS } from '../data/mockKb.js'

const props = defineProps({
  doc: { type: Object, default: null }
})

const emit = defineEmits([
  'select-doc',
  'publish-new-version',
  'approve-review',
  'update-meta',
  'jump-to-tag'
])

const showInfo = ref(false)
const editingMeta = ref(false)
const confirmPublish = ref(false)
const customEditDomain = ref('')
const articleRef = ref(null)
const sectionRefs = new Map()

const metaForm = reactive({
  t2: [],
  t3: [],
  t4: [],
  t5: '草稿',
  t6: '内部'
})

const isStandardDoc = computed(() => {
  if (!props.doc) return false
  return props.doc.t2.includes('国家标准') || props.doc.t2.includes('行业标准')
})

const editTypeOptions = computed(() => {
  const base = [
    '委外任务书 SOR',
    'PRD',
    '需求规格',
    '技术方案',
    '信息安全设计',
    '接口定义与信号矩阵',
    'Bug与解决方案',
    '测试用例',
    '测试报告',
    '对外口径 FAQ',
    '对外合规与验证摘要',
    '国家标准'
  ]
  return Array.from(new Set([...base, ...(props.doc?.t2 || []), ...metaForm.t2, ...ALL_T2_TYPES.slice(0, 14)]))
})

const editDomainOptions = computed(() => {
  const base = ['信息安全', 'OTA', '蓝牙电话', '语音', '启动关机', '导航', '仪表', '诊断DTC']
  return Array.from(new Set([...base, ...(props.doc?.t4 || []), ...metaForm.t4, ...ALL_T4_DOMAINS.slice(0, 12)]))
})

const metaRedlineWarning = computed(() => {
  const sensitive = ['PRD', '需求规格', '信息安全设计', '接口定义与信号矩阵', 'Bug与解决方案']
  return metaForm.t2.some((t) => sensitive.includes(t)) && (metaForm.t3.includes('售前') || metaForm.t6 === '对外可承诺')
})

const editDomainSuggestions = computed(() => {
  const q = customEditDomain.value.trim().toLowerCase()
  if (!q) return []
  const matched = new Set()
  for (const dom of ALL_T4_DOMAINS) {
    if (dom.toLowerCase().includes(q)) matched.add(dom)
  }
  for (const grp of SYNONYM_GROUPS) {
    if (grp.some((term) => term.includes(q) || q.includes(term))) {
      for (const dom of ALL_T4_DOMAINS) {
        if (grp.some((term) => dom.toLowerCase().includes(term))) matched.add(dom)
      }
    }
  }
  return Array.from(matched).slice(0, 4)
})

function setSectionRef(clause, el) {
  if (el) {
    sectionRefs.set(clause, el)
  } else {
    sectionRefs.delete(clause)
  }
}

function scrollToClause(clause) {
  const el = sectionRefs.get(clause)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function startEditMeta() {
  if (!props.doc) return
  metaForm.t2 = [...props.doc.t2]
  metaForm.t3 = [...props.doc.t3]
  metaForm.t4 = [...props.doc.t4]
  metaForm.t5 = props.doc.t5
  metaForm.t6 = props.doc.t6
  editingMeta.value = true
}

function toggleMetaItem(arr, val) {
  const idx = arr.indexOf(val)
  if (idx >= 0) {
    if (arr.length > 1) arr.splice(idx, 1)
  } else {
    arr.push(val)
  }
}

function addCustomEditDomain() {
  const val = customEditDomain.value.trim()
  if (!val) return
  if (!metaForm.t4.includes(val)) metaForm.t4.push(val)
  customEditDomain.value = ''
}

function pickSuggestedEditDomain(dom) {
  if (!metaForm.t4.includes(dom)) metaForm.t4.push(dom)
  customEditDomain.value = ''
}

function saveMeta() {
  if (!props.doc) return
  emit('update-meta', {
    docId: props.doc.id,
    t2: [...metaForm.t2],
    t3: [...metaForm.t3],
    t4: [...metaForm.t4],
    t5: metaForm.t5,
    t6: metaForm.t6
  })
  editingMeta.value = false
}

function executePublish() {
  if (!props.doc) return
  confirmPublish.value = false
  emit('publish-new-version', props.doc.id)
}

watch(
  () => props.doc?.id,
  async () => {
    editingMeta.value = false
    confirmPublish.value = false
    await nextTick()
    if (articleRef.value) {
      articleRef.value.scrollTop = 0
    }
  }
)
</script>

<style scoped>
.doc-viewer {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--bg-canvas);
}

.empty-doc {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  font-size: 13px;
}

.viewer-topbar {
  height: 44px;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-color);
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
}

.crumb-sep {
  color: var(--text-muted);
}

.crumb-dir {
  color: var(--text-primary);
  font-weight: 500;
}

.viewer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.info-toggle-btn,
.btn-approve {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 500;
  padding: 4px 11px;
  border-radius: 4px;
  border: 1px solid var(--border-color);
  background: var(--bg-panel);
  color: var(--text-primary);
}

.info-toggle-btn:hover {
  background: var(--bg-hover);
  border-color: var(--border-strong);
}

.info-toggle-btn.active {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent);
}

.btn-approve {
  color: var(--status-active-fg);
  background: var(--status-active-bg);
  border-color: #86EFAC;
}

.btn-approve:hover {
  background: #BBF7D0;
}

.btn-svg {
  width: 14px;
  height: 14px;
}

.viewer-body {
  flex: 1;
  min-height: 0;
  display: flex;
  position: relative;
}

.doc-content-scroll {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  padding: 24px 32px 48px;
}

.doc-paper {
  max-width: 840px;
  margin: 0 auto;
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 28px 34px;
}

.doc-header-block {
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 18px;
  margin-bottom: 22px;
}

.doc-main-title {
  margin: 0 0 10px;
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.35;
}

.doc-byline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 12px;
  color: var(--text-muted);
}

.ver-select {
  padding: 2px 6px;
  border: 1px solid var(--border-strong);
  border-radius: 3px;
  background: var(--bg-panel);
  color: var(--text-primary);
  font-size: 11.5px;
  outline: none;
}

.ver-text {
  color: var(--text-secondary);
  background: var(--bg-subtle);
  padding: 1px 6px;
  border-radius: 3px;
}

.badge-public,
.badge-review,
.badge-superseded,
.badge-draft {
  font-size: 11px;
  padding: 1px 7px;
  border-radius: 3px;
  font-weight: 500;
}

.badge-public {
  color: var(--status-public-fg);
  background: var(--status-public-bg);
}

.badge-review {
  color: var(--status-review-fg);
  background: var(--status-review-bg);
}

.badge-superseded {
  color: var(--status-superseded-fg);
  background: var(--status-superseded-bg);
}

.badge-draft {
  color: var(--text-secondary);
  background: var(--bg-subtle);
}

.doc-std-alert,
.doc-review-alert,
.doc-superseded-alert,
.doc-draft-alert {
  margin-top: 14px;
  padding: 9px 12px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.doc-std-alert {
  background: var(--status-public-bg);
  color: var(--status-public-fg);
  border: 1px solid #BAE6FD;
}

.doc-review-alert {
  background: var(--status-review-bg);
  color: var(--status-review-fg);
  border: 1px solid #FDE68A;
}

.doc-superseded-alert {
  background: var(--status-superseded-bg);
  color: var(--status-superseded-fg);
  border: 1px solid #FECACA;
}

.doc-draft-alert {
  background: var(--bg-subtle);
  color: var(--text-secondary);
  border: 1px solid var(--border-strong);
}

.doc-summary {
  margin: 14px 0 0;
  padding: 10px 14px;
  background: var(--bg-canvas);
  border-left: 3px solid var(--accent);
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.65;
}

.doc-sections {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.doc-section-block {
  padding-bottom: 18px;
  border-bottom: 1px solid var(--bg-subtle);
  scroll-margin-top: 16px;
}

.doc-section-block:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.sec-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 8px;
}

.sec-idx {
  font-size: 11px;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 1px 6px;
  border-radius: 3px;
}

.sec-text {
  margin: 0;
  font-size: 13.5px;
  color: var(--text-primary);
  line-height: 1.75;
  white-space: pre-line;
}

.sec-table-wrap {
  margin-top: 12px;
  overflow-x: auto;
  border: 1px solid var(--border-color);
  border-radius: 4px;
}

.sec-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  text-align: left;
}

.sec-table th {
  background: var(--bg-subtle);
  color: var(--text-secondary);
  font-weight: 600;
  padding: 8px 10px;
  border-bottom: 1px solid var(--border-color);
  white-space: nowrap;
}

.sec-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border-color);
  color: var(--text-primary);
  white-space: pre-line;
}

.sec-table tr:last-child td {
  border-bottom: none;
}

.dbc-block {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.dbc-block-title {
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.sig-hl {
  color: var(--accent);
  font-weight: 600;
}

.info-drawer {
  width: 316px;
  flex-shrink: 0;
  background: var(--bg-panel);
  border-left: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.drawer-head {
  padding: 12px 14px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.drawer-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.drawer-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.edit-meta-btn {
  border: 1px solid var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 3px;
  font-weight: 500;
}

.close-drawer-btn {
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: 12px;
}

.close-drawer-btn:hover {
  color: var(--text-primary);
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.edit-meta-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.edit-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.edit-field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.edit-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
}

.edit-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.edit-pill {
  border: 1px solid var(--border-color);
  background: var(--bg-canvas);
  color: var(--text-secondary);
  padding: 2px 7px;
  border-radius: 3px;
  font-size: 11px;
}

.edit-pill.selected {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 500;
}

.custom-tag-row {
  display: flex;
  gap: 5px;
  margin-top: 2px;
}

.custom-tag-input {
  flex: 1;
  min-width: 0;
  padding: 3px 7px;
  border: 1px solid var(--border-color);
  border-radius: 3px;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-size: 11px;
  outline: none;
}

.custom-tag-input:focus {
  background: var(--bg-panel);
  border-color: var(--accent);
}

.custom-tag-btn {
  padding: 3px 8px;
  border: 1px solid var(--border-color);
  border-radius: 3px;
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: 11px;
  flex-shrink: 0;
}

.custom-tag-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.suggest-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 2px;
}

.suggest-label {
  font-size: 10.5px;
  color: var(--status-review-fg);
}

.suggest-chip {
  border: 1px solid #FDE68A;
  background: #FFFBEB;
  color: var(--status-review-fg);
  padding: 1px 6px;
  border-radius: 3px;
  font-size: 10.5px;
}

.edit-select {
  padding: 5px 8px;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  background: var(--bg-panel);
  color: var(--text-primary);
  font-size: 12px;
}

.edit-redline-warn {
  padding: 7px 9px;
  border-radius: 4px;
  background: var(--status-review-bg);
  color: var(--status-review-fg);
  border: 1px solid #FDE68A;
  font-size: 11px;
}

.edit-actions,
.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}

.btn-cancel-sm,
.btn-save-sm {
  padding: 4px 10px;
  border-radius: 3px;
  font-size: 11.5px;
  font-weight: 500;
}

.btn-cancel-sm {
  border: 1px solid var(--border-color);
  background: var(--bg-panel);
  color: var(--text-secondary);
}

.btn-save-sm {
  border: none;
  background: var(--accent);
  color: #FFFFFF;
}

.rail-section {
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 14px;
}

.rail-section:last-child {
  border-bottom: none;
}

.rail-title {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
}

.toc-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.toc-btn {
  width: 100%;
  text-align: left;
  border: none;
  background: transparent;
  padding: 4px 6px;
  border-radius: 3px;
  font-size: 12px;
  color: var(--text-secondary);
}

.toc-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.tag-dl {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.tag-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 12px;
}

.tag-row dt {
  width: 60px;
  flex-shrink: 0;
  color: var(--text-muted);
}

.tag-row dd {
  margin: 0;
  color: var(--text-primary);
  word-break: break-word;
}

.link-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.jump-tag-btn {
  border: 1px solid var(--border-color);
  background: var(--bg-canvas);
  color: var(--accent);
  padding: 1px 6px;
  border-radius: 3px;
  font-size: 11px;
}

.jump-tag-btn:hover {
  background: var(--accent-soft);
  border-color: var(--accent-border);
}

.rel-group {
  margin-bottom: 10px;
}

.rel-group:last-child {
  margin-bottom: 0;
}

.rel-label {
  font-size: 11px;
  color: var(--text-muted);
  margin-bottom: 4px;
}

.rel-card {
  width: 100%;
  text-align: left;
  border: 1px solid var(--border-color);
  background: var(--bg-canvas);
  border-radius: 4px;
  padding: 6px 8px;
  margin-bottom: 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.rel-card:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.rel-name {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
  word-break: break-word;
}

.rel-meta {
  font-size: 11px;
  color: var(--text-secondary);
}

.btn-publish-full {
  width: 100%;
  padding: 6px 10px;
  border-radius: 4px;
  border: 1px solid var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 12px;
  font-weight: 500;
}

.btn-publish-full:hover {
  background: #DBEAFE;
}

.publish-hint {
  margin: 6px 0 0;
  font-size: 11px;
  color: var(--text-muted);
  line-height: 1.5;
}

.confirm-box {
  padding: 10px;
  border-radius: 4px;
  background: var(--status-review-bg);
  border: 1px solid #FDE68A;
}

.confirm-text {
  margin: 0 0 8px;
  font-size: 11.5px;
  color: var(--status-review-fg);
  line-height: 1.5;
}
</style>
