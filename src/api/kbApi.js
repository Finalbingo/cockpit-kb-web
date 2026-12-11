// 统一知识库 API 适配层
// 后续对接真实后端（如 BFF + 腾讯 WeKnora）时，只需将本文件内的函数实现替换为 fetch/axios 调用，前端组件无需改动。

import {
  ROLES,
  PROJECTS,
  DIRECTORIES,
  DOMAIN_OPTIONS,
  DEFAULT_ROLE_BY_TYPE,
  SYNONYM_GROUPS,
  DBC_SIGNALS,
  INITIAL_DOCS
} from '../data/mockKb.js'

function cloneData(data) {
  return JSON.parse(JSON.stringify(data))
}

let docStore = cloneData(INITIAL_DOCS)
let projectStore = cloneData(PROJECTS)

export function resetDemoState() {
  docStore = cloneData(INITIAL_DOCS)
  projectStore = cloneData(PROJECTS)
}

export function getMetaOptions() {
  return {
    roles: Object.values(ROLES),
    projects: projectStore,
    domains: DOMAIN_OPTIONS
  }
}

export function getMe(roleId) {
  const role = ROLES[roleId] || ROLES.qa
  return {
    role,
    allowedProjects: PROJECTS
  }
}

function isDocVisibleInTree(doc, projectId, roleName, isPresales, options) {
  const matchProject =
    projectId === '_公共资料'
      ? doc.project === '_公共资料'
      : doc.t1.includes(projectId) || doc.t1.includes('通用')
  if (!matchProject) return false

  if (!doc.t3.includes(roleName)) return false

  if (isPresales) {
    if (doc.t6 !== '对外可承诺' || doc.t5 !== '现行') return false
  }

  if (options.domainFilter && options.domainFilter !== '全部') {
    if (!doc.t4.includes(options.domainFilter)) return false
  }

  if (options.onlyPendingReview && doc.t5 !== '待复核') {
    return false
  }

  if (options.keyword) {
    const kw = options.keyword.trim().toLowerCase()
    if (kw) {
      const expanded = expandQueryTerms(kw)
      const signalHaystack = !isPresales && doc.isDbcSource
        ? DBC_SIGNALS.filter((s) => s.docId === doc.id)
            .map((s) => `${s.signalName} ${s.msgId} ${s.msgName} ${s.description}`)
            .join(' ')
        : ''
      const haystack = `${doc.title} ${doc.doc_id} ${doc.t2.join(' ')} ${doc.t4.join(' ')} ${signalHaystack} ${doc.sections.map((s) => `${s.clause} ${s.text}`).join(' ')}`.toLowerCase()
      const matched = haystack.includes(kw) || expanded.some((t) => haystack.includes(t))
      if (!matched) return false
    }
  }

  return true
}

export function getProjectTree(projectId, roleId, filterArg = '全部') {
  const role = ROLES[roleId] || ROLES.qa
  const isPresales = role.id === 'presales'

  const options =
    typeof filterArg === 'string'
      ? { domainFilter: filterArg, keyword: '', onlyPendingReview: false }
      : {
          domainFilter: filterArg?.domainFilter || '全部',
          keyword: filterArg?.keyword || '',
          onlyPendingReview: Boolean(filterArg?.onlyPendingReview)
        }

  // 先统计当前角色下全部可见的待复核数量（不受 onlyPendingReview 过滤影响）
  const baseVisibleDocs = docStore.filter((doc) =>
    isDocVisibleInTree(doc, projectId, role.name, isPresales, {
      domainFilter: options.domainFilter,
      keyword: options.keyword,
      onlyPendingReview: false
    })
  )
  const pendingReviewCount = baseVisibleDocs.filter((d) => d.t5 === '待复核').length

  const visibleDocs = options.onlyPendingReview
    ? baseVisibleDocs.filter((d) => d.t5 === '待复核')
    : baseVisibleDocs

  const groups = DIRECTORIES.map((dirName) => {
    const items = visibleDocs.filter((d) => d.dir === dirName)
    return {
      dir: dirName,
      count: items.length,
      items: items.map((d) => ({
        id: d.id,
        doc_id: d.doc_id,
        title: d.title,
        version: d.version,
        t5: d.t5,
        t6: d.t6,
        t2: d.t2,
        t4: d.t4,
        isDbcSource: Boolean(d.isDbcSource)
      }))
    }
  }).filter((group) => group.count > 0)

  return {
    projectId,
    roleId: role.id,
    totalVisible: visibleDocs.length,
    pendingReviewCount,
    groups
  }
}

export function getTagGroups(
  projectId,
  roleId,
  {
    selectedTypes = [],
    selectedDomains = [],
    selectedStatuses = [],
    keyword = '',
    onlyPendingReview = false
  } = {}
) {
  const role = ROLES[roleId] || ROLES.qa
  const isPresales = role.id === 'presales'

  const baseVisibleDocs = docStore.filter((doc) =>
    isDocVisibleInTree(doc, projectId, role.name, isPresales, {
      domainFilter: '全部',
      keyword,
      onlyPendingReview: false
    })
  )
  const pendingReviewCount = baseVisibleDocs.filter((d) => d.t5 === '待复核').length
  const poolDocs = onlyPendingReview
    ? baseVisibleDocs.filter((d) => d.t5 === '待复核')
    : baseVisibleDocs

  const mapItem = (d) => ({
    id: d.id,
    doc_id: d.doc_id,
    title: d.title,
    version: d.version,
    dir: d.dir,
    t5: d.t5,
    t6: d.t6,
    t2: d.t2,
    t4: d.t4,
    isDbcSource: Boolean(d.isDbcSource)
  })

  // 统计各维度可选 Facet 计数
  const countFacet = (extractor) => {
    const m = new Map()
    for (const d of poolDocs) {
      for (const val of extractor(d)) {
        m.set(val, (m.get(val) || 0) + 1)
      }
    }
    return Array.from(m.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
  }

  const facets = {
    domains: countFacet((d) => d.t4),
    types: countFacet((d) => d.t2),
    statuses: countFacet((d) => (d.t6 === '对外可承诺' ? ['对外可承诺', d.t5] : [d.t5]))
  }

  // 跨维度求交集：T2 ∩ T4 ∩ (T5/T6)
  const hasFilter =
    selectedTypes.length > 0 || selectedDomains.length > 0 || selectedStatuses.length > 0

  const matchedDocs = poolDocs.filter((d) => {
    if (selectedTypes.length > 0 && !selectedTypes.some((t) => d.t2.includes(t))) {
      return false
    }
    if (selectedDomains.length > 0 && !selectedDomains.some((dom) => d.t4.includes(dom))) {
      return false
    }
    if (selectedStatuses.length > 0) {
      const docStatuses = d.t6 === '对外可承诺' ? ['对外可承诺', d.t5] : [d.t5]
      if (!selectedStatuses.some((st) => docStatuses.includes(st))) {
        return false
      }
    }
    return true
  })

  // 未选任何筛选条件时按功能域分组，方便浏览；有筛选条件时返回扁平交集结果
  const tagMap = new Map()
  for (const doc of matchedDocs) {
    for (const dom of doc.t4) {
      if (!tagMap.has(dom)) tagMap.set(dom, [])
      tagMap.get(dom).push(mapItem(doc))
    }
  }
  const groups = Array.from(tagMap.entries())
    .map(([tag, items]) => ({ tag, count: items.length, items }))
    .sort((a, b) => b.count - a.count)

  return {
    projectId,
    roleId: role.id,
    totalVisible: poolDocs.length,
    pendingReviewCount,
    hasFilter,
    facets,
    matchedItems: matchedDocs.map(mapItem),
    groups
  }
}

function expandQueryTerms(rawQuery) {
  const normalized = rawQuery.trim().toLowerCase()
  if (!normalized) return []

  // 精确信号名（含下划线）或十六进制报文 ID（0x...）不做同义词泛化扩展
  if (normalized.includes('_') || /^0x[0-9a-f]+$/i.test(normalized)) {
    return [normalized]
  }

  // 提取基础关键词（按空格拆分 + 提取常见中文/英文词根）
  const baseTokens = normalized
    .split(/[\s,，。？！?!、/]+/)
    .filter((t) => t.length >= 2)

  const expanded = new Set(baseTokens)
  expanded.add(normalized)

  // 全局同义词扩展
  for (const group of SYNONYM_GROUPS) {
    const hitGroup = group.some(
      (term) => normalized.includes(term) || baseTokens.some((tok) => tok.includes(term))
    )
    if (hitGroup) {
      for (const term of group) {
        expanded.add(term)
      }
    }
  }

  // 常见查询词根补充
  const commonKeywords = [
    '委外任务书', '任务书', '需求', '设计', '用例', '测试', '报告', '标准', '合规',
    '签名', '验签', '密钥', '刷机', '环境', '限制', '蓝牙', '语音', '回滚', '车速', '协议'
  ]
  for (const kw of commonKeywords) {
    if (normalized.includes(kw)) {
      expanded.add(kw)
    }
  }

  return Array.from(expanded)
}

export function queryKnowledge({ projectId, roleId, query, domain = '全部' }) {
  const role = ROLES[roleId] || ROLES.qa
  const isPresales = role.id === 'presales'
  const cleanQuery = (query || '').trim()

  if (!cleanQuery) {
    return {
      type: 'refusal',
      answer: '请输入检索问题或点击下方快捷场景。',
      citations: [],
      reviewWarnings: [],
      expandedTerms: []
    }
  }

  // 1. 先执行 tag 硬过滤（权限与范围收口）
  const eligibleDocs = docStore.filter((doc) => {
    const matchProject = doc.t1.includes(projectId) || doc.t1.includes('通用')
    if (!matchProject) return false
    if (!doc.t3.includes(role.name)) return false
    if (doc.t5 === '被取代' || doc.t5 === '草稿') return false
    if (isPresales) {
      if (doc.t6 !== '对外可承诺' || doc.t5 !== '现行') return false
    }
    if (domain !== '全部' && !doc.t4.includes(domain)) return false
    return true
  })

  // 2. 精确查询前置分流（DBC 信号名 / 报文 ID）
  const lowerQ = cleanQuery.toLowerCase()

  // 售前敏感内部意图拦截（设计细节 / 密钥存储 / 源码 / 缺陷明细等）
  const presalesBlockedTerms = ['设计细节', '密钥存储', '详细设计', '软件架构', '硬件架构', '缺陷明细', 'bug', 'rca', '刷机']
  if (isPresales && presalesBlockedTerms.some((term) => lowerQ.includes(term))) {
    return {
      type: 'refusal',
      answer:
        '安全拒答：售前工作台已锁定 T6 = 对外可承诺，禁止检索内部信息安全设计细节、密钥存储架构或测试缺陷明细。如需对外说明合规情况，请查询「GB 44495 合规验证结论」或「对外口径 FAQ」。',
      citations: [],
      reviewWarnings: [],
      expandedTerms: []
    }
  }

  const matchedSignals = DBC_SIGNALS.filter((sig) => {
    if (sig.project !== projectId) return false
    if (domain !== '全部' && sig.domain !== domain) return false
    return (
      lowerQ.includes(sig.signalName.toLowerCase()) ||
      lowerQ.includes(sig.msgId.toLowerCase()) ||
      lowerQ.includes(sig.msgName.toLowerCase())
    )
  })

  if (matchedSignals.length > 0) {
    if (isPresales) {
      return {
        type: 'refusal',
        answer:
          '安全拒答：售前工作台已锁定 T6 = 对外可承诺，禁止检索内部信号矩阵与 DBC 字节定义。如需对外说明功能支持情况，请查询「对外口径 FAQ」或「技术协议」。',
        citations: [],
        reviewWarnings: [],
        expandedTerms: []
      }
    }

    const sourceDocIds = Array.from(new Set(matchedSignals.map((s) => s.docId)))
    const citations = sourceDocIds
      .map((id) => eligibleDocs.find((d) => d.id === id))
      .filter(Boolean)
      .map((d) => ({
        id: d.id,
        title: d.title,
        version: d.version,
        dir: d.dir,
        clause: '结构化 DBC / 信号矩阵原表',
        t5: d.t5,
        t6: d.t6
      }))

    return {
      type: 'dbc',
      answer: `已绕过语义切片，直接读取 ${projectId} 结构化 DBC 信号矩阵（共命中 ${matchedSignals.length} 条信号定义）：`,
      signals: matchedSignals,
      citations,
      reviewWarnings: citations.filter((c) => c.t5 === '待复核'),
      expandedTerms: []
    }
  }

  // 3. 全局同义词扩展 + 章节级召回
  const expandedTerms = expandQueryTerms(cleanQuery)
  const hits = []

  for (const doc of eligibleDocs) {
    const candidateSections =
      domain === '全部'
        ? doc.sections
        : doc.sections.filter((sec) => sec.domain === domain)

    for (const sec of candidateSections) {
      const haystack = `${doc.title} ${doc.t2.join(' ')} ${sec.clause} ${sec.text}`.toLowerCase()
      let score = 0
      for (const term of expandedTerms) {
        if (haystack.includes(term)) {
          score += term.length >= 4 ? 3 : 2
        }
      }
      // 如果指定了功能域且有基础词命中，提升相关性
      if (domain !== '全部' && sec.domain === domain && score > 0) {
        score += 2
      }

      if (score > 0) {
        hits.push({
          score,
          doc,
          section: sec
        })
      }
    }
  }

  hits.sort((a, b) => b.score - a.score)
  const topHits = hits.slice(0, 5)

  // 4. 无命中安全拒答
  if (topHits.length === 0) {
    const refusalMsg = isPresales
      ? '安全拒答：在「T6 = 对外可承诺 AND T5 = 现行」范围内未检索到有效依据。售前台严禁引用内部设计/测试缺陷或自由发挥编造，建议联系产品确认对外口径。'
      : `未命中有效依据：在当前权限范围（${role.name} / ${projectId}${domain !== '全部' ? ` / 功能域=${domain}` : ''}）内未找到相关现行文档，请尝试切换功能域或更换关键词。`

    return {
      type: 'refusal',
      answer: refusalMsg,
      citations: [],
      reviewWarnings: [],
      expandedTerms
    }
  }

  // 5. 组装带出处与待复核预警的回答
  const citations = []
  const seenDocIds = new Set()
  const reviewWarnings = []

  for (const item of topHits) {
    if (!seenDocIds.has(item.doc.id)) {
      seenDocIds.add(item.doc.id)
      const cite = {
        id: item.doc.id,
        title: item.doc.title,
        version: item.doc.version,
        dir: item.doc.dir,
        clause: item.section.clause,
        snippet: item.section.text,
        t5: item.doc.t5,
        t6: item.doc.t6
      }
      citations.push(cite)
      if (item.doc.t5 === '待复核') {
        reviewWarnings.push(cite)
      }
    }
  }

  const summaryLines = topHits.slice(0, 3).map((item, idx) => {
    return `${idx + 1}. [${item.doc.dir}] ${item.doc.title}（${item.section.clause}）：${item.section.text}`
  })

  return {
    type: 'answer',
    answer: `基于当前工作台权限检索到 ${citations.length} 份有效文档：\n${summaryLines.join('\n')}`,
    citations,
    reviewWarnings,
    expandedTerms
  }
}

export function getDocDetail(docId) {
  const doc = docStore.find((d) => d.id === docId)
  if (!doc) return null

  const mapNode = (id) => {
    const target = docStore.find((d) => d.id === id)
    if (!target) return null
    return {
      id: target.id,
      title: target.title,
      version: target.version,
      dir: target.dir,
      t5: target.t5
    }
  }

  const versionHistory = docStore
    .filter((d) => d.doc_id === doc.doc_id)
    .map((d) => ({
      id: d.id,
      version: d.version,
      t5: d.t5,
      updatedAt: d.updatedAt || ''
    }))

  return {
    ...doc,
    versionHistory,
    upstreamNodes: doc.upstream.map(mapNode).filter(Boolean),
    downstreamNodes: doc.downstream.map(mapNode).filter(Boolean),
    relatedSignals: doc.isDbcSource
      ? DBC_SIGNALS.filter((s) => s.docId === doc.id)
      : []
  }
}

export function updateDocMeta(docId, { t2, t3, t4, t5, t6 }) {
  const doc = docStore.find((d) => d.id === docId)
  if (!doc) return null
  if (Array.isArray(t2) && t2.length > 0) doc.t2 = [...t2]
  if (Array.isArray(t3) && t3.length > 0) doc.t3 = [...t3]
  if (Array.isArray(t4) && t4.length > 0) doc.t4 = [...t4]
  if (t5) doc.t5 = t5
  if (t6) doc.t6 = t6
  return doc
}

// 真实版本替换：保留旧版并置为「被取代」，生成新版「现行」并沿派生边将下游置为「待复核」
export function publishNewVersion(docId) {
  const oldDoc = docStore.find((d) => d.id === docId)
  if (!oldDoc) return { updated: null, affected: [] }

  const match = oldDoc.version.match(/^(v|V)?(\d+)\.(\d+)$/)
  let nextVersion = `${oldDoc.version}.1`
  if (match) {
    const prefix = match[1] || 'v'
    const major = match[2]
    const minor = Number(match[3]) + 1
    nextVersion = `${prefix}${major}.${minor}`
  }

  // 旧版保留并置为被取代
  oldDoc.t5 = '被取代'

  // 生成新版本记录
  const newId = `${oldDoc.doc_id}-${nextVersion}-${Date.now()}`
  const newDoc = {
    ...JSON.parse(JSON.stringify(oldDoc)),
    id: newId,
    version: nextVersion,
    t5: '现行',
    updatedAt: new Date().toISOString().slice(0, 10)
  }
  oldDoc.downstream = []
  docStore.unshift(newDoc)

  // 更新直接下游的 upstream 指向新版
  for (const childId of newDoc.downstream) {
    const child = docStore.find((d) => d.id === childId)
    if (child) {
      child.upstream = child.upstream.map((u) => (u === docId ? newId : u))
    }
  }

  // 沿派生边求下游闭包并置为待复核
  const visited = new Set()
  const queue = [...newDoc.downstream]
  const affected = []
  const reason = `上游《${newDoc.title}》已发布新版本 ${nextVersion}，请核对本文件受影响内容`

  while (queue.length > 0) {
    const nextId = queue.shift()
    if (visited.has(nextId)) continue
    visited.add(nextId)

    const target = docStore.find((d) => d.id === nextId)
    if (target && target.t5 !== '被取代') {
      target.t5 = '待复核'
      target.reviewReason = reason
      affected.push({
        id: target.id,
        title: target.title,
        dir: target.dir
      })
      for (const childId of target.downstream) {
        queue.push(childId)
      }
    }
  }

  return {
    updated: { id: newDoc.id, title: newDoc.title, version: newDoc.version },
    oldId: oldDoc.id,
    affected
  }
}

export function approveReview(docId) {
  const doc = docStore.find((d) => d.id === docId)
  if (!doc) return null
  doc.t5 = '现行'
  delete doc.reviewReason
  return { id: doc.id, title: doc.title, t5: doc.t5 }
}

export function getOverviewStats(roleId) {
  const role = ROLES[roleId] || ROLES.qa
  const isPresales = role.id === 'presales'

  const projectCards = projectStore.map((proj) => {
    // 仅统计归属本项目的独立文档（不重复计入 _公共资料）
    const ownDocs = docStore.filter((doc) => {
      if (doc.project !== proj.id) return false
      if (!doc.t3.includes(role.name)) return false
      if (isPresales && (doc.t6 !== '对外可承诺' || doc.t5 !== '现行')) return false
      return true
    })

    const pendingCount = ownDocs.filter((d) => d.t5 === '待复核').length
    const publicCount = ownDocs.filter((d) => d.t6 === '对外可承诺').length
    const domains = Array.from(new Set(ownDocs.flatMap((d) => d.t4))).slice(0, 4)
    const dates = ownDocs.map((d) => d.updatedAt).filter(Boolean).sort()
    const latestUpdate = dates.length > 0 ? dates[dates.length - 1] : '暂无'

    return {
      ...proj,
      docCount: ownDocs.length,
      pendingCount,
      publicCount,
      domains,
      latestUpdate
    }
  })

  const publicDocs = docStore
    .filter((doc) => {
      if (doc.project !== '_公共资料') return false
      if (!doc.t3.includes(role.name)) return false
      if (isPresales && (doc.t6 !== '对外可承诺' || doc.t5 !== '现行')) return false
      return true
    })
    .map((d) => ({
      id: d.id,
      title: d.title,
      version: d.version,
      t2: d.t2,
      t5: d.t5,
      t6: d.t6
    }))

  const allRoleVisibleDocs = docStore.filter((doc) => {
    if (!doc.t3.includes(role.name)) return false
    if (isPresales && (doc.t6 !== '对外可承诺' || doc.t5 !== '现行')) return false
    return true
  })

  const pendingReviewDocs = allRoleVisibleDocs
    .filter((d) => d.t5 === '待复核')
    .map((d) => ({ id: d.id, title: d.title, project: d.project, dir: d.dir, version: d.version }))

  const draftDocs = allRoleVisibleDocs
    .filter((d) => d.t5 === '草稿')
    .map((d) => ({ id: d.id, title: d.title, project: d.project, dir: d.dir, version: d.version }))

  return {
    role,
    projects: projectCards,
    publicPool: {
      totalCount: publicDocs.length,
      docs: publicDocs
    },
    todoSummary: {
      pendingReviewDocs,
      draftDocs
    }
  }
}

export function searchGlobalDocs(roleId, keyword) {
  const kw = (keyword || '').trim().toLowerCase()
  if (!kw) return []

  const role = ROLES[roleId] || ROLES.qa
  const isPresales = role.id === 'presales'
  const expanded = expandQueryTerms(kw)

  return docStore
    .filter((doc) => {
      if (!doc.t3.includes(role.name)) return false
      if (isPresales && (doc.t6 !== '对外可承诺' || doc.t5 !== '现行')) return false
      const signalHaystack =
        !isPresales && doc.isDbcSource
          ? DBC_SIGNALS.filter((s) => s.docId === doc.id)
              .map((s) => `${s.signalName} ${s.msgId} ${s.msgName} ${s.description}`)
              .join(' ')
          : ''
      const haystack = `${doc.title} ${doc.doc_id} ${doc.project} ${doc.t2.join(' ')} ${doc.t4.join(' ')} ${signalHaystack} ${doc.sections.map((s) => `${s.clause} ${s.text}`).join(' ')}`.toLowerCase()
      return haystack.includes(kw) || expanded.some((t) => haystack.includes(t))
    })
    .slice(0, 8)
    .map((d) => ({
      id: d.id,
      title: d.title,
      project: d.project,
      dir: d.dir,
      version: d.version,
      t5: d.t5
    }))
}

export function createProject({ name, desc }) {
  const cleanName = (name || '').trim()
  if (!cleanName) return null
  const exists = projectStore.find((p) => p.id === cleanName)
  if (exists) return exists
  const newProj = {
    id: cleanName,
    name: cleanName,
    desc: (desc || '').trim() || '新建车型座舱域控项目（已初始化 00~05 同构目录结构）。'
  }
  projectStore.push(newProj)
  return newProj
}

export function getRoleKnowledgeGraph(projectId, roleId, { domainFilter = '全部' } = {}) {
  const role = ROLES[roleId] || ROLES.qa
  const isPresales = role.id === 'presales'

  const STAGE_DEFS = [
    { id: 'public', label: '公共标准与方法', match: (d) => d.dir === '_公共资料' },
    { id: '00', label: '00_项目来源', match: (d) => d.dir === '00_项目来源' },
    { id: '01', label: '01_产品需求', match: (d) => d.dir === '01_产品需求' },
    { id: '02_03', label: '02_技术方案 / 03_研发', match: (d) => d.dir === '02_技术方案' || d.dir === '03_研发实现' },
    { id: '04', label: '04_测试', match: (d) => d.dir === '04_测试' },
    { id: '05', label: '05_交付对外', match: (d) => d.dir === '05_交付对外' }
  ]

  // 过滤出当前角色在该项目（含通用公共资料）下可见的活跃文档（排除被取代与草稿）
  const baseVisibleDocs = docStore.filter((doc) => {
    const matchProject = doc.t1.includes(projectId) || doc.t1.includes('通用')
    if (!matchProject) return false
    if (!doc.t3.includes(role.name)) return false
    if (doc.t5 === '被取代' || doc.t5 === '草稿') return false
    if (isPresales && (doc.t6 !== '对外可承诺' || doc.t5 !== '现行')) return false
    return true
  })

  const availableDomains = Array.from(new Set(baseVisibleDocs.flatMap((d) => d.t4)))

  const visibleDocs =
    domainFilter && domainFilter !== '全部'
      ? baseVisibleDocs.filter((d) => d.t4.includes(domainFilter))
      : baseVisibleDocs

  const visibleIdSet = new Set(visibleDocs.map((d) => d.id))

  // 分列并自动剔除空列
  const columns = STAGE_DEFS.map((stage) => {
    const items = visibleDocs.filter(stage.match).map((d) => ({
      id: d.id,
      title: d.title,
      shortTitle: d.title.replace(/\.(docx?|xlsx?|csv|pdf|dbc|md|txt)$/i, ''),
      project: d.project,
      dir: d.dir,
      t2: d.t2[0] || '',
      t5: d.t5,
      t6: d.t6
    }))
    return {
      id: stage.id,
      label: stage.label,
      items
    }
  }).filter((col) => col.items.length > 0)

  const nodes = columns.flatMap((col, colIdx) =>
    col.items.map((item, rowIdx) => ({
      ...item,
      colIdx,
      rowIdx
    }))
  )

  const edges = []
  for (const doc of visibleDocs) {
    for (const targetId of doc.downstream) {
      if (visibleIdSet.has(targetId)) {
        edges.push({
          id: `${doc.id}->${targetId}`,
          from: doc.id,
          to: targetId
        })
      }
    }
  }

  return {
    projectId,
    role,
    domainFilter,
    availableDomains,
    columns,
    nodes,
    edges
  }
}

export function addDraftDoc({ project, dir, title, t2, t3, t4, t5, t6, summary }) {
  const id = `DOC-${Date.now()}`
  const isPublicPool = dir === '_公共资料'
  const typeArr = Array.isArray(t2) ? t2 : [t2 || '技术方案']
  const primaryType = typeArr[0] || '技术方案'
  const roleArr =
    Array.isArray(t3) && t3.length > 0
      ? t3
      : DEFAULT_ROLE_BY_TYPE[primaryType] || ['产品', '研发', '测试']
  const domainArr = Array.isArray(t4) && t4.length > 0 ? t4 : ['信息安全']

  const rawSummary = summary?.trim() || ''
  const paragraphs = rawSummary
    ? rawSummary.split(/\n+/).map((p) => p.trim()).filter(Boolean)
    : ['新上传的文档正文内容。']

  const sections = paragraphs.map((p, idx) => ({
    clause: paragraphs.length > 1 ? `§${idx + 1} 文档正文` : '§1 文档正文',
    domain: domainArr[0] || '信息安全',
    text: p
  }))

  const newDoc = {
    id,
    doc_id: id,
    title: title.trim(),
    version: 'v0.1',
    project: isPublicPool ? '_公共资料' : project,
    dir,
    t1: isPublicPool ? ['通用'] : [project],
    t2: typeArr,
    t3: roleArr,
    t4: domainArr,
    t5: t5 || '草稿',
    t6: t6 || '内部',
    owner: '当前登录用户',
    updatedAt: new Date().toISOString().slice(0, 10),
    summary: paragraphs[0] || '新入库文档，确认内容无误后可转为「现行」供下游工作台检索。',
    upstream: [],
    downstream: [],
    sections
  }
  docStore.unshift(newDoc)
  return newDoc
}

// 模拟大模型预读文档并建议目录与 6-Tag
// 对接真实后端时替换为：POST /api/docs/analyze-tags
export async function analyzeDocForTags({ fileName, content = '', project }) {
  const text = `${fileName} ${content}`.toLowerCase()

  let dir = '02_技术方案'
  let t2 = ['技术方案']
  let t6 = '内部'
  let reason = '识别为技术实现类文档，默认归位至 02_技术方案，状态锁定草稿/内部。'

  if (text.includes('faq') || text.includes('对外') || text.includes('合规摘要')) {
    dir = '05_交付对外'
    t2 = text.includes('faq') ? ['对外口径 FAQ'] : ['对外合规与验证摘要']
    t6 = '内部'
    reason = '检测到「FAQ / 对外合规」特征，建议归入 05_交付对外；为保安全，对外可见级别仍默认「内部」，请人工复核后再切为「对外可承诺」。'
  } else if (text.includes('gb') || text.includes('44495') || text.includes('44464') || text.includes('国标') || text.includes('标准')) {
    dir = '_公共资料'
    t2 = ['国家标准']
    reason = '检测到国家/行业标准原文特征，建议归入 _公共资料（全项目通用）。'
  } else if (text.includes('用例') || text.includes('test case') || text.includes('tc-')) {
    dir = '04_测试'
    t2 = ['测试用例']
    reason = '检测到测试用例/预期结果结构，建议归入 04_测试。'
  } else if (text.includes('测试报告') || text.includes('验收报告')) {
    dir = '04_测试'
    t2 = ['测试报告']
    reason = '检测到测试结论与报告特征，建议归入 04_测试。'
  } else if (text.includes('bug') || text.includes('rca') || text.includes('排查') || text.includes('偶发') || text.includes('断连')) {
    dir = '03_研发实现'
    t2 = ['Bug与解决方案']
    reason = '检测到缺陷排查/RCA 根因分析特征，建议归入 03_研发实现。'
  } else if (text.includes('dbc') || text.includes('信号矩阵') || text.includes('报文') || text.includes('接口协议')) {
    dir = '02_技术方案'
    t2 = ['接口定义与信号矩阵']
    reason = '检测到报文 ID / 信号定义特征，建议归入 02_技术方案并标记为接口定义与信号矩阵。'
  } else if (text.includes('prd') || text.includes('需求规格')) {
    dir = '01_产品需求'
    t2 = text.includes('prd') ? ['PRD'] : ['需求规格']
    reason = '检测到产品需求规划特征，建议归入 01_产品需求（已按红线自动屏蔽售前可见）。'
  } else if (text.includes('委外') || text.includes('sor') || text.includes('任务书')) {
    dir = '00_项目来源'
    t2 = ['委外任务书 SOR']
    reason = '检测到项目立项/委外任务书特征，建议归入 00_项目来源。'
  } else if (text.includes('安全') && (text.includes('设计') || text.includes('架构') || text.includes('密钥'))) {
    dir = '02_技术方案'
    t2 = ['信息安全设计', '技术方案']
    reason = '检测到信息安全架构/密钥设计特征，建议归入 02_技术方案。'
  }

  // 推断 T4 功能域
  const t4Set = new Set()
  if (text.includes('ota') || text.includes('升级') || text.includes('刷写') || text.includes('回滚')) t4Set.add('OTA')
  if (text.includes('安全') || text.includes('secoc') || text.includes('密钥') || text.includes('签名') || text.includes('44495') || text.includes('44464')) t4Set.add('信息安全')
  if (text.includes('蓝牙') || text.includes('hfp') || text.includes('电话')) t4Set.add('蓝牙电话')
  if (text.includes('语音') || text.includes('唤醒')) t4Set.add('语音')
  if (text.includes('启动') || text.includes('关机') || text.includes('电源')) t4Set.add('启动关机')
  if (t4Set.size === 0) t4Set.add('信息安全')

  // 按 §5 矩阵合并默认 T3 角色
  const t3Set = new Set()
  for (const typeItem of t2) {
    const roles = DEFAULT_ROLE_BY_TYPE[typeItem] || ['产品', '研发', '测试']
    roles.forEach((r) => t3Set.add(r))
  }

  const cleanContent = content.trim()
  const summary = cleanContent
    ? cleanContent.slice(0, 180) + (cleanContent.length > 180 ? '...' : '')
    : `基于《${fileName}》自动提取的摘要：归属 ${project} / ${dir}，涵盖 ${Array.from(t4Set).join('、')} 功能域。`

  return {
    title: fileName,
    dir,
    t2,
    t3: Array.from(t3Set),
    t4: Array.from(t4Set),
    t5: '草稿',
    t6,
    summary,
    reason
  }
}
