<template>
  <div class="app-shell">
    <TopBar
      :current-page="currentPage"
      :projects="projects"
      :roles="roles"
      :current-project="currentProject"
      :current-role="currentRole"
      :keyword="searchKeyword"
      :global-keyword="globalKeyword"
      :global-results="globalSearchResults"
      @go-home="goHome"
      @update:project="handleProjectChange"
      @update:role="handleRoleChange"
      @update:keyword="handleKeywordChange"
      @update:global-keyword="globalKeyword = $event"
      @select-global-doc="openGlobalDoc"
      @open-upload="showUploadModal = true"
    />

    <div v-if="toastMsg" class="toast-banner">
      {{ toastMsg }}
    </div>

    <HomeView
      v-if="currentPage === 'home'"
      :overview="overviewStats"
      :graph="roleGraphData"
      @enter-project="enterProject"
      @enter-public="enterPublicPool"
      @open-public-doc="openPublicDoc"
      @create-project="handleCreateProject"
      @update:graph-project="handleGraphProjectChange"
      @update:graph-domain="graphDomain = $event"
      @open-graph-node="openGraphNode"
    />

    <div v-else class="main-body">
      <ProjectTree
        :tree="projectTree"
        :tag-groups="tagGroups"
        :view-mode="viewMode"
        :selected-types="selectedTypes"
        :selected-domains="selectedDomains"
        :selected-statuses="selectedStatuses"
        :selected-doc-id="selectedDocId"
        :only-pending-review="onlyPendingReview"
        @select-doc="openDoc"
        @toggle-pending-review="togglePendingReview"
        @update:view-mode="handleViewModeChange"
        @toggle-tag="handleToggleTag"
        @clear-tags="handleClearTags"
      />

      <DocViewer
        :doc="selectedDoc"
        @select-doc="openDoc"
        @publish-new-version="handlePublishNewVersion"
        @approve-review="handleApproveReview"
        @update-meta="handleUpdateMeta"
        @jump-to-tag="handleJumpToTag"
      />
    </div>

    <UploadModal
      v-if="showUploadModal"
      :current-project="currentProject"
      @close="showUploadModal = false"
      @submit="handleUploadSubmit"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import TopBar from './components/TopBar.vue'
import HomeView from './components/HomeView.vue'
import ProjectTree from './components/ProjectTree.vue'
import DocViewer from './components/DocViewer.vue'
import UploadModal from './components/UploadModal.vue'
import {
  getMetaOptions,
  getOverviewStats,
  searchGlobalDocs,
  getRoleKnowledgeGraph,
  createProject,
  getProjectTree,
  getTagGroups,
  getDocDetail,
  publishNewVersion,
  approveReview,
  updateDocMeta,
  addDraftDoc
} from './api/kbApi.js'

const meta = getMetaOptions()
const roles = meta.roles

const currentPage = ref('home')
const currentProject = ref(meta.projects[0].id)
const graphProject = ref(meta.projects[0].id)
const graphDomain = ref('全部')
const currentRole = ref('qa')
const searchKeyword = ref('')
const globalKeyword = ref('')
const onlyPendingReview = ref(false)
const viewMode = ref('dir')
const selectedTypes = ref([])
const selectedDomains = ref([])
const selectedStatuses = ref([])
const selectedDocId = ref('RK3576M-SEC-REQ-001')
const showUploadModal = ref(false)
const treeVersion = ref(0)
const toastMsg = ref('')
let toastTimer = null

function showToast(msg) {
  toastMsg.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMsg.value = ''
  }, 3600)
}

const projects = computed(() => {
  void treeVersion.value
  return getMetaOptions().projects
})

const overviewStats = computed(() => {
  void treeVersion.value
  return getOverviewStats(currentRole.value)
})

const roleGraphData = computed(() => {
  void treeVersion.value
  return getRoleKnowledgeGraph(graphProject.value, currentRole.value, {
    domainFilter: graphDomain.value
  })
})

const globalSearchResults = computed(() => {
  void treeVersion.value
  return searchGlobalDocs(currentRole.value, globalKeyword.value)
})

const projectTree = computed(() => {
  void treeVersion.value
  return getProjectTree(currentProject.value, currentRole.value, {
    keyword: searchKeyword.value,
    onlyPendingReview: onlyPendingReview.value
  })
})

const tagGroups = computed(() => {
  void treeVersion.value
  return getTagGroups(currentProject.value, currentRole.value, {
    selectedTypes: selectedTypes.value,
    selectedDomains: selectedDomains.value,
    selectedStatuses: selectedStatuses.value,
    keyword: searchKeyword.value,
    onlyPendingReview: onlyPendingReview.value
  })
})

const selectedDoc = computed(() => {
  void treeVersion.value
  if (!selectedDocId.value) return null
  return getDocDetail(selectedDocId.value)
})

function ensureVisibleDocOrFallback() {
  let allVisible = []
  if (viewMode.value === 'dir') {
    allVisible = projectTree.value.groups.flatMap((g) => g.items)
  } else if (tagGroups.value.hasFilter) {
    allVisible = tagGroups.value.matchedItems
  } else {
    allVisible = tagGroups.value.groups.flatMap((g) => g.items)
  }

  const visibleIds = new Set(allVisible.map((item) => item.id))
  if (!selectedDocId.value || !visibleIds.has(selectedDocId.value)) {
    selectedDocId.value = allVisible.length > 0 ? allVisible[0].id : null
  }
}

function goHome() {
  currentPage.value = 'home'
  searchKeyword.value = ''
  onlyPendingReview.value = false
}

function enterProject(projId) {
  currentProject.value = projId
  currentPage.value = 'project'
  onlyPendingReview.value = false
  searchKeyword.value = ''
  selectedTypes.value = []
  selectedDomains.value = []
  selectedStatuses.value = []
  selectedDocId.value = null
  ensureVisibleDocOrFallback()
}

function enterPublicPool() {
  enterProject('_公共资料')
}

function openPublicDoc(docId) {
  currentProject.value = '_公共资料'
  currentPage.value = 'project'
  onlyPendingReview.value = false
  searchKeyword.value = ''
  selectedTypes.value = []
  selectedDomains.value = []
  selectedStatuses.value = []
  selectedDocId.value = docId
}

function openGraphNode({ projectId, docId }) {
  currentProject.value = projectId === '_公共资料' ? '_公共资料' : projectId
  currentPage.value = 'project'
  onlyPendingReview.value = false
  searchKeyword.value = ''
  globalKeyword.value = ''
  selectedTypes.value = []
  selectedDomains.value = []
  selectedStatuses.value = []
  selectedDocId.value = docId
}

function openGlobalDoc({ projectId, docId }) {
  openGraphNode({ projectId, docId })
}

function handleGraphProjectChange(projId) {
  graphProject.value = projId
  graphDomain.value = '全部'
}

function handleCreateProject({ name, desc }) {
  const created = createProject({ name, desc })
  treeVersion.value += 1
  if (created) {
    showToast(`已创建项目「${created.name}」（已初始化 00~05 同构目录）。`)
  }
}

function handleProjectChange(projId) {
  currentProject.value = projId
  onlyPendingReview.value = false
  handleClearTags()
}

function handleRoleChange(roleId) {
  currentRole.value = roleId
  onlyPendingReview.value = false
  handleClearTags()
}

function handleKeywordChange(kw) {
  searchKeyword.value = kw
  ensureVisibleDocOrFallback()
}

function togglePendingReview() {
  onlyPendingReview.value = !onlyPendingReview.value
  ensureVisibleDocOrFallback()
}

function handleViewModeChange(mode) {
  viewMode.value = mode
  ensureVisibleDocOrFallback()
}

function toggleInList(listRef, val) {
  const idx = listRef.value.indexOf(val)
  if (idx >= 0) {
    listRef.value.splice(idx, 1)
  } else {
    listRef.value.push(val)
  }
}

function handleToggleTag({ dim, tag }) {
  if (dim === 'domain') toggleInList(selectedDomains, tag)
  else if (dim === 'type') toggleInList(selectedTypes, tag)
  else if (dim === 'status') toggleInList(selectedStatuses, tag)
  ensureVisibleDocOrFallback()
}

function handleClearTags() {
  selectedTypes.value = []
  selectedDomains.value = []
  selectedStatuses.value = []
  ensureVisibleDocOrFallback()
}

function handleJumpToTag({ dim, tag }) {
  viewMode.value = 'tag'
  selectedTypes.value = dim === 'type' ? [tag] : []
  selectedDomains.value = dim === 'domain' ? [tag] : []
  selectedStatuses.value = dim === 'status' ? [tag] : []
  ensureVisibleDocOrFallback()
}

function openDoc(docId) {
  selectedDocId.value = docId
}

function handlePublishNewVersion(docId) {
  const res = publishNewVersion(docId)
  treeVersion.value += 1
  if (res.updated) {
    selectedDocId.value = res.updated.id
    showToast(`已发布 ${res.updated.version}（原版本已置为被取代），${res.affected.length} 份下游文档已置为待复核。`)
  }
}

function handleApproveReview(docId) {
  const res = approveReview(docId)
  treeVersion.value += 1
  if (onlyPendingReview.value && projectTree.value.pendingReviewCount === 0) {
    onlyPendingReview.value = false
  }
  if (res) {
    showToast(`已确认：《${res.title}》状态已更新为「现行」。`)
  }
}

function handleUpdateMeta(payload) {
  const updated = updateDocMeta(payload.docId, payload)
  treeVersion.value += 1
  if (updated) {
    showToast(`已更新《${updated.title}》的文档属性。`)
    ensureVisibleDocOrFallback()
  }
}

function handleUploadSubmit(payload) {
  const created = addDraftDoc(payload)
  showUploadModal.value = false
  onlyPendingReview.value = false
  searchKeyword.value = ''
  selectedTypes.value = []
  selectedDomains.value = []
  selectedStatuses.value = []
  treeVersion.value += 1

  const roleName = roles.find((r) => r.id === currentRole.value)?.name
  const canSee =
    currentRole.value === 'presales'
      ? created.t6 === '对外可承诺' && created.t5 === '现行' && created.t3.includes('售前')
      : created.t3.includes(roleName)

  if (canSee) {
    selectedDocId.value = created.id
    showToast(`已入库：《${created.title}》（${created.t5} / ${created.t6}）。`)
  } else {
    showToast(`已存入草稿库：《${created.title}》（${created.t5} / ${created.t6}），当前登录视角无权查看该内部文件。`)
  }
}
</script>

<style scoped>
.app-shell {
  height: 100vh;
  width: 100vw;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-canvas);
  position: relative;
}

.toast-banner {
  position: fixed;
  top: 60px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 60;
  background: #0F172A;
  color: #FFFFFF;
  padding: 7px 16px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.2);
}

.main-body {
  flex: 1;
  min-height: 0;
  display: flex;
}
</style>
