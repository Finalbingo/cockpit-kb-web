// 座舱全流程知识库 Mock 数据集
// 包含：4 角色配置、全局同义词表、DBC 信号矩阵、RK3576M 信息安全 14 件套、公共标准与项目 B 示例

export const ROLES = {
  product: {
    id: 'product',
    name: '产品',
    badge: '产品工作台',
    filterExpr: 'T1 ∈ {当前项目, 通用} AND T3 ∋ 产品 AND T5 ∈ {现行, 即将实施, 待复核}',
    welcome: '当前为产品视角：可检索委外任务书、PRD、场景库、已知限制及公共标准，支持查看版本更替与需求变更传导。',
    chips: [
      { label: '查委外任务书版本', query: '委外任务书 安全需求', domain: '全部' },
      { label: '写 PRD 参考已知限制', query: '已知限制 蓝牙 OTA', domain: '全部' },
      { label: '查 GB 44495 标准条款', query: 'GB 44495 OTA 升级要求', domain: 'OTA' }
    ]
  },
  presales: {
    id: 'presales',
    name: '售前',
    badge: '售前工作台',
    filterExpr: 'T1 ∈ {当前项目, 通用} AND T3 ∋ 售前 AND T6 = 对外可承诺 AND T5 = 现行',
    welcome: '当前为售前视角：系统已强制锁定 T6 = 对外可承诺 且 T5 = 现行。仅展示对外口径 FAQ、合规验证摘要、需求响应矩阵与技术协议；内部研发设计与测试缺陷已物理隔离。',
    chips: [
      { label: '查 GB 44495 合规结论', query: 'GB 44495 合规 验证结论', domain: '全部' },
      { label: '问信息安全设计细节（触发拒答）', query: '信息安全设计细节 密钥存储方案', domain: '信息安全' },
      { label: '查 OTA 对外支持口径', query: '支不支持 OTA 升级签名验签', domain: 'OTA' }
    ]
  },
  rd: {
    id: 'rd',
    name: '研发',
    badge: '研发工作台',
    filterExpr: 'T1 ∈ {当前项目, 通用} AND T3 ∋ 研发 AND T5 ∈ {现行, 即将实施, 待复核}',
    welcome: '当前为研发视角：支持架构/详设检索、环境刷机指南与缺陷排查；输入信号名或报文 ID 将绕过语义切片，直接读取结构化 DBC 信号表。',
    chips: [
      { label: '精确查表：SecOC_MAC', query: 'SecOC_MAC', domain: '信息安全' },
      { label: '精确查表：OTA_AuthStatus', query: 'OTA_AuthStatus', domain: 'OTA' },
      { label: '查已知 Bug 与环境刷机', query: '刷机 环境 已知限制', domain: '全部' }
    ]
  },
  qa: {
    id: 'qa',
    name: '测试',
    badge: '测试工作台',
    filterExpr: 'T1 ∈ {当前项目, 通用} AND T3 ∋ 测试 AND T5 ∈ {现行, 即将实施, 待复核}',
    welcome: '当前为测试视角：支持跨目录召回需求规格、设计规范与测试用例；支持全局同义词（如「网络安全」等价「信息安全」）及 T4 功能域精准收窄。',
    chips: [
      { label: '同义词跨目录：网络安全', query: '网络安全', domain: '全部' },
      { label: '按功能域收窄：OTA 用例', query: '信息安全 OTA 测试用例', domain: 'OTA' },
      { label: '查 44464 标准与需求下发', query: '44464 安全需求', domain: '信息安全' }
    ]
  }
}

export const PROJECTS = [
  {
    id: 'RK3576M座舱域控',
    name: 'RK3576M座舱域控',
    desc: '基于 RK3576M 平台的“一芯多屏”智能座舱域控项目（含信息安全 14 件套 Pilot 闭环）。'
  },
  {
    id: '项目B_XX车型',
    name: '项目B_XX车型',
    desc: 'XX 车型座舱域控项目（用于验证多车型物理隔离与公共标准复用）。'
  }
]

export const DIRECTORIES = [
  '00_项目来源',
  '01_产品需求',
  '02_技术方案',
  '03_研发实现',
  '04_测试',
  '05_交付对外',
  '_公共资料'
]

export const DOMAIN_OPTIONS = ['全部', '信息安全', 'OTA', '蓝牙电话', '语音', '启动关机']

// PRD §4：完整 7 大类 34 个功能域字典
export const ALL_T4_GROUPS = [
  { group: '交互入口', items: ['语音', '触控', '方控', '手势', 'DMS OMS'] },
  { group: '信息娱乐', items: ['媒体收音机', '蓝牙电话', '导航', '应用商店', '投屏'] },
  { group: '车控车设', items: ['空调', '座椅', '灯光', '门窗', '驾驶模式', '能量充电'] },
  { group: '仪表显示', items: ['仪表', 'HUD', '多屏互动', '主题'] },
  { group: '连接账号', items: ['蓝牙WiFi热点', '4G 5G', 'OTA', '账号与云', '手机远控'] },
  { group: '系统底座', items: ['启动关机', '电源管理', '多用户', '多语言', '日志', '诊断DTC'] },
  { group: '安全合规', items: ['信息安全', '功能安全', '隐私', '法规'] }
]

export const ALL_T4_DOMAINS = ALL_T4_GROUPS.flatMap((g) => g.items)

// PRD §5：完整文档类型字典与默认角色映射（矩阵一表两用）
export const DEFAULT_ROLE_BY_TYPE = {
  '委外任务书 SOR': ['产品', '售前', '研发', '测试'],
  '技术协议': ['产品', '售前', '研发', '测试'],
  '需求下发与反馈': ['产品', '售前', '研发', '测试'],
  '需求响应矩阵': ['产品', '售前', '研发', '测试'],
  'PRD': ['产品', '研发', '测试'],
  '需求规格': ['产品', '研发', '测试'],
  '场景库': ['产品', '售前', '测试'],
  '非功能需求': ['产品', '研发', '测试'],
  '需求变更单': ['产品', '售前', '研发', '测试'],
  '技术方案': ['产品', '研发', '测试'],
  '软件架构设计': ['研发', '测试'],
  '硬件架构设计': ['研发', '测试'],
  '详细设计': ['研发', '测试'],
  '接口定义与信号矩阵': ['研发', '测试'],
  '软硬接口契约': ['研发', '测试'],
  '信息安全设计': ['研发', '测试'],
  '供应商评价表': ['产品', '研发', '测试'],
  '模块说明卡': ['研发', '测试'],
  '版本矩阵': ['售前', '研发', '测试'],
  '环境与刷机': ['研发', '测试'],
  '已知限制': ['产品', '研发', '测试'],
  'Bug与解决方案': ['研发', '测试'],
  '测试大纲': ['产品', '研发', '测试'],
  '测试点': ['研发', '测试'],
  '测试用例': ['产品', '研发', '测试'],
  '测试报告': ['产品', '研发', '测试'],
  '验收报告': ['产品', '售前', '测试'],
  '对外口径 FAQ': ['产品', '售前'],
  '对外合规与验证摘要': ['产品', '售前', '测试'],
  'ReleaseNotes': ['产品', '售前', '研发', '测试'],
  '用户手册': ['产品', '售前', '测试'],
  '国家标准': ['产品', '售前', '研发', '测试'],
  '行业标准': ['产品', '售前', '研发', '测试'],
  '测试方法': ['研发', '测试'],
  '公开资料': ['产品', '售前', '研发', '测试']
}

export const ALL_T2_TYPES = Object.keys(DEFAULT_ROLE_BY_TYPE)

// 全局同义词词典（查询改写阶段统一生效，不依赖单文档手工填写）
export const SYNONYM_GROUPS = [
  ['信息安全', '网络安全', 'cybersecurity', 'secoc', '网安'],
  ['ota', '空中升级', '远程升级', 'fota'],
  ['44464', 'gb/t 44464', 'gbt44464'],
  ['44495', 'gb 44495', 'gb44495'],
  ['蓝牙电话', '蓝牙', 'hfp'],
  ['信号矩阵', 'dbc', '报文', '信号']
]

// 结构化 DBC / 信号矩阵表（研发/测试精确查询直读原表，不走语义切片）
export const DBC_SIGNALS = [
  {
    signalName: 'SecOC_MAC',
    msgId: '0x2A1',
    msgName: 'CDC_SecOC_Auth',
    startByte: 2,
    startBit: 16,
    bitLength: 24,
    scaleOffset: '1 / 0 (Hex)',
    description: '座舱域控 CAN FD 报文认证截断 MAC 值，用于关键车控指令防篡改校验',
    project: 'RK3576M座舱域控',
    domain: '信息安全',
    docId: 'RK3576M-SEC-IF-001'
  },
  {
    signalName: 'SecOC_Freshness',
    msgId: '0x2A1',
    msgName: 'CDC_SecOC_Auth',
    startByte: 1,
    startBit: 8,
    bitLength: 8,
    scaleOffset: '1 / 0',
    description: 'SecOC 新鲜度计数器低 8 位（配合网关主计数器防重放攻击）',
    project: 'RK3576M座舱域控',
    domain: '信息安全',
    docId: 'RK3576M-SEC-IF-001'
  },
  {
    signalName: 'OTA_AuthStatus',
    msgId: '0x3B0',
    msgName: 'CDC_OTA_State',
    startByte: 0,
    startBit: 0,
    bitLength: 4,
    scaleOffset: 'Enum: 0=Idle, 1=Verified, 2=Fail',
    description: '座舱 OTA 升级包签名验签状态，验签通过后允许进入刷写准备态',
    project: 'RK3576M座舱域控',
    domain: 'OTA',
    docId: 'RK3576M-SEC-IF-001'
  },
  {
    signalName: 'VehSpd',
    msgId: '0x110',
    msgName: 'ESP_WheelSpeed',
    startByte: 3,
    startBit: 24,
    bitLength: 13,
    scaleOffset: '0.05625 km/h / 0',
    description: '整车车速信号；OTA 静默安装与部分高危设置项需校验 VehSpd == 0',
    project: 'RK3576M座舱域控',
    domain: 'OTA',
    docId: 'RK3576M-IF-SIG-001'
  },
  {
    signalName: 'ProjB_BootStat',
    msgId: '0x402',
    msgName: 'BDC_Power_Info',
    startByte: 0,
    startBit: 0,
    bitLength: 3,
    scaleOffset: 'Enum: 0=Off, 1=Wake, 2=Active',
    description: '项目 B 座舱域控启动状态信号（用于验证项目隔离，不应在 RK3576M 中召回）',
    project: '项目B_XX车型',
    domain: '启动关机',
    docId: 'PROJB-IF-SIG-001'
  }
]

// 文档库初始数据集
export const INITIAL_DOCS = [
  // ================= RK3576M座舱域控 / 00_项目来源 =================
  {
    id: 'RK3576M-SOR-001-v02',
    doc_id: 'RK3576M-SOR-001',
    title: 'RK3576M智能座舱技术委外任务书_v0.2.docx',
    version: 'v0.2',
    project: 'RK3576M座舱域控',
    dir: '00_项目来源',
    t1: ['RK3576M座舱域控'],
    t2: ['委外任务书 SOR'],
    t3: ['产品', '售前', '研发', '测试'],
    t4: ['信息安全', 'OTA', '蓝牙电话', '语音'],
    t5: '现行',
    t6: '内部',
    owner: '王工（产品/系统）',
    updatedAt: '2026-09-25',
    summary: 'RK3576M 智能座舱域控制器技术委外任务书现行版本，明确硬件算力基线、OS 架构、信息安全与 OTA 升级安全总体交付要求。',
    upstream: [],
    downstream: ['RK3576M-SEC-REQ-IN-001', 'RK3576M-44464-IN-001'],
    sections: [
      {
        clause: '§1.1 项目背景与硬件算力基线',
        domain: '启动关机',
        text: '本项目基于 Rockchip RK3576M 车规级座舱域控 SoC 平台，面向主流乘用车提供“一芯多屏”智能座舱解决方案。\n1. 主控芯片：RK3576M（4×A72 + 4×A53 + 6 TOPS NPU），支持车规级 -40℃~85℃ 宽温工作。\n2. 操作系统：Linux Kernel 6.1 + Android 14 座舱底座 + OP-TEE 4.0 安全执行环境。\n3. 显示与外设：支持仪表（1920×720）+ 中控（2560×1440）双屏异显、双路 CAN FD、千兆车载以太网。',
        table: {
          headers: ['子系统', '硬件/软件规格', '交付责任方', '关键验收指标'],
          rows: [
            ['计算平台', 'RK3576M + 12GB LPDDR4X + 128GB UFS', '硬件团队', '冷启动首帧 <= 2.5s'],
            ['安全底座', 'OP-TEE + eFuse HUK + RPMB 安全分区', '基础软件团队', 'Secure Boot 全链路验签'],
            ['网络与升级', 'T-Box 千兆以太网 + A/B 分区 OTA', '系统/车联网团队', '断电续传 + 防回滚']
          ]
        }
      },
      {
        clause: '§3.2 信息安全总体要求',
        domain: '信息安全',
        text: 'RK3576M 座舱域控需满足 GB 44495《汽车整车信息安全技术要求》及 GB/T 44464 核心条款要求：\n1. 启动阶段：开启硬件安全启动（Secure Boot），BL2/BL31/Kernel/Vendor 镜像逐级验证数字签名。\n2. 存储阶段：设备根密钥（HUK）熔断于芯片 eFuse，业务密钥与用户隐私数据经 TEE 派生加密后存放于 RPMB/加密分区。\n3. 通信阶段：座舱域控与车控网关之间的高危 CAN FD 控制报文须启用 SecOC（新鲜度计数器 + 截断 MAC）。'
      },
      {
        clause: '§4.1 OTA 升级安全要求',
        domain: 'OTA',
        text: 'OTA 升级包须采用 ECDSA-P256 非对称数字签名验签与 TLS 1.3 双向认证传输通道。\n刷写前置互锁条件：整车车速信号 VehSpd 必须等于 0 km/h、蓄电池电压 >= 11.8V 且当前处于 P 挡驻车状态；行车期间严禁触发座舱主控刷写或静默重启。'
      },
      {
        clause: '§6.1 交付里程碑与准出准则',
        domain: '信息安全',
        text: '委外开发分为 B1 样件、C1 样件与 SOP 量产三大里程碑；所有安全相关代码须在 C1 阶段完成渗透测试与确认闭环。'
      }
    ]
  },
  {
    id: 'RK3576M-SOR-001-v01',
    doc_id: 'RK3576M-SOR-001',
    title: 'RK3576M智能座舱技术委外任务书_v0.1_0629.docx',
    version: 'v0.1',
    project: 'RK3576M座舱域控',
    dir: '00_项目来源',
    t1: ['RK3576M座舱域控'],
    t2: ['委外任务书 SOR'],
    t3: ['产品', '售前', '研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '被取代',
    t6: '内部',
    owner: '王工（产品/系统）',
    updatedAt: '2026-06-29',
    summary: '早期草拟版本（v0.1_0629），尚未包含 GB/T 44464 与 SecOC 通信要求，已被 v0.2 取代。',
    upstream: [],
    downstream: [],
    sections: [
      {
        clause: '§3.1 历史版本说明',
        domain: '信息安全',
        text: '本文件为 2026 年 6 月底早期立项草拟版（v0.1_0629），仅定义了基础硬件选型与娱乐功能列表，未纳入 9 月份整车厂下发的 44464 安全需求。\n目前已被《RK3576M智能座舱技术委外任务书_v0.2.docx》正式取代，默认工作台检索链路禁止命中。'
      }
    ]
  },
  {
    id: 'RK3576M-TECH-AGR-001',
    doc_id: 'RK3576M-TECH-AGR-001',
    title: 'RK3576M座舱域控技术协议_对外签约版.docx',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '00_项目来源',
    t1: ['RK3576M座舱域控'],
    t2: ['技术协议'],
    t3: ['产品', '售前', '研发', '测试'],
    t4: ['信息安全', 'OTA', '蓝牙电话'],
    t5: '现行',
    t6: '对外可承诺',
    owner: '商务与系统联合签署',
    updatedAt: '2026-09-20',
    summary: 'RK3576M 座舱域控对外签约技术协议，明确交付功能基线、OTA 升级安全承诺及蓝牙互联基础能力边界。',
    upstream: [],
    downstream: [],
    sections: [
      {
        clause: '§5.3 交付与合规承诺',
        domain: 'OTA',
        text: '系统支持车端 OTA 升级包数字签名验证与断点续传，支持单路蓝牙 HFP 免提通话及通讯录同步。',
        table: {
          headers: ['承诺模块', '对外可承诺规格', '交付状态'],
          rows: [
            ['OTA 安全升级', 'ECDSA 签名校验 + A/B 分区防回滚 + 驻车互锁', '已验证闭环'],
            ['蓝牙免提通话', '单路 HFP 通话 + 联系人同步', '已交付基线'],
            ['整车信息安全', '符合 GB 44495 核心技术要求', '已完成确认测试']
          ]
        }
      }
    ]
  },
  {
    id: 'RK3576M-SEC-REQ-IN-001',
    doc_id: 'RK3576M-SEC-REQ-IN-001',
    title: '信息安全通用需求_下发与反馈_20260928.xlsx',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '00_项目来源',
    t1: ['RK3576M座舱域控'],
    t2: ['需求下发与反馈'],
    t3: ['产品', '售前', '研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '内部',
    owner: '客户安全团队 / 产品接口人',
    updatedAt: '2026-09-28',
    summary: '记录整车厂下发的通用信息安全要求清单及我方研发逐条反馈的满足度、实现方案与预计合入版本。',
    upstream: ['RK3576M-SOR-001-v02'],
    downstream: ['RK3576M-SEC-REQ-001'],
    sections: [
      {
        clause: '信息安全通用需求下发与反馈总表',
        domain: '信息安全',
        text: '共接收客户下发通用安全条目 18 项，其中 16 项完全满足，2 项按平台硬件能力做等效方案对齐。',
        table: {
          headers: ['序号', '需求项', '客户要求摘要', '我方反馈结论'],
          rows: [
            ['Row-04', '安全启动', 'Bootloader 与 Kernel 须启用非对称签名验签', '完全满足（RSA-3072）'],
            ['Row-12', '调试接口关闭', '量产状态 ADB / UART 调试端口默认物理熔断或口令锁死，严禁未授权访问', '完全满足（C1 样件已关闭）'],
            ['Row-16', '升级防回滚', '禁止 OTA 降级安装历史版本固件', '完全满足（AVB 2.0 rollback_index）']
          ]
        }
      },
      {
        clause: 'Row-12 调试接口关闭补充说明',
        domain: '信息安全',
        text: '量产状态 ADB / UART 调试端口默认物理熔断或口令锁死，严禁未授权访问；售后维修如需抓取内核崩溃日志，须通过安全诊断认证后限时开启。'
      }
    ]
  },
  {
    id: 'RK3576M-44464-IN-001',
    doc_id: 'RK3576M-44464-IN-001',
    title: '44464安全需求_下发与反馈_20260928.xlsx',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '00_项目来源',
    t1: ['RK3576M座舱域控'],
    t2: ['需求下发与反馈'],
    t3: ['产品', '售前', '研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '内部',
    owner: '李工（信息安全架构）',
    updatedAt: '2026-09-28',
    summary: '对照 GB/T 44464《汽车信息安全通用技术要求》逐条拆解下发的安全需求与我方技术响应矩阵。',
    upstream: ['RK3576M-SOR-001-v02', 'STD-GBT-44464'],
    downstream: ['RK3576M-SEC-REQ-001'],
    sections: [
      {
        clause: '44464-REQ-08 车载网关与域控安全通信',
        domain: '信息安全',
        text: '依据 GB/T 44464 第 6.3 条款，座舱域控与车控网关间涉及车辆控制的 CAN FD 报文需具备抗重放与消息认证机制。',
        table: {
          headers: ['标准条款', '下发需求条目', '实现方案', '响应状态'],
          rows: [
            ['GB/T 44464 §6.1', '软件升级包校验', 'ECDSA-P256 验签 + 摘要核对', '已承接'],
            ['GB/T 44464 §6.3', '总线防重放与认证', '0x2A1 启用 SecOC (24bit MAC + 8bit Freshness)', '已承接']
          ]
        }
      }
    ]
  },

  // ================= RK3576M座舱域控 / 01_产品需求 =================
  {
    id: 'RK3576M-PRD-001',
    doc_id: 'RK3576M-PRD-001',
    title: 'RK3576M座舱多媒体与互联PRD_v1.2.docx',
    version: 'v1.2',
    project: 'RK3576M座舱域控',
    dir: '01_产品需求',
    t1: ['RK3576M座舱域控'],
    t2: ['PRD'],
    t3: ['产品', '研发', '测试'],
    t4: ['蓝牙电话', '语音'],
    t5: '现行',
    t6: '内部',
    owner: '林工（座舱产品经理）',
    updatedAt: '2026-09-26',
    summary: 'RK3576M 座舱多媒体、蓝牙电话与语音交互产品需求文档（含后续迭代规划特性，售前台严格禁止直连）。',
    upstream: ['RK3576M-SOR-001-v02'],
    downstream: [],
    sections: [
      {
        clause: '§2.1 蓝牙电话规划（待开发）',
        domain: '蓝牙电话',
        text: '1. 当前基线：支持单路蓝牙 HFP 免提通话、回音消除及手机通讯录同步。\n2. 规划特性：计划在 Q3 迭代合入双蓝牙通道同时挂载（主驾电话 + 副驾音频），当前版本尚未交付，严禁对外承诺。'
      },
      {
        clause: '§3.2 语音交互可见即可说',
        domain: '语音',
        text: '支持主/副驾双音区声源定位，媒体播放与导航设置界面支持“可见即可说”免唤醒指令。'
      }
    ]
  },
  {
    id: 'RK3576M-SEC-REQ-001',
    doc_id: 'RK3576M-SEC-REQ-001',
    title: '6·车辆信息安全需求规范_V1.0-20260928.docx',
    version: 'V1.0',
    project: 'RK3576M座舱域控',
    dir: '01_产品需求',
    t1: ['RK3576M座舱域控'],
    t2: ['需求规格'],
    t3: ['产品', '研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '内部',
    owner: '李工（信息安全架构）',
    updatedAt: '2026-09-28',
    summary: '汇总整车厂下发需求与 GB/T 44464 合规要求，定义 RK3576M 座舱域控在安全启动、TEE 密钥隔离、SecOC 通信及 OTA 防回滚上的系统级安全需求规范。',
    upstream: ['RK3576M-SEC-REL-001', 'RK3576M-SEC-REQ-IN-001', 'RK3576M-44464-IN-001'],
    downstream: ['RK3576M-SEC-DES-001', 'RK3576M-SEC-TP-VAL', 'RK3576M-SEC-TP-CONF'],
    sections: [
      {
        clause: 'REQ-SEC-001 总体安全域划分',
        domain: '信息安全',
        text: '本规范依据项目委外任务书及整车厂下发《44464安全需求》编制，将 RK3576M 座舱域控划分为 REE（富执行环境）、TEE（可信执行环境）与外部总线边界三大域。\n所有来自车外云端、USB 外设与车内 CAN 总线的输入均视为不可信输入，须在边界处完成校验与隔离。'
      },
      {
        clause: 'REQ-SEC-012 启动与密钥隔离',
        domain: '信息安全',
        text: '座舱域控启动阶段须执行 BL2/BL31/Kernel 逐级签名验签；根密钥与业务密钥须存放于硬件安全区域（RPMB/HSM），禁止明文落盘。\n任何情况下不得通过 ADB、UART 串口或系统日志打印私钥、会话密钥及设备唯一标识明文。',
        table: {
          headers: ['需求编号', '安全域', '控制目标', '验证方式'],
          rows: [
            ['REQ-SEC-012-A', 'Secure Boot', 'BL2/BL31/Kernel 逐级 RSA-3072 验签', '篡改镜像上电实测'],
            ['REQ-SEC-012-B', 'TEE / RPMB', 'HUK 根密钥硬件绑定，业务密钥不出安全区', '安全内存转储审计'],
            ['REQ-SEC-012-C', 'SecOC 通信', '0x2A1 核心报文携带 24bit MAC 与 8bit 新鲜度值', 'CANoe 伪造报文注入'],
            ['REQ-SEC-012-D', '调试口锁定', '量产熔断 JTAG/ADB，UART 仅保留受控错误码', '串口与硬件探针测试']
          ]
        }
      },
      {
        clause: 'REQ-OTA-004 OTA 升级包校验与防回滚',
        domain: 'OTA',
        text: '1. 完整性与真实性：OTA 安装前必须使用内置公钥校验升级包 ECDSA-P256 数字签名。\n2. 防回滚保护：核对升级包头部 security_version 与芯片 eFuse/RPMB 中记录的 rollback_index，严禁低于当前基线版本的降级刷写。\n3. 异常回退：若 A/B 分区切换后连续 3 次启动失败，Bootloader 须自动回切至原可用分区并上报故障码。'
      },
      {
        clause: 'REQ-SEC-019 安全审计日志',
        domain: '信息安全',
        text: '系统须记录验签失败、连续鉴权失败（>=5次）、调试口非法尝试等安全事件，日志需带单调时间戳并支持加密上传至车端安全运营中心（VSOC）。'
      }
    ]
  },

  // ================= RK3576M座舱域控 / 02_技术方案 =================
  {
    id: 'RK3576M-SEC-REL-001',
    doc_id: 'RK3576M-SEC-REL-001',
    title: '1·信息安全相关性识别和总体_20260924.xlsx',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '02_技术方案',
    t1: ['RK3576M座舱域控'],
    t2: ['信息安全设计'],
    t3: ['研发', '测试'],
    t4: ['信息安全'],
    t5: '现行',
    t6: '内部',
    owner: '赵工（安全架构师）',
    updatedAt: '2026-09-24',
    summary: '在项目启动阶段识别 RK3576M 座舱域控的信息安全高风险资产、攻击面与潜在威胁场景，作为安全需求规范的输入基线。',
    upstream: [],
    downstream: ['RK3576M-SEC-REQ-001'],
    sections: [
      {
        clause: '§1 资产识别与风险评级',
        domain: '信息安全',
        text: '识别座舱域控高风险资产包括：车载 T-Box 以太网通信接口、OTA 升级分区、用户隐私数据存储区（通讯录/位置/语音声纹）及 CAN FD 网关通道。',
        table: {
          headers: ['资产编号', '资产名称', '威胁场景（STRIDE）', '风险等级'],
          rows: [
            ['AST-01', 'Bootloader 与系统镜像', '物理篡改 Flash 植入恶意内核（篡改/提权）', '高 (Critical)'],
            ['AST-02', 'OTA 升级通道与固件包', '中间人劫持下发降级或恶意固件（欺骗/篡改）', '高 (Critical)'],
            ['AST-03', 'CAN FD 车控报文', '总线重放攻击或伪造车控指令（篡改/拒绝服务）', '高 (Critical)']
          ]
        }
      }
    ]
  },
  {
    id: 'RK3576M-SEC-IF-001',
    doc_id: 'RK3576M-SEC-IF-001',
    title: '2·车辆信息安全接口协议.xlsx',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '02_技术方案',
    t1: ['RK3576M座舱域控'],
    t2: ['信息安全设计', '接口定义与信号矩阵'],
    t3: ['研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '内部',
    isDbcSource: true,
    upstream: [],
    downstream: ['RK3576M-SEC-DES-001'],
    sections: [
      {
        clause: 'CAN FD SecOC 报文契约',
        domain: '信息安全',
        text: '定义 0x2A1 CDC_SecOC_Auth 报文结构（含 SecOC_Freshness、SecOC_MAC）及通信超时容错策略。'
      },
      {
        clause: 'OTA 状态交互接口',
        domain: 'OTA',
        text: '定义 0x3B0 CDC_OTA_State 报文中的 OTA_AuthStatus 枚举状态及与网关协同的刷写前置条件。'
      }
    ]
  },
  {
    id: 'RK3576M-IF-SIG-001',
    doc_id: 'RK3576M-IF-SIG-001',
    title: 'RK3576M整车CAN信号矩阵_v2.3.dbc',
    version: 'v2.3',
    project: 'RK3576M座舱域控',
    dir: '02_技术方案',
    t1: ['RK3576M座舱域控'],
    t2: ['接口定义与信号矩阵'],
    t3: ['研发', '测试'],
    t4: ['OTA', '启动关机'],
    t5: '现行',
    t6: '内部',
    isDbcSource: true,
    upstream: [],
    downstream: [],
    sections: [
      {
        clause: 'DBC 报文定义 0x110',
        domain: 'OTA',
        text: '包含整车车速信号 VehSpd（起始字节 3，长度 13 bit，分辨率 0.05625 km/h）。精确数值请直接查询 DBC 信号表。'
      }
    ]
  },
  {
    id: 'RK3576M-SEC-DES-001',
    doc_id: 'RK3576M-SEC-DES-001',
    title: '7·车辆信息安全设计规范_中信科智联.docx',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '02_技术方案',
    t1: ['RK3576M座舱域控'],
    t2: ['信息安全设计', '技术方案'],
    t3: ['研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '内部',
    owner: '刘工（中信科智联安全研发）',
    updatedAt: '2026-09-30',
    summary: '详细定义 RK3576M 座舱域控信息安全软件架构、OP-TEE 密钥派生、SecOC 报文认证实现及 A/B 分区 OTA 防回滚机制。',
    upstream: ['RK3576M-SEC-REQ-001', 'RK3576M-SEC-IF-001'],
    downstream: ['RK3576M-SEC-TP-VAL'],
    sections: [
      {
        clause: '§4.1 密码算法选型与密钥体系',
        domain: '信息安全',
        text: '系统全面禁止使用 MD5、SHA-1、DES 及 RSA-1024 等弱密码算法；所有密码运算统一调用 OP-TEE 密码学引擎（mbedTLS / 硬件 Crypto 加解密协处理器）。',
        table: {
          headers: ['用途', '算法规格', '密钥存储位置', '轮换/更新机制'],
          rows: [
            ['Secure Boot 验签', 'RSA-3072 + SHA-256 (PSS)', '公钥 Hash 烧录于 OTP/eFuse', '量产固化不可更改'],
            ['OTA 升级包签名', 'ECDSA-P256 + SHA-256', '验签公钥内置于只读分区', '随安全基线随包轮换'],
            ['SecOC 会话密钥', 'AES-128-CMAC', 'OP-TEE 安全内存 + RPMB 密文', '每上电周期由 HUK + HKDF 派生']
          ]
        }
      },
      {
        clause: '§4.2 TEE 密钥存储与派生架构',
        domain: '信息安全',
        text: '采用 OP-TEE + 硬件 eFuse 绑定设备根密钥（HUK），SecOC 会话密钥通过 HKDF-SHA256 派生后仅驻留安全内存（TA Context），不导出至 REE 侧。\nREE 侧应用仅可通过 GP TEE Client API 传入待认证报文负载，由安全侧计算并返回 24bit 截断 MAC 值。'
      },
      {
        clause: '§6.1 OTA 双分区防回滚设计',
        domain: 'OTA',
        text: '1. 基于 A/B 双分区与 AVB 2.0（Android Verified Boot）实现防回滚校验。\n2. 升级流程：下载器校验 TLS 证书 → OTA 服务校验 ECDSA 签名 → 校验 0x3B0 报文 OTA_AuthStatus == 1 (Verified) → 写入非当前槽位并更新 rollback_index → 校验车速 VehSpd == 0 后提示重启切换。'
      }
    ]
  },

  // ================= RK3576M座舱域控 / 03_研发实现 =================
  {
    id: 'RK3576M-ENV-001',
    doc_id: 'RK3576M-ENV-001',
    title: 'RK3576M开发环境与安全刷机指引.md',
    version: 'v1.4',
    project: 'RK3576M座舱域控',
    dir: '03_研发实现',
    t1: ['RK3576M座舱域控'],
    t2: ['环境与刷机'],
    t3: ['研发', '测试'],
    t4: ['启动关机', '信息安全'],
    t5: '现行',
    t6: '内部',
    owner: '周工（BSP/底层研发）',
    updatedAt: '2026-10-01',
    summary: '规范 RK3576M 工程样机（B1/C1）的开发环境配置、安全镜像签名申请及 USB/Fastboot 刷机步骤。',
    upstream: [],
    downstream: [],
    sections: [
      {
        clause: '§1 开发环境与编译基线',
        domain: '启动关机',
        text: '推荐使用 Ubuntu 22.04 LTS（64GB RAM + 500GB NVMe）；拉取基线代码后需执行 repo sync 并配置内部签名服务器证书环境变量。'
      },
      {
        clause: '§2 工程样机刷机前置条件',
        domain: '启动关机',
        text: '工程样机开启 Secure Boot 后，刷写 boot.img / vendor_boot.img 必须使用测试签名服务器签发临时镜像，本地未签名自编译镜像无法通过 BL2 验签启动。\n刷机命令序列：adb reboot bootloader -> fastboot flash boot_a boot_signed.img -> fastboot reboot。'
      }
    ]
  },
  {
    id: 'RK3576M-LIMIT-001',
    doc_id: 'RK3576M-LIMIT-001',
    title: 'RK3576M已知限制与遗留问题清单.xlsx',
    version: 'v1.1',
    project: 'RK3576M座舱域控',
    dir: '03_研发实现',
    t1: ['RK3576M座舱域控'],
    t2: ['已知限制'],
    t3: ['产品', '研发', '测试'],
    t4: ['蓝牙电话', 'OTA'],
    t5: '现行',
    t6: '内部',
    owner: '孙工（系统集成）',
    updatedAt: '2026-10-04',
    summary: '汇总当前版本（B1-RC3）已确认的跨模块功能限制与临时规避方案，供产品评审与测试排期参考。',
    upstream: [],
    downstream: [],
    sections: [
      {
        clause: 'LIMIT-07 蓝牙通话与 OTA 并发限制',
        domain: '蓝牙电话',
        text: '蓝牙 HFP 通话建立期间执行 OTA 静默重启会强制挂断通话，当前需由 HMI 弹窗提示用户“通话结束后再触发重启”。'
      },
      {
        clause: 'LIMIT-11 连续冷启动后首次语音唤醒延迟',
        domain: '语音',
        text: '低温（-30℃）冷启动后 5 秒内 NPU 声学模型尚未完全加载，首次语音唤醒响应约 1.2s（常温下 <= 400ms）。'
      }
    ]
  },

  // ================= RK3576M座舱域控 / 04_测试 =================
  {
    id: 'RK3576M-SEC-TP-VAL',
    doc_id: 'RK3576M-SEC-TP-VAL',
    title: '附件1_信息安全需求验证测试计划.docx',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '04_测试',
    t1: ['RK3576M座舱域控'],
    t2: ['测试大纲'],
    t3: ['产品', '研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '内部',
    owner: '张工（测试负责人）',
    updatedAt: '2026-10-01',
    summary: '信息安全需求台架验证测试计划，明确测试范围、实验室环境准入及 4 大核心安全模块的验证排期。',
    upstream: ['RK3576M-SEC-REQ-001', 'RK3576M-SEC-DES-001'],
    downstream: ['RK3576M-SEC-TC-VAL'],
    sections: [
      {
        clause: '§2 验证范围与准出条件',
        domain: '信息安全',
        text: '覆盖安全启动、调试端口关闭、SecOC 报文认证及 OTA 升级签名验签四大模块验证。\n准出要求：高危安全用例 100% 通过，无阻塞性漏洞遗留。'
      }
    ]
  },
  {
    id: 'RK3576M-SEC-TC-VAL',
    doc_id: 'RK3576M-SEC-TC-VAL',
    title: '附件2_信息安全需求验证测试用例.xlsx',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '04_测试',
    t1: ['RK3576M座舱域控'],
    t2: ['测试用例'],
    t3: ['产品', '研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '内部',
    owner: '张工（测试负责人）',
    updatedAt: '2026-10-02',
    summary: '依据《信息安全需求规范》与《通用信息安全测试方法论》编写的验证测试用例集，覆盖安全启动、调试接口锁定及 OTA 签名防回滚。',
    upstream: ['RK3576M-SEC-TP-VAL', 'MTD-SEC-001'],
    downstream: ['RK3576M-SEC-TR-VAL'],
    sections: [
      {
        clause: '§1 测试环境与被测基线',
        domain: '信息安全',
        text: '被测硬件：RK3576M C1 工程样机（已熔断 Secure Boot eFuse）；软件基线：CDC_SW_V1.0.20260930；测试工具：CANoe 17 + 串口逻辑分析仪 + OTA 模拟服务端。'
      },
      {
        clause: 'TC-SEC 信息安全核心验证用例集',
        domain: '信息安全',
        text: '覆盖安全启动篡改、调试口锁定、SecOC 伪造报文及 TEE 密钥防导出四大验证项。',
        table: {
          headers: ['用例编号', '前置条件', '操作步骤', '预期结果'],
          rows: [
            ['TC-SEC-005', '已烧录量产公钥并熔断 eFuse', '1. 修改 boot.img 末字节\n2. 刷入并冷启动', 'BL2 报错 0x8004 并停止引导，串口无交互 shell'],
            ['TC-SEC-009', '系统处于正常开机运行态', '1. 连接 USB Type-C 执行 adb devices\n2. 连接 UART 串口敲击回车', 'ADB 无设备枚举；UART 仅输出受控启动码，无登录提示符'],
            ['TC-SEC-014', 'CANoe 挂载至 CAN FD 通道', '发送 0x2A1 报文，故意篡改 SecOC_MAC 末位 1bit', '座舱域控丢弃该控制帧，并累计 SecOC 验签失败计数']
          ]
        }
      },
      {
        clause: 'TC-OTA-012 OTA 伪造签名与降级包拦截',
        domain: 'OTA',
        text: '【OTA】下发旧版本号升级包或篡改 ECDSA 签名，预期结果：OTA_AuthStatus 返回 2 (Fail)，拒绝写入升级分区并上报安全事件。',
        table: {
          headers: ['用例编号', '测试场景', '输入条件', '预期输出'],
          rows: [
            ['TC-OTA-012', '伪造升级包签名', '使用非授权私钥签名 v1.1 升级包并下发', 'OTA_AuthStatus = 2 (Fail)，终止安装并清理缓存'],
            ['TC-OTA-015', '低版本降级攻击', '当前基线 V1.2，下发已签名旧版 V1.0 包', 'AVB rollback_index 校验拒绝，提示版本不兼容']
          ]
        }
      }
    ]
  },
  {
    id: 'RK3576M-SEC-TR-VAL',
    doc_id: 'RK3576M-SEC-TR-VAL',
    title: '附件3_信息安全需求验证测试报告.pdf',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '04_测试',
    t1: ['RK3576M座舱域控'],
    t2: ['测试报告'],
    t3: ['产品', '研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '内部',
    owner: '张工（测试负责人）',
    updatedAt: '2026-10-06',
    summary: 'RK3576M 信息安全需求台架验证测试报告（对应附件2共48条用例），记录各安全域通过率与内部遗留缺陷。',
    upstream: ['RK3576M-SEC-TC-VAL'],
    downstream: [],
    sections: [
      {
        clause: '§1 测试执行概览',
        domain: '信息安全',
        text: '本次验证于 2026-10-03 至 2026-10-05 在信息安全实验室完成，共执行用例 48 条，通过 46 条，不通过 2 条（均属低危日志脱敏问题），整体通过率 95.8%。',
        table: {
          headers: ['测试模块', '用例总数', '通过数', '未通过数', '模块结论'],
          rows: [
            ['安全启动与签名', '12', '12', '0', '通过'],
            ['TEE 与密钥隔离', '10', '10', '0', '通过'],
            ['SecOC 总线认证', '10', '10', '0', '通过'],
            ['OTA 安全升级', '10', '10', '0', '通过'],
            ['安全审计与日志脱敏', '6', '4', '2', '待整改（BUG-SEC-109）']
          ]
        }
      },
      {
        clause: '§4 验证结论与遗留项（内部限阅）',
        domain: '信息安全',
        text: '2 条未通过项关联内部缺陷单号 BUG-SEC-109（蓝牙配对调试日志中偶发打印部分 MAC 地址明文，已指派研发在下个 RC 版本掩码处理，本明细禁止对外暴露）。'
      }
    ]
  },
  {
    id: 'RK3576M-SEC-TP-CONF',
    doc_id: 'RK3576M-SEC-TP-CONF',
    title: '附件4_网络安全需求确认测试计划.docx',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '04_测试',
    t1: ['RK3576M座舱域控'],
    t2: ['测试大纲'],
    t3: ['产品', '研发', '测试'],
    t4: ['信息安全'],
    t5: '现行',
    t6: '内部',
    owner: '张工（测试负责人）',
    updatedAt: '2026-10-03',
    summary: '面向整车厂验收的实车级网络安全确认测试计划，验证整车环境下的总线安全与 OTA 互锁策略。',
    upstream: ['RK3576M-SEC-REQ-001'],
    downstream: ['RK3576M-SEC-TC-CONF'],
    sections: [
      {
        clause: '§1 确认测试目标与实车环境',
        domain: '信息安全',
        text: '在实车网络拓扑环境下（接入真实 T-Box 与中央网关），对座舱域控执行渗透测试与强标合规确认。'
      }
    ]
  },
  {
    id: 'RK3576M-SEC-TC-CONF',
    doc_id: 'RK3576M-SEC-TC-CONF',
    title: '附件5_网络安全需求确认测试用例.xlsx',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '04_测试',
    t1: ['RK3576M座舱域控'],
    t2: ['测试用例'],
    t3: ['产品', '研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '内部',
    owner: '张工（测试负责人）',
    updatedAt: '2026-10-04',
    summary: '面向实车验收的网络安全确认测试用例集，重点验证行车状态 OTA 互锁及真实网关通信安全。',
    upstream: ['RK3576M-SEC-TP-CONF', 'MTD-SEC-001'],
    downstream: ['RK3576M-SEC-TR-CONF'],
    sections: [
      {
        clause: 'TC-CONF-OTA-03 实车行车状态 OTA 刷写互锁',
        domain: 'OTA',
        text: '【OTA】模拟车速 VehSpd = 20 km/h 时触发 OTA 安装请求，预期结果：座舱域控拦截刷写流程并提示驻车后重试。',
        table: {
          headers: ['用例编号', '测试场景', '车速/挡位输入', '预期结果'],
          rows: [
            ['TC-CONF-OTA-03', '行车中触发安装', 'VehSpd = 20 km/h，D 挡', '拒绝重启刷写，HMI 提示「请驻车并挂入 P 挡后升级」'],
            ['TC-CONF-OTA-04', '驻车低电压拦截', 'VehSpd = 0，蓄电池 10.5V', '拒绝进入刷写态并上报电量不足错误码']
          ]
        }
      }
    ]
  },
  {
    id: 'RK3576M-SEC-TR-CONF',
    doc_id: 'RK3576M-SEC-TR-CONF',
    title: '附件6_网络安全需求确认测试报告.pdf',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '04_测试',
    t1: ['RK3576M座舱域控'],
    t2: ['测试报告'],
    t3: ['产品', '研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '内部',
    owner: '张工（测试负责人）',
    updatedAt: '2026-10-07',
    summary: '实车网络安全确认测试报告，证明 RK3576M 座舱域控满足委外任务书及强标确认要求。',
    upstream: ['RK3576M-SEC-TC-CONF'],
    downstream: [],
    sections: [
      {
        clause: '§3 确认结论',
        domain: '信息安全',
        text: '整车网络安全确认测试核心项均已实车闭环（含实车行车 OTA 互锁、网关 SecOC 联合认证与整车渗透扫描）。\n对外引用结论请使用《05_交付对外 / RK3576M座舱_对外合规与验证摘要.md》。'
      }
    ]
  },

  // ================= RK3576M座舱域控 / 05_交付对外 =================
  {
    id: 'RK3576M-EXT-SUM-001',
    doc_id: 'RK3576M-EXT-SUM-001',
    title: 'RK3576M座舱_对外合规与验证摘要.md',
    version: 'v1.0',
    project: 'RK3576M座舱域控',
    dir: '05_交付对外',
    t1: ['RK3576M座舱域控'],
    t2: ['对外合规与验证摘要'],
    t3: ['产品', '售前', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '对外可承诺',
    owner: '陈工（交付/合规）',
    updatedAt: '2026-10-08',
    summary: '经测试与产品联合确认的可对外合规口径摘要，用于售前应答与客户招投标技术澄清，不包含任何内部缺陷明细与实现细节。',
    upstream: ['RK3576M-SEC-TR-CONF'],
    downstream: [],
    sections: [
      {
        clause: '合规摘要 #1 GB 44495 核心条款验证结论',
        domain: '信息安全',
        text: 'RK3576M 智能座舱域控已完成 GB 44495《汽车整车信息安全技术要求》及 GB/T 44464 关键控制项实车确认测试，核心安全能力均已闭环，可用于售前投标及客户技术澄清。',
        table: {
          headers: ['合规维度', '对应标准条款', '对外可承诺结论', '支撑证据'],
          rows: [
            ['硬件安全启动', 'GB 44495 §5.1', '已验证通过（支持逐级非对称签名校验）', '附件6 确认报告'],
            ['密钥安全存储', 'GB 44495 §5.2', '已验证通过（基于硬件 TEE 隔离保护）', '附件6 确认报告'],
            ['总线防重放认证', 'GB/T 44464 §6.3', '已验证通过（关键控制报文启用认证机制）', '附件6 确认报告'],
            ['OTA 升级安全', 'GB 44495 §5.3.2', '已验证通过（支持签名验签、防回滚与驻车互锁）', '附件6 确认报告']
          ]
        }
      },
      {
        clause: '合规摘要 #2 OTA 安全对外承诺边界',
        domain: 'OTA',
        text: '对外可明确承诺支持升级包数字签名校验、防版本降级回滚以及行车状态拦截；具体加密算法参数与内部分区表结构不在标准对外披露范围内，如客户有定制审计需求须签署 NDA 后由产品团队评估提供。'
      }
    ]
  },
  {
    id: 'RK3576M-EXT-FAQ-001',
    doc_id: 'RK3576M-EXT-FAQ-001',
    title: 'RK3576M座舱_售前对外口径FAQ.md',
    version: 'v1.1',
    project: 'RK3576M座舱域控',
    dir: '05_交付对外',
    t1: ['RK3576M座舱域控'],
    t2: ['对外口径 FAQ'],
    t3: ['产品', '售前'],
    t4: ['信息安全', 'OTA', '蓝牙电话'],
    t5: '现行',
    t6: '对外可承诺',
    owner: '售前与产品联合维护',
    updatedAt: '2026-10-09',
    summary: '面向客户招投标与售前技术交流的标准对外问答口径，严格限定于当前基线已交付且可承诺的功能范围。',
    upstream: [],
    downstream: [],
    sections: [
      {
        clause: 'Q1：座舱 OTA 是否支持防篡改与安全校验？',
        domain: 'OTA',
        text: '支持。升级包采用标准非对称数字签名验签及防回滚保护机制，校验通过后方可执行安装；同时具备非驻车状态拦截与断电自动回切保护。'
      },
      {
        clause: 'Q2：当前是否支持蓝牙电话基础功能？',
        domain: '蓝牙电话',
        text: '支持单路蓝牙 HFP 免提通话、来电提醒及手机通讯录同步（注：多通道双蓝牙并发不在当前对外承诺基线内，如客户需要可单列定制需求评估）。'
      },
      {
        clause: 'Q3：座舱域控是否满足 GB 44495 信息安全强标要求？',
        domain: '信息安全',
        text: '满足。RK3576M 座舱平台在安全启动、密钥隔离存储、调试接口锁定及 OTA 安全升级方面均已完成对应条款的实车确认验证。'
      }
    ]
  },

  // ================= _公共资料 (T1 = 通用) =================
  {
    id: 'STD-GB-44495',
    doc_id: 'STD-GB-44495',
    title: 'GB 44495-2024 汽车整车信息安全技术要求（原文）.pdf',
    version: '2024版',
    project: '_公共资料',
    dir: '_公共资料',
    t1: ['通用'],
    t2: ['国家标准'],
    t3: ['产品', '售前', '研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '对外可承诺',
    upstream: [],
    downstream: [],
    owner: '国家标准原文归档',
    updatedAt: '2024-08-23',
    summary: '国家强制性标准原文归档。规定了汽车整车信息安全管理体系及车辆外部连接、通信、软件升级等核心技术要求。',
    upstream: [],
    downstream: [],
    sections: [
      {
        clause: '条款 1 适用范围',
        domain: '信息安全',
        text: '本文件规定了汽车信息安全管理体系要求和车辆信息安全技术要求及试验方法，适用于 M 类、N 类及至少装有一个电子控制单元的 O 类车辆。'
      },
      {
        clause: '条款 5.3.2 安全更新与升级包校验',
        domain: 'OTA',
        text: '车辆应具备对软件升级包真实性与完整性的校验能力，防止未经授权的软件被安装或回滚至已知存在漏洞的旧版本；当校验失败时应拒绝执行更新并留存记录。'
      },
      {
        clause: '条款 5.4.1 调试接口与访问控制',
        domain: '信息安全',
        text: '量产车辆应关闭或严格限制非必要的物理及逻辑调试端口（如 JTAG、UART、ADB），防止未授权人员通过调试接口读取敏感数据或注入恶意代码。'
      }
    ]
  },
  {
    id: 'STD-GBT-44464',
    doc_id: 'STD-GBT-44464',
    title: 'GB/T 44464 汽车信息安全通用技术要求（原文）.pdf',
    version: '现行版',
    project: '_公共资料',
    dir: '_公共资料',
    t1: ['通用'],
    t2: ['国家标准'],
    t3: ['产品', '售前', '研发', '测试'],
    t4: ['信息安全'],
    t5: '现行',
    t6: '对外可承诺',
    owner: '国家标准原文归档',
    updatedAt: '2024-09-01',
    summary: '推荐性国家标准原文归档，规定汽车信息安全通用技术要求，重点涵盖车内总线通信与软件升级安全。',
    upstream: [],
    downstream: ['RK3576M-44464-IN-001'],
    sections: [
      {
        clause: '条款 6.1 软件升级安全通用要求',
        domain: 'OTA',
        text: '汽车电子控制单元在接收和安装远程或本地软件升级包时，应验证升级包来源合法性与数据完整性，防止恶意篡改或非法降级。'
      },
      {
        clause: '条款 6.3 车内总线通信安全',
        domain: '信息安全',
        text: '车内关键控制域通信应采取消息认证与防重放措施，确保总线报文来源可信与内容完整。'
      }
    ]
  },
  {
    id: 'MTD-SEC-001',
    doc_id: 'MTD-SEC-001',
    title: '座舱域控通用信息安全测试方法论.md',
    version: 'v2.0',
    project: '_公共资料',
    dir: '_公共资料',
    t1: ['通用'],
    t2: ['测试方法'],
    t3: ['研发', '测试'],
    t4: ['信息安全', 'OTA'],
    t5: '现行',
    t6: '内部',
    owner: '测试架构组',
    updatedAt: '2026-09-10',
    summary: '沉淀座舱域控安全启动、签名验签与总线认证的通用测试方法论，作为各车型项目编写测试用例的公共依据。',
    upstream: [],
    downstream: ['RK3576M-SEC-TC-VAL', 'RK3576M-SEC-TC-CONF'],
    sections: [
      {
        clause: '§3.1 篡改注入与模糊测试方法',
        domain: '信息安全',
        text: '针对签名验签类需求，需构造“单字节篡改”“证书过期”“降级版本号”三类负向用例进行边界验证；同时需结合硬件断电复位验证异常恢复能力。'
      },
      {
        clause: '§3.2 总线重放与 MAC 伪造测试方法',
        domain: '信息安全',
        text: '使用 CANoe 录制有效 SecOC 报文后在 5 个周期后原样回放，验证接收端是否因新鲜度计数器过期而正确丢弃报文。'
      }
    ]
  },

  // ================= 项目B_XX车型 示例（用于验证跨项目物理隔离） =================
  {
    id: 'PROJB-SOR-001',
    doc_id: 'PROJB-SOR-001',
    title: '项目B_XX车型座舱委外任务书_v1.0.docx',
    version: 'v1.0',
    project: '项目B_XX车型',
    dir: '00_项目来源',
    t1: ['项目B_XX车型'],
    t2: ['委外任务书 SOR'],
    t3: ['产品', '售前', '研发', '测试'],
    t4: ['启动关机', '语音'],
    t5: '现行',
    t6: '内部',
    owner: '王工（产品/系统）',
    updatedAt: '2026-09-25',
    summary: 'RK3576M 智能座舱域控制器技术委外任务书现行版本，明确硬件算力基线、OS 架构、信息安全与 OTA 升级安全总体交付要求。',
    upstream: [],
    downstream: [],
    sections: [
      {
        clause: '§2.1 项目B 语音唤醒要求',
        domain: '语音',
        text: '项目 B 车型要求四音区免唤醒识别响应时间 <= 400ms，与 RK3576M 硬件配置独立。'
      }
    ]
  },
  {
    id: 'PROJB-EXT-FAQ-001',
    doc_id: 'PROJB-EXT-FAQ-001',
    title: '项目B_XX车型_售前对外口径FAQ.md',
    version: 'v1.0',
    project: '项目B_XX车型',
    dir: '05_交付对外',
    t1: ['项目B_XX车型'],
    t2: ['对外口径 FAQ'],
    t3: ['产品', '售前'],
    t4: ['语音'],
    t5: '现行',
    t6: '对外可承诺',
    upstream: [],
    downstream: [],
    sections: [
      {
        clause: 'Q1：项目 B 是否支持四音区语音交互？',
        domain: '语音',
        text: '项目 B 支持四音区声源定位及本地免唤醒指令。'
      }
    ]
  }
]
