<template>
  <header class="topbar">
    <div class="topbar-left">
      <button type="button" class="brand-btn" title="返回项目总览首页" @click="$emit('go-home')">
        <svg class="brand-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6">
          <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
          <path d="M7.5 3.5v13M2.5 8.5h15" />
        </svg>
        <span class="brand-title">座舱知识库</span>
      </button>

      <template v-if="currentPage === 'project'">
        <button type="button" class="back-home-btn" @click="$emit('go-home')">
          <svg class="back-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M10 3.5L5.5 8 10 12.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>全部项目</span>
        </button>

        <select
          class="project-select"
          aria-label="切换项目或公共资料库"
          :value="currentProject"
          @change="$emit('update:project', $event.target.value)"
        >
          <option v-for="proj in projects" :key="proj.id" :value="proj.id">
            {{ proj.name }}
          </option>
          <option value="_公共资料">_公共资料（独立库）</option>
        </select>
      </template>
    </div>

    <div class="topbar-center">
      <div class="search-box">
        <svg class="search-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5L13.5 13.5" stroke-linecap="round" />
        </svg>
        <input
          type="text"
          class="search-input"
          :value="currentPage === 'home' ? globalKeyword : keyword"
          :placeholder="currentPage === 'home' ? '跨项目搜文档、标准号或 DBC 信号名' : '搜文件名、关键词、标准号或 DBC 信号名'"
          @input="onSearchInput($event.target.value)"
        />
        <button
          v-if="currentPage === 'home' ? globalKeyword : keyword"
          type="button"
          class="clear-btn"
          title="清空搜索"
          @click="onSearchInput('')"
        >
          清空
        </button>

        <!-- 首页跨项目搜索下拉 -->
        <div v-if="currentPage === 'home' && globalKeyword.trim()" class="global-dropdown">
          <div v-if="globalResults.length === 0" class="global-empty">
            当前角色权限下未命中相关跨项目文档
          </div>
          <button
            v-for="item in globalResults"
            :key="item.id"
            type="button"
            class="global-item"
            @click="$emit('select-global-doc', { projectId: item.project, docId: item.id })"
          >
            <div class="global-item-top">
              <span class="global-proj">{{ item.project }}</span>
              <span class="global-dir">{{ item.dir }}</span>
              <span v-if="item.t5 !== '现行'" class="global-status">{{ item.t5 }}</span>
            </div>
            <div class="global-title">{{ item.title }}</div>
          </button>
        </div>
      </div>
    </div>

    <div class="topbar-right">
      <div class="role-pills" role="group" aria-label="切换登录账号角色">
        <button
          v-for="role in roles"
          :key="role.id"
          type="button"
          class="role-pill"
          :class="{ active: currentRole === role.id }"
          @click="$emit('update:role', role.id)"
        >
          {{ role.name }}
        </button>
      </div>

      <button v-if="currentPage === 'project'" type="button" class="upload-btn" @click="$emit('open-upload')">
        <svg class="btn-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M8 10V3M5 5.5L8 2.5l3 3M3 11.5v1.5h10v-1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>上传文档</span>
      </button>
    </div>
  </header>
</template>

<script setup>
const props = defineProps({
  currentPage: { type: String, required: true },
  projects: { type: Array, required: true },
  roles: { type: Array, required: true },
  currentProject: { type: String, required: true },
  currentRole: { type: String, required: true },
  keyword: { type: String, default: '' },
  globalKeyword: { type: String, default: '' },
  globalResults: { type: Array, default: () => [] }
})

const emit = defineEmits([
  'go-home',
  'update:project',
  'update:role',
  'update:keyword',
  'update:globalKeyword',
  'select-global-doc',
  'open-upload'
])

function onSearchInput(val) {
  if (props.currentPage === 'home') {
    emit('update:globalKeyword', val)
  } else {
    emit('update:keyword', val)
  }
}
</script>

<style scoped>
.topbar {
  height: 52px;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-color);
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-shrink: 0;
}

.topbar-left,
.topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.brand-btn {
  display: flex;
  align-items: center;
  gap: 7px;
  border: none;
  background: transparent;
  padding: 4px 6px;
  border-radius: 4px;
}

.brand-btn:hover {
  background: var(--bg-hover);
}

.brand-icon {
  width: 18px;
  height: 18px;
  color: var(--accent);
}

.brand-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.back-home-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 28px;
  padding: 0 9px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background: var(--bg-canvas);
  color: var(--text-secondary);
  font-size: 12px;
}

.back-home-btn:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.back-icon {
  width: 13px;
  height: 13px;
}

.project-select {
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  background: var(--bg-panel);
  color: var(--text-primary);
  font-weight: 500;
  outline: none;
}

.project-select:focus {
  border-color: var(--accent);
}

.topbar-center {
  flex: 1;
  max-width: 420px;
  min-width: 180px;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 10px;
  width: 14px;
  height: 14px;
  color: var(--text-muted);
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 32px;
  padding: 0 46px 0 30px;
  border: 1px solid var(--border-color);
  border-radius: 5px;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-size: 12px;
  outline: none;
}

.search-input:focus {
  background: var(--bg-panel);
  border-color: var(--accent);
}

.clear-btn {
  position: absolute;
  right: 6px;
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: 11px;
  padding: 2px 5px;
}

.clear-btn:hover {
  color: var(--text-primary);
}

.global-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  background: var(--bg-panel);
  border: 1px solid var(--border-strong);
  border-radius: 6px;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
  max-height: 360px;
  overflow-y: auto;
  z-index: 45;
  padding: 6px;
}

.global-empty {
  padding: 16px 12px;
  text-align: center;
  font-size: 12px;
  color: var(--text-muted);
}

.global-item {
  width: 100%;
  text-align: left;
  border: none;
  background: transparent;
  padding: 7px 9px;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.global-item:hover {
  background: var(--accent-soft);
}

.global-item-top {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10.5px;
}

.global-proj {
  color: var(--accent);
  font-weight: 600;
}

.global-dir {
  color: var(--text-muted);
}

.global-status {
  color: var(--status-review-fg);
  background: var(--status-review-bg);
  padding: 0 4px;
  border-radius: 2px;
}

.global-title {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.role-pills {
  display: inline-flex;
  background: var(--bg-subtle);
  padding: 2px;
  border-radius: 4px;
  border: 1px solid var(--border-color);
}

.role-pill {
  border: none;
  background: transparent;
  color: var(--text-secondary);
  padding: 4px 11px;
  border-radius: 3px;
  font-size: 12px;
  font-weight: 500;
}

.role-pill:hover {
  color: var(--text-primary);
}

.role-pill.active {
  background: var(--bg-panel);
  color: var(--accent);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}

.upload-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 12px;
  border: none;
  border-radius: 4px;
  background: var(--accent);
  color: #FFFFFF;
  font-size: 12px;
  font-weight: 500;
}

.upload-btn:hover {
  background: var(--accent-hover);
}

.btn-icon {
  width: 14px;
  height: 14px;
}
</style>
