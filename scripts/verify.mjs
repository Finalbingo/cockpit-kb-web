import assert from 'node:assert/strict'
import {
  getProjectTree,
  getTagGroups,
  getRoleKnowledgeGraph,
  searchGlobalDocs,
  getDocDetail,
  queryKnowledge,
  publishNewVersion,
  approveReview,
  updateDocMeta,
  analyzeDocForTags,
  resetDemoState
} from '../src/api/kbApi.js'

// 1. 售前隔离与安全拒答
const presalesTree = getProjectTree('RK3576M座舱域控', 'presales')
const presalesDirs = presalesTree.groups.map((g) => g.dir)
assert.ok(!presalesDirs.includes('01_产品需求'), '售前不得看到 01_产品需求')
assert.ok(!presalesDirs.includes('02_技术方案'), '售前不得看到 02_技术方案')
assert.ok(!presalesDirs.includes('04_测试'), '售前不得看到 04_测试')
assert.ok(presalesDirs.includes('05_交付对外'), '售前应看到 05_交付对外')

const presalesRefusal = queryKnowledge({
  projectId: 'RK3576M座舱域控',
  roleId: 'presales',
  query: '信息安全设计细节 密钥存储方案'
})
assert.equal(presalesRefusal.type, 'refusal', '售前问内部设计细节必须触发安全拒答')

const presalesOk = queryKnowledge({
  projectId: 'RK3576M座舱域控',
  roleId: 'presales',
  query: 'GB 44495 合规'
})
assert.equal(presalesOk.type, 'answer', '售前查 GB 44495 合规应正常命中')
assert.ok(presalesOk.citations.length >= 1, '售前合规应返回引用出处')

// 2. 测试搜「网络安全」触发全局同义词并跨目录命中
const qaSynonym = queryKnowledge({
  projectId: 'RK3576M座舱域控',
  roleId: 'qa',
  query: '网络安全'
})
assert.equal(qaSynonym.type, 'answer')
const hitDirs = new Set(qaSynonym.citations.map((c) => c.dir))
assert.ok(hitDirs.size >= 2, `测试搜「网络安全」应跨目录命中，实际命中目录: ${Array.from(hitDirs).join(',')}`)

// 3. 研发查 SecOC_MAC 直出结构化 DBC 信号表
const rdDbc = queryKnowledge({
  projectId: 'RK3576M座舱域控',
  roleId: 'rd',
  query: 'SecOC_MAC'
})
assert.equal(rdDbc.type, 'dbc', '研发查信号名应走结构化 DBC 分流')
assert.equal(rdDbc.signals[0].msgId, '0x2A1')

// 4. T4=OTA 收窄
const otaScoped = queryKnowledge({
  projectId: 'RK3576M座舱域控',
  roleId: 'qa',
  query: '测试用例',
  domain: 'OTA'
})
assert.equal(otaScoped.type, 'answer')
assert.ok(
  otaScoped.citations.every((c) => c.clause.includes('OTA') || c.snippet.includes('OTA')),
  'T4=OTA 时应仅返回 OTA 相关条款'
)

// 5. 文件 6 发布新版触发附件 2/5 置「待复核」
const pubRes = publishNewVersion('RK3576M-SEC-REQ-001')
const affectedIds = pubRes.affected.map((a) => a.id)
assert.ok(affectedIds.includes('RK3576M-SEC-TC-VAL'), '附件 2 应自动置为待复核')
assert.ok(affectedIds.includes('RK3576M-SEC-TC-CONF'), '附件 5 应自动置为待复核')
const oldDetail = getDocDetail('RK3576M-SEC-REQ-001')
assert.equal(oldDetail.t5, '被取代', '发新版后旧版必须保留且置为被取代')
const newDetail = getDocDetail(pubRes.updated.id)
assert.equal(newDetail.t5, '现行', '新版应为现行')
assert.ok(newDetail.versionHistory.length >= 2, '应保留至少 2 个版本历史')

const qaAfterPub = queryKnowledge({
  projectId: 'RK3576M座舱域控',
  roleId: 'qa',
  query: 'OTA 测试用例',
  domain: 'OTA'
})
assert.ok(qaAfterPub.reviewWarnings.length > 0, '命中待复核用例时必须返回 reviewWarnings')

approveReview('RK3576M-SEC-TC-VAL')

// 6. 大模型预读建议 Tag
const otaSuggestion = await analyzeDocForTags({
  fileName: 'RK3576M_OTA安全升级与密钥隔离设计规范_v1.0.docx',
  content: 'OTA 升级包 ECDSA 签名校验与 TEE 密钥存储',
  project: 'RK3576M座舱域控'
})
assert.equal(otaSuggestion.dir, '02_技术方案')
assert.ok(otaSuggestion.t2.includes('信息安全设计'))
assert.ok(otaSuggestion.t4.includes('OTA'))
assert.equal(otaSuggestion.t5, '草稿')
assert.equal(otaSuggestion.t6, '内部')

const faqSuggestion = await analyzeDocForTags({
  fileName: 'RK3576M座舱_客户对外口径FAQ.md',
  content: 'GB 44495 合规支持情况对外标准答复',
  project: 'RK3576M座舱域控'
})
assert.equal(faqSuggestion.dir, '05_交付对外')
assert.ok(faqSuggestion.t2.includes('对外口径 FAQ'))

// 7. 多 Tag 交叉过滤（OTA ∩ 测试用例）
const intersectionRes = getTagGroups('RK3576M座舱域控', 'qa', {
  selectedDomains: ['OTA'],
  selectedTypes: ['测试用例']
})
assert.equal(intersectionRes.hasFilter, true)
assert.ok(intersectionRes.matchedItems.length >= 1)
assert.ok(
  intersectionRes.matchedItems.every((d) => d.t4.includes('OTA') && d.t2.includes('测试用例')),
  '多 Tag 交集必须同时满足 OTA 与测试用例'
)

// 8. 顶部搜索 DBC 信号名（研发可见，售前不可见）
const rdDbcTree = getProjectTree('RK3576M座舱域控', 'rd', { keyword: 'SecOC_MAC' })
assert.ok(rdDbcTree.totalVisible >= 1, '研发在顶部搜索 SecOC_MAC 应命中信号矩阵文档')
const presalesDbcTree = getProjectTree('RK3576M座舱域控', 'presales', { keyword: 'SecOC_MAC' })
assert.equal(presalesDbcTree.totalVisible, 0, '售前不得通过顶部搜索搜到内部 DBC 信号')

// 9. 在线修改文档 6-Tag
const edited = updateDocMeta('RK3576M-EXT-FAQ-001', { t4: ['信息安全', 'OTA', '语音'] })
assert.ok(edited.t4.includes('语音'), '在线编辑 Tag 应即时生效')

// 10. 角色视角知识图谱
const qaGraph = getRoleKnowledgeGraph('RK3576M座舱域控', 'qa')
assert.ok(qaGraph.nodes.length >= 10, '测试视角应看到完整的合规闭环图谱节点')
assert.ok(qaGraph.edges.length >= 8, '测试视角应看到上下游派生边')

const presalesGraph = getRoleKnowledgeGraph('RK3576M座舱域控', 'presales')
assert.ok(presalesGraph.nodes.length >= 2, '售前视角应看到对外合规与标准节点')
assert.ok(
  presalesGraph.nodes.every((n) => n.t6 === '对外可承诺'),
  '售前视角图谱节点必须全部为对外可承诺'
)

// 11. 图谱按功能域聚焦 & 首页跨项目全局搜索
const otaGraph = getRoleKnowledgeGraph('RK3576M座舱域控', 'qa', { domainFilter: 'OTA' })
assert.ok(otaGraph.nodes.length > 0 && otaGraph.nodes.length < qaGraph.nodes.length, '按 OTA 聚焦后图谱节点应明显收窄')

const globalQaHits = searchGlobalDocs('qa', '项目 B')
assert.ok(globalQaHits.some((d) => d.project === '项目B_XX车型'), '首页跨项目搜索应能命中项目 B')

const globalPresalesDbc = searchGlobalDocs('presales', 'SecOC_MAC')
assert.equal(globalPresalesDbc.length, 0, '售前首页全局搜索不得命中内部 DBC 信号')

resetDemoState()

console.log('ALL_11_KB_ASSERTIONS_PASSED')
