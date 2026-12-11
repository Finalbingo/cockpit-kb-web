<template>
  <main class="home-scroll">
    <div class="home-container">
      <div class="home-hero">
        <div class="hero-text">
          <h1 class="hero-title">座舱全流程知识库</h1>
          <p class="hero-sub">
            按车型项目物理存储、按登录角色与 Tag 逻辑复用。当前视角：<strong>{{ overview.role.name }}</strong>
            <span v-if="overview.role.id === 'presales'" class="presales-note">（仅展示对外可承诺的现行文档）</span>
          </p>
        </div>
      </div>

      <!-- 按需出现的待办提示条（仅当存在待复核或草稿时显示） -->
      <div v-if="totalTodos > 0" class="todo-banner">
        <div class="todo-main">
          <div class="todo-left">
            <span class="dot-review"></span>
            <span class="todo-text">
              当前视角有
              <strong v-if="overview.todoSummary.pendingReviewDocs.length > 0">
                {{ overview.todoSummary.pendingReviewDocs.length }} 份待复核
              </strong>
              <template v-if="overview.todoSummary.pendingReviewDocs.length > 0 && overview.todoSummary.draftDocs.length > 0">、</template>
              <strong v-if="overview.todoSummary.draftDocs.length > 0">
                {{ overview.todoSummary.draftDocs.length }} 份草稿待发布
              </strong>
              文档需要确认
            </span>
          </div>
          <button type="button" class="todo-toggle-btn" @click="showTodoList = !showTodoList">
            {{ showTodoList ? '收起列表' : '查看并处理' }}
          </button>
        </div>

        <div v-if="showTodoList" class="todo-list">
          <button
            v-for="item in overview.todoSummary.pendingReviewDocs"
            :key="`rev-${item.id}`"
            type="button"
            class="todo-item"
            @click="$emit('open-graph-node', { projectId: item.project, docId: item.id })"
          >
            <span class="todo-badge review">待复核</span>
            <span class="todo-proj">{{ item.project }} / {{ item.dir }}</span>
            <span class="todo-title">{{ item.title }}</span>
          </button>
          <button
            v-for="item in overview.todoSummary.draftDocs"
            :key="`drf-${item.id}`"
            type="button"
            class="todo-item"
            @click="$emit('open-graph-node', { projectId: item.project, docId: item.id })"
          >
            <span class="todo-badge draft">草稿</span>
            <span class="todo-proj">{{ item.project }} / {{ item.dir }}</span>
            <span class="todo-title">{{ item.title }}</span>
          </button>
        </div>
      </div>

      <!-- 区块一：车型项目库 -->
      <section class="home-section">
        <div class="section-head">
          <div class="section-title-group">
            <h2 class="section-title">车型项目库</h2>
            <span class="section-count">{{ overview.projects.length }} 个项目</span>
          </div>
          <button type="button" class="new-proj-btn" @click="showCreate = !showCreate">
            {{ showCreate ? '取消新建' : '+ 新建项目' }}
          </button>
        </div>

        <form v-if="showCreate" class="create-proj-bar" @submit.prevent="submitCreateProject">
          <input
            v-model="newProjName"
            type="text"
            class="create-input"
            placeholder="输入项目名称（例如：项目C_高通8295座舱）"
            required
          />
          <input
            v-model="newProjDesc"
            type="text"
            class="create-input desc"
            placeholder="项目简介（可选）"
          />
          <button type="submit" class="create-submit-btn" :disabled="!newProjName.trim()">
            创建并初始化目录
          </button>
        </form>

        <div class="project-grid">
          <button
            v-for="proj in overview.projects"
            :key="proj.id"
            type="button"
            class="project-card"
            @click="$emit('enter-project', proj.id)"
          >
            <div class="card-top">
              <div class="card-title-row">
                <svg class="proj-icon" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="2" y="3" width="14" height="12" rx="2" />
                  <path d="M6.5 3v12M2 7.5h14" />
                </svg>
                <span class="card-name">{{ proj.name }}</span>
              </div>
              <span v-if="proj.pendingCount > 0" class="pending-badge">
                <span class="dot-review"></span>
                待复核 {{ proj.pendingCount }}
              </span>
            </div>

            <p class="card-desc">{{ proj.desc }}</p>

            <div class="card-domains">
              <span v-for="dom in proj.domains" :key="dom" class="dom-tag">{{ dom }}</span>
              <span v-if="proj.domains.length === 0" class="dom-empty">暂无可见文档</span>
            </div>

            <div class="card-footer">
              <span class="stat-text">可见文档 <strong>{{ proj.docCount }}</strong> 份</span>
              <span class="stat-text">最近更新 {{ proj.latestUpdate }}</span>
            </div>
          </button>
        </div>
      </section>

      <!-- 区块二：角色视角知识图谱 -->
      <KnowledgeGraph
        :graph="graph"
        :projects="overview.projects"
        @update:graph-project="$emit('update:graphProject', $event)"
        @update:graph-domain="$emit('update:graphDomain', $event)"
        @open-node="$emit('open-graph-node', $event)"
      />

      <!-- 区块三：独立公共资料库 -->
      <section class="home-section">
        <div class="section-head">
          <div class="section-title-group">
            <h2 class="section-title">独立公共资料库（全项目通用）</h2>
            <span class="section-count">{{ overview.publicPool.totalCount }} 份</span>
          </div>
          <button type="button" class="enter-public-btn" @click="$emit('enter-public')">
            进入公共资料库
          </button>
        </div>

        <div class="public-box">
          <p class="public-desc">
            包含国家标准、行业标准、通用测试方法与公开资料。物理上仅在此处存一份，通过通用标签自动挂载到各车型项目，避免多份复制漂移。
          </p>

          <div v-if="overview.publicPool.docs.length === 0" class="public-empty">
            当前角色视角下暂无可见公共资料
          </div>

          <div v-else class="public-list">
            <button
              v-for="doc in overview.publicPool.docs"
              :key="doc.id"
              type="button"
              class="public-doc-item"
              @click="$emit('open-public-doc', doc.id)"
            >
              <span class="pub-type">{{ doc.t2[0] }}</span>
              <span class="pub-title">{{ doc.title }}</span>
              <span class="pub-ver mono">{{ doc.version }}</span>
              <span v-if="doc.t6 === '对外可承诺'" class="pub-ext">对外可承诺</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  </main>
</template>

<script setup>
import { ref, computed } from 'vue'
import KnowledgeGraph from './KnowledgeGraph.vue'

const props = defineProps({
  overview: { type: Object, required: true },
  graph: { type: Object, required: true }
})

const emit = defineEmits([
  'enter-project',
  'enter-public',
  'open-public-doc',
  'create-project',
  'update:graphProject',
  'update:graphDomain',
  'open-graph-node'
])

const showTodoList = ref(false)
const showCreate = ref(false)
const newProjName = ref('')
const newProjDesc = ref('')

const totalTodos = computed(() => {
  return (
    props.overview.todoSummary.pendingReviewDocs.length +
    props.overview.todoSummary.draftDocs.length
  )
})

function submitCreateProject() {
  if (!newProjName.value.trim()) return
  emit('create-project', {
    name: newProjName.value.trim(),
    desc: newProjDesc.value.trim()
  })
  newProjName.value = ''
  newProjDesc.value = ''
  showCreate.value = false
}
</script>

<style scoped>
.home-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  background: var(--bg-canvas);
  padding: 28px 32px 56px;
}

.home-container {
  max-width: 1100px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.home-hero {
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 16px;
}

.hero-title {
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: -0.01em;
}

.hero-sub {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.presales-note {
  color: var(--status-public-fg);
}

.todo-banner {
  background: #FFFBEB;
  border: 1px solid #FDE68A;
  border-radius: 6px;
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.todo-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.todo-left {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--status-review-fg);
}

.todo-toggle-btn {
  border: 1px solid #F59E0B;
  background: #FFFFFF;
  color: var(--status-review-fg);
  font-size: 11.5px;
  font-weight: 500;
  padding: 3px 10px;
  border-radius: 4px;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-top: 6px;
  border-top: 1px solid #FDE68A;
}

.todo-item {
  width: 100%;
  text-align: left;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.75);
  border-radius: 4px;
  padding: 5px 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.todo-item:hover {
  background: #FFFFFF;
  border-color: #F59E0B;
}

.todo-badge {
  font-size: 10.5px;
  padding: 0 5px;
  border-radius: 2px;
  font-weight: 600;
  flex-shrink: 0;
}

.todo-badge.review {
  color: var(--status-review-fg);
  background: var(--status-review-bg);
}

.todo-badge.draft {
  color: var(--text-secondary);
  background: var(--bg-subtle);
}

.todo-proj {
  color: var(--text-muted);
  font-size: 11px;
  flex-shrink: 0;
}

.todo-title {
  color: var(--text-primary);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.home-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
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

.new-proj-btn,
.enter-public-btn {
  padding: 5px 12px;
  border-radius: 4px;
  border: 1px solid var(--border-strong);
  background: var(--bg-panel);
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 500;
}

.new-proj-btn:hover,
.enter-public-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
}

.create-proj-bar {
  display: flex;
  gap: 8px;
  padding: 12px;
  background: var(--bg-panel);
  border: 1px solid var(--accent-border);
  border-radius: 6px;
}

.create-input {
  width: 240px;
  padding: 6px 10px;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  font-size: 12.5px;
  outline: none;
}

.create-input.desc {
  flex: 1;
}

.create-input:focus {
  border-color: var(--accent);
}

.create-submit-btn {
  padding: 6px 14px;
  border: none;
  border-radius: 4px;
  background: var(--accent);
  color: #FFFFFF;
  font-size: 12.5px;
  font-weight: 500;
}

.create-submit-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 14px;
}

.project-card {
  text-align: left;
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
}

.project-card:hover {
  border-color: var(--accent);
  box-shadow: 0 4px 14px rgba(29, 78, 216, 0.08);
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.card-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.proj-icon {
  width: 17px;
  height: 17px;
  color: var(--accent);
  flex-shrink: 0;
}

.card-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pending-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 7px;
  border-radius: 3px;
  background: var(--status-review-bg);
  color: var(--status-review-fg);
  font-size: 11px;
  font-weight: 500;
  flex-shrink: 0;
}

.dot-review {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #D97706;
}

.card-desc {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-secondary);
  line-height: 1.5;
  min-height: 36px;
}

.card-domains {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.dom-tag {
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--bg-subtle);
  padding: 1px 7px;
  border-radius: 3px;
}

.dom-empty {
  font-size: 11px;
  color: var(--text-muted);
}

.card-footer {
  padding-top: 10px;
  border-top: 1px solid var(--bg-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--text-muted);
}

.stat-text strong {
  color: var(--text-primary);
  font-weight: 600;
}

.public-box {
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.public-desc {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-secondary);
}

.public-empty {
  font-size: 12px;
  color: var(--text-muted);
  padding: 8px 0;
}

.public-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.public-doc-item {
  width: 100%;
  text-align: left;
  border: 1px solid var(--border-color);
  background: var(--bg-canvas);
  border-radius: 4px;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.public-doc-item:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.pub-type {
  font-size: 11px;
  font-weight: 500;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 1px 7px;
  border-radius: 3px;
  flex-shrink: 0;
}

.pub-title {
  flex: 1;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pub-ver {
  font-size: 11px;
  color: var(--text-muted);
}

.pub-ext {
  font-size: 10.5px;
  color: var(--status-public-fg);
  background: var(--status-public-bg);
  padding: 1px 6px;
  border-radius: 3px;
}
</style>
