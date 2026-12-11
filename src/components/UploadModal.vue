<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-card">
      <div class="modal-head">
        <div class="head-left">
          <h2 class="modal-title">上传文档</h2>
          <span class="step-indicator">{{ step === 1 ? '步骤 1/2：选择文档并预读' : '步骤 2/2：核对 AI 建议的 Tag' }}</span>
        </div>
        <button type="button" class="close-btn" @click="$emit('close')">关闭</button>
      </div>

      <!-- 步骤 1：选择文件 / 示例并触发大模型预读 -->
      <div v-if="step === 1" class="modal-body">
        <div
          class="drop-zone"
          :class="{ active: isDragging }"
          @dragover.prevent="isDragging = true"
          @dragleave.prevent="isDragging = false"
          @drop.prevent="handleDrop"
          @click="triggerFilePicker"
        >
          <input
            ref="fileInputRef"
            type="file"
            class="hidden-file"
            accept=".md,.txt,.docx,.pdf,.xlsx,.dbc,.csv"
            @change="handleFileSelect"
          />
          <svg class="upload-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <p class="drop-title">
            {{ rawFileName ? `已选择：${rawFileName}` : '点击选择或拖拽文档到此处' }}
          </p>
          <p class="drop-sub">支持 .md / .txt / .docx / .pdf / .xlsx / .dbc（纯文本格式将自动读取正文供大模型分析）</p>
        </div>

        <div class="sample-bar">
          <span class="sample-label">或使用示例文档快速体验：</span>
          <div class="sample-btns">
            <button
              v-for="sample in SAMPLE_FILES"
              :key="sample.fileName"
              type="button"
              class="sample-btn"
              @click="fillSample(sample)"
            >
              {{ sample.label }}
            </button>
          </div>
        </div>

        <div class="field">
          <label class="field-label">文档名称</label>
          <input
            v-model="rawFileName"
            type="text"
            class="field-input"
            placeholder="例如：RK3576M_OTA安全升级设计方案_v1.0.docx"
          />
        </div>

        <div class="field">
          <label class="field-label">补充正文片段（可选，帮助大模型更准确判断功能域与类型）</label>
          <textarea
            v-model="rawContent"
            rows="4"
            class="field-textarea"
            placeholder="粘贴文档摘要、关键条款或目录..."
          ></textarea>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn-cancel" @click="$emit('close')">取消</button>
          <button
            type="button"
            class="btn-submit"
            :disabled="!rawFileName.trim() || analyzing"
            @click="runAiAnalyze"
          >
            {{ analyzing ? '大模型分析中...' : '大模型预读并建议 Tag' }}
          </button>
        </div>
      </div>

      <!-- 步骤 2：核对与修改 AI 建议的目录与 6-Tag -->
      <form v-else class="modal-body" @submit.prevent="handleConfirmUpload">
        <div class="ai-reason-banner">
          <span class="ai-badge">AI 建议依据</span>
          <span class="ai-reason-text">{{ aiReason }}</span>
        </div>

        <div class="field-row">
          <div class="field">
            <label class="field-label">文档名称</label>
            <input v-model="form.title" type="text" class="field-input" required />
          </div>
          <div class="field">
            <label class="field-label">物理归属目录</label>
            <select v-model="form.dir" class="field-input">
              <option v-for="d in directories" :key="d" :value="d">{{ d }}</option>
            </select>
          </div>
        </div>

        <div class="field">
          <div class="label-with-action">
            <label class="field-label">T2 文档类型（可多选，修改后自动联动可见角色）</label>
          </div>
          <div class="pill-group">
            <button
              v-for="typeOpt in visibleTypes"
              :key="typeOpt"
              type="button"
              class="tag-pill"
              :class="{ selected: form.t2.includes(typeOpt) }"
              @click="toggleType(typeOpt)"
            >
              {{ typeOpt }}
            </button>
            <button type="button" class="expand-link" @click="showAllTypes = !showAllTypes">
              {{ showAllTypes ? '收起类型' : `展开全部 (${ALL_T2_TYPES.length})` }}
            </button>
          </div>
          <div class="lock-hint">文档类型关联权限矩阵与售前红线，仅支持从标准字典选择（扩展请联系管理员）。</div>
        </div>

        <div class="field">
          <div class="label-with-action">
            <label class="field-label">T3 可见角色（可多选）</label>
            <button v-if="rolesManuallyEdited" type="button" class="expand-link" @click="resetRolesFromTypes">
              按类型重置角色
            </button>
          </div>
          <div class="pill-group">
            <button
              v-for="roleOpt in ROLE_OPTIONS"
              :key="roleOpt"
              type="button"
              class="tag-pill"
              :class="{ selected: form.t3.includes(roleOpt) }"
              @click="toggleRole(roleOpt)"
            >
              {{ roleOpt }}
            </button>
          </div>
        </div>

        <div class="field">
          <div class="label-with-action">
            <label class="field-label">T4 功能域（可多选）</label>
            <button type="button" class="expand-link" @click="showAllDomains = !showAllDomains">
              {{ showAllDomains ? '收起' : `展开全部 34 个功能域` }}
            </button>
          </div>
          <div v-if="!showAllDomains" class="pill-group">
            <button
              v-for="domOpt in commonDomains"
              :key="domOpt"
              type="button"
              class="tag-pill"
              :class="{ selected: form.t4.includes(domOpt) }"
              @click="toggleMulti(form.t4, domOpt)"
            >
              {{ domOpt }}
            </button>
          </div>
          <div v-else class="domain-groups-box">
            <div v-for="grp in ALL_T4_GROUPS" :key="grp.group" class="domain-sub-group">
              <span class="sub-group-name">{{ grp.group }}</span>
              <div class="pill-group">
                <button
                  v-for="domOpt in grp.items"
                  :key="domOpt"
                  type="button"
                  class="tag-pill"
                  :class="{ selected: form.t4.includes(domOpt) }"
                  @click="toggleMulti(form.t4, domOpt)"
                >
                  {{ domOpt }}
                </button>
              </div>
            </div>
          </div>
          <div class="custom-tag-row">
            <input
              v-model="customDomainInput"
              type="text"
              maxlength="20"
              class="custom-tag-input"
              placeholder="输入自定义功能域（支持同义词防重联想，如 BT、fota）..."
              @keydown.enter.prevent="addCustomDomain"
            />
            <button type="button" class="custom-tag-btn" :disabled="!customDomainInput.trim()" @click="addCustomDomain">
              + 添加
            </button>
          </div>
          <div v-if="domainSuggestions.length > 0" class="suggest-row">
            <span class="suggest-label">已有标准功能域（推荐选用）：</span>
            <button
              v-for="sug in domainSuggestions"
              :key="sug"
              type="button"
              class="suggest-chip"
              @click="pickSuggestedDomain(sug)"
            >
              {{ sug }}
            </button>
          </div>
        </div>

        <div class="field-row">
          <div class="field">
            <label class="field-label">T5 文档状态</label>
            <select v-model="form.t5" class="field-input">
              <option value="草稿">草稿（默认安全态）</option>
              <option value="现行">现行</option>
              <option value="即将实施">即将实施</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label">T6 对外可见级别</label>
            <select v-model="form.t6" class="field-input">
              <option value="内部">内部（默认安全态）</option>
              <option value="对外可承诺">对外可承诺</option>
              <option value="受限">受限</option>
            </select>
          </div>
        </div>

        <div v-if="presalesRedlineWarning" class="redline-warning">
          合规提醒：PRD、信息安全设计、详细设计与 Bug 文档按规范禁止对售前直接可见或标记为「对外可承诺」。
        </div>

        <div class="field">
          <label class="field-label">AI 提取的文档摘要（可微调）</label>
          <textarea v-model="form.summary" rows="2" class="field-textarea"></textarea>
        </div>

        <div class="modal-actions space-between">
          <button type="button" class="btn-cancel" @click="step = 1">重新选文件</button>
          <div class="right-btns">
            <button type="button" class="btn-cancel" @click="$emit('close')">取消</button>
            <button type="submit" class="btn-submit" :disabled="!form.title.trim() || form.t2.length === 0">
              确认并上传入库
            </button>
          </div>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import {
  DIRECTORIES,
  ALL_T2_TYPES,
  ALL_T4_GROUPS,
  ALL_T4_DOMAINS,
  SYNONYM_GROUPS,
  DEFAULT_ROLE_BY_TYPE
} from '../data/mockKb.js'
import { analyzeDocForTags } from '../api/kbApi.js'

const props = defineProps({
  currentProject: { type: String, required: true }
})

const emit = defineEmits(['close', 'submit'])

const directories = DIRECTORIES
const ROLE_OPTIONS = ['产品', '售前', '研发', '测试']
const QUICK_TYPES = [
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
const QUICK_DOMAINS = ['信息安全', 'OTA', '蓝牙电话', '语音', '启动关机', '导航', '仪表', '诊断DTC']

const SAMPLE_FILES = [
  {
    label: 'OTA安全设计稿',
    fileName: 'RK3576M_OTA安全升级与密钥隔离设计规范_v1.0.docx',
    content:
      '1. 设计目标：规范 RK3576M 座舱域控 OTA 升级包在下载、验签、刷写与回切全链路的安全防护。\n2. 签名与防回滚：采用 ECDSA-P256 校验升级包签名，结合 A/B 分区与 AVB 2.0 rollback_index 阻止旧版本降级。\n3. 密钥隔离：设备根密钥（HUK）熔断于芯片 eFuse，会话密钥通过 OP-TEE 派生并驻留安全内存。'
  },
  {
    label: '对外合规FAQ',
    fileName: 'RK3576M座舱_客户招投标对外口径FAQ.md',
    content:
      'Q1：座舱域控是否通过 GB 44495 汽车整车信息安全核心项验证？\n答：已完成实车确认测试闭环，覆盖安全启动、密钥隔离及 OTA 防回滚。\nQ2：是否支持行车中静默刷写？\n答：为满足强标安全要求，仅允许车速为零且处于驻车挡时触发重启更新。'
  },
  {
    label: '蓝牙缺陷RCA',
    fileName: '蓝牙HFP通话偶发断连根因分析(RCA).md',
    content:
      '1. 现象描述：路测期间手机蓝牙处于 HFP 通话状态时，后台触发日志打包偶发导致 SCO 音频链路断连。\n2. 根因定位：Bluetooth HAL 与音频线程抢占高优先级调度队列引发心跳超时。\n3. 解决方案：提升 BT Audio 线程实时优先级，并在通话态延迟后台日志压缩任务。'
  }
]

const step = ref(1)
const isDragging = ref(false)
const analyzing = ref(false)
const showAllTypes = ref(false)
const showAllDomains = ref(false)
const rolesManuallyEdited = ref(false)
const fileInputRef = ref(null)
const rawFileName = ref('')
const rawContent = ref('')
const aiReason = ref('')
const customDomainInput = ref('')

const form = reactive({
  title: '',
  dir: '02_技术方案',
  t2: ['技术方案'],
  t3: ['产品', '研发', '测试'],
  t4: ['信息安全'],
  t5: '草稿',
  t6: '内部',
  summary: ''
})

const visibleTypes = computed(() => {
  if (showAllTypes.value) return ALL_T2_TYPES
  return Array.from(new Set([...QUICK_TYPES, ...form.t2]))
})

const commonDomains = computed(() => {
  return Array.from(new Set([...QUICK_DOMAINS, ...form.t4]))
})

const domainSuggestions = computed(() => {
  const q = customDomainInput.value.trim().toLowerCase()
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
  return Array.from(matched).slice(0, 5)
})

const presalesRedlineWarning = computed(() => {
  const sensitiveTypes = ['PRD', '需求规格', '软件架构设计', '硬件架构设计', '详细设计', '信息安全设计', '接口定义与信号矩阵', 'Bug与解决方案']
  const hasSensitive = form.t2.some((t) => sensitiveTypes.includes(t))
  return hasSensitive && (form.t3.includes('售前') || form.t6 === '对外可承诺')
})

function triggerFilePicker() {
  fileInputRef.value?.click()
}

function readLocalFile(file) {
  if (!file) return
  rawFileName.value = file.name
  const lower = file.name.toLowerCase()
  if (lower.endsWith('.md') || lower.endsWith('.txt') || lower.endsWith('.csv') || lower.endsWith('.dbc')) {
    const reader = new FileReader()
    reader.onload = () => {
      rawContent.value = String(reader.result || '').slice(0, 2000)
    }
    reader.readAsText(file)
  } else {
    rawContent.value = ''
  }
}

function handleFileSelect(e) {
  const file = e.target.files?.[0]
  readLocalFile(file)
}

function handleDrop(e) {
  isDragging.value = false
  const file = e.dataTransfer?.files?.[0]
  readLocalFile(file)
}

function fillSample(sample) {
  rawFileName.value = sample.fileName
  rawContent.value = sample.content
}

function computeRolesFromTypes(types) {
  const set = new Set()
  for (const t of types) {
    const roles = DEFAULT_ROLE_BY_TYPE[t] || ['产品', '研发', '测试']
    roles.forEach((r) => set.add(r))
  }
  return Array.from(set)
}

async function runAiAnalyze() {
  if (!rawFileName.value.trim()) return
  analyzing.value = true
  rolesManuallyEdited.value = false
  try {
    await new Promise((resolve) => setTimeout(resolve, 260))
    const suggestion = await analyzeDocForTags({
      fileName: rawFileName.value,
      content: rawContent.value,
      project: props.currentProject
    })
    form.title = suggestion.title
    form.dir = suggestion.dir
    form.t2 = [...suggestion.t2]
    form.t3 = [...suggestion.t3]
    form.t4 = [...suggestion.t4]
    form.t5 = suggestion.t5
    form.t6 = suggestion.t6
    form.summary = suggestion.summary
    aiReason.value = suggestion.reason
    step.value = 2
  } finally {
    analyzing.value = false
  }
}

function toggleType(typeOpt) {
  toggleMulti(form.t2, typeOpt)
  if (!rolesManuallyEdited.value) {
    form.t3 = computeRolesFromTypes(form.t2)
  }
}

function toggleRole(roleOpt) {
  rolesManuallyEdited.value = true
  toggleMulti(form.t3, roleOpt)
}

function resetRolesFromTypes() {
  rolesManuallyEdited.value = false
  form.t3 = computeRolesFromTypes(form.t2)
}

function toggleMulti(arr, val) {
  const idx = arr.indexOf(val)
  if (idx >= 0) {
    if (arr.length > 1) arr.splice(idx, 1)
  } else {
    arr.push(val)
  }
}

function addCustomDomain() {
  const val = customDomainInput.value.trim()
  if (!val) return
  if (!form.t4.includes(val)) {
    form.t4.push(val)
  }
  customDomainInput.value = ''
}

function pickSuggestedDomain(dom) {
  if (!form.t4.includes(dom)) {
    form.t4.push(dom)
  }
  customDomainInput.value = ''
}

function handleConfirmUpload() {
  if (!form.title.trim()) return
  emit('submit', {
    project: props.currentProject,
    dir: form.dir,
    title: form.title.trim(),
    t2: [...form.t2],
    t3: [...form.t3],
    t4: [...form.t4],
    t5: form.t5,
    t6: form.t6,
    summary: form.summary
  })
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}

.modal-card {
  width: 640px;
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 36px);
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  box-shadow: 0 14px 32px rgba(15, 23, 42, 0.16);
  display: flex;
  flex-direction: column;
}

.modal-head {
  padding: 14px 18px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.modal-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.step-indicator {
  font-size: 11px;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 2px 8px;
  border-radius: 3px;
  font-weight: 500;
}

.close-btn {
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: 12px;
}

.close-btn:hover {
  color: var(--text-primary);
}

.modal-body {
  padding: 16px 18px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
}

.drop-zone {
  border: 1.5px dashed var(--border-strong);
  border-radius: 6px;
  background: var(--bg-canvas);
  padding: 18px 16px;
  text-align: center;
  cursor: pointer;
}

.drop-zone:hover,
.drop-zone.active {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.hidden-file {
  display: none;
}

.upload-svg {
  width: 24px;
  height: 24px;
  color: var(--accent);
  margin-bottom: 4px;
}

.drop-title {
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.drop-sub {
  margin: 4px 0 0;
  font-size: 11px;
  color: var(--text-muted);
}

.sample-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.sample-label {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.sample-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.sample-btn {
  border: 1px solid var(--border-color);
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 3px;
}

.sample-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
}

.ai-reason-banner {
  padding: 8px 10px;
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  border-radius: 4px;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12px;
  line-height: 1.5;
}

.ai-badge {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  color: var(--accent);
  background: #FFFFFF;
  border: 1px solid var(--accent-border);
  padding: 0 6px;
  border-radius: 3px;
}

.ai-reason-text {
  color: var(--text-primary);
}

.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.label-with-action {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.field-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
}

.expand-link {
  border: none;
  background: transparent;
  color: var(--accent);
  font-size: 11px;
  padding: 0 2px;
}

.expand-link:hover {
  text-decoration: underline;
}

.field-input,
.field-textarea {
  width: 100%;
  padding: 7px 10px;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  background: var(--bg-panel);
  color: var(--text-primary);
  font-size: 12.5px;
  outline: none;
}

.field-input:focus,
.field-textarea:focus {
  border-color: var(--accent);
}

.pill-group {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
}

.domain-groups-box {
  background: var(--bg-canvas);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  max-height: 160px;
  overflow-y: auto;
}

.domain-sub-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.sub-group-name {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--text-muted);
}

.tag-pill {
  border: 1px solid var(--border-color);
  background: var(--bg-canvas);
  color: var(--text-secondary);
  padding: 3px 9px;
  border-radius: 3px;
  font-size: 11.5px;
}

.tag-pill:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.tag-pill.selected {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent);
  font-weight: 500;
}

.custom-tag-row {
  display: flex;
  gap: 6px;
  margin-top: 2px;
}

.custom-tag-input {
  flex: 1;
  padding: 4px 8px;
  border: 1px solid var(--border-color);
  border-radius: 3px;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-size: 11.5px;
  outline: none;
}

.custom-tag-input:focus {
  background: var(--bg-panel);
  border-color: var(--accent);
}

.custom-tag-btn {
  padding: 4px 10px;
  border: 1px solid var(--border-color);
  border-radius: 3px;
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: 11.5px;
}

.custom-tag-btn:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
}

.custom-tag-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.lock-hint {
  font-size: 11px;
  color: var(--text-muted);
}

.suggest-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 2px;
}

.suggest-label {
  font-size: 11px;
  color: var(--status-review-fg);
}

.suggest-chip {
  border: 1px solid #FDE68A;
  background: #FFFBEB;
  color: var(--status-review-fg);
  padding: 1px 7px;
  border-radius: 3px;
  font-size: 11px;
}

.suggest-chip:hover {
  background: var(--status-review-bg);
}

.redline-warning {
  padding: 8px 10px;
  background: var(--status-review-bg);
  color: var(--status-review-fg);
  border: 1px solid #FDE68A;
  border-radius: 4px;
  font-size: 11.5px;
  font-weight: 500;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

.modal-actions.space-between {
  justify-content: space-between;
}

.right-btns {
  display: flex;
  gap: 8px;
}

.btn-cancel,
.btn-submit {
  padding: 6px 14px;
  border-radius: 4px;
  font-size: 12.5px;
  font-weight: 500;
}

.btn-cancel {
  border: 1px solid var(--border-color);
  background: var(--bg-panel);
  color: var(--text-secondary);
}

.btn-cancel:hover {
  color: var(--text-primary);
}

.btn-submit {
  border: none;
  background: var(--accent);
  color: #FFFFFF;
}

.btn-submit:hover:not(:disabled) {
  background: var(--accent-hover);
}

.btn-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
