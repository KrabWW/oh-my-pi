# oh-my-pi

> **π 的无限不循环，正如工程师探索代码世界的无限可能。**
>
> oh-my-pi 是一个面向工程师的 AI Agent 定制框架，基于 [pi-coding-agent](https://pi.dev/) 底座构建，融合分层长期记忆、代码知识图谱与 MCP 工具生态，打造真正懂你、记得住、干得好的专属编程助手。

---

## 为什么叫 oh-my-pi？

pi（π）是一个无限不循环小数——它不会重复自己，却遵循着确定的数学规律。

这正是我们希望这个 Agent 具备的品质：
- **不重复造轮子**（记得你写过的每一行可复用代码）
- **不循环踩坑**（记住每次对接踩过的坑）
- **却永远保持探索**（面对新需求，能像 π 一样无限展开创造力）

---

## 项目愿景

让 AI Agent 从一个"聊天工具"进化为工程师的**第二大脑**：

| 传统 AI 助手 | oh-my-pi |
|-------------|---------|
| 聊完就忘 | 记住你的技术栈、编码风格、项目规范 |
| 每次从头解释背景 | 自动召回相关代码片段、接口文档、踩坑记录 |
| 单轮对话 | 长任务 tree-structured 分支回溯 |
| 通用建议 | 基于你的实际代码库给出精准建议 |
| 被动回答 | 主动拆分为 Task Graph，按依赖拓扑执行 |

---

## 核心架构

```
┌─────────────────────────────────────────────────────────────────────┐
│                         oh-my-pi (定制层)                            │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌────────────┐ │
│  │  code-skill  │ │  arch-skill  │ │   db-skill   │ │ task-skill │ │
│  │  写/重构/注释 │ │  画架构图    │ │ 表结构/ER图  │ │ 任务拆分   │ │
│  └──────────────┘ └──────────────┘ └──────────────┘ └────────────┘ │
│  ┌──────────────┐ ┌──────────────────────────────────────────────┐ │
│  │ memory-skill │ │          integration-skill                    │ │
│  │  偏好/经验   │ │  SSO/数仓/OSS/定时器/单点登录 对接沉淀        │ │
│  └──────────────┘ └──────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────┤
│                     pi-coding-agent (底座)                           │
│     读写文件 / bash / 15+ 模型 / tree session / RPC / SDK           │
├─────────────────────────────────────────────────────────────────────┤
│                        MCP 工具生态                                   │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌──────────────────┐ │
│  │snippets-mcp│ │qdrant-mcp  │ │ mem0-mcp   │ │ code-graph-tool  │ │
│  │ 代码片段库 │ │ 语义搜索   │ │ 偏好记忆   │ │ 代码知识图谱     │ │
│  └────────────┘ └────────────┘ └────────────┘ └──────────────────┘ │
├─────────────────────────────────────────────────────────────────────┤
│              TencentDB Agent Memory (分层长期记忆)                    │
│              L3画像 → L2场景 → L1原子 → L0日志                       │
└─────────────────────────────────────────────────────────────────────┘
```

### 技术选型说明

| 组件 | 选型 | 理由 |
|------|------|------|
| Agent 底座 | [pi-coding-agent](https://pi.dev/) | 极简可扩展、Skills 系统、Tree Session、MIT 协议 |
| 长期记忆 | [TencentDB-Agent-Memory](https://github.com/Tencent/TencentDB-Agent-Memory) | 四层记忆金字塔、本地运行、零外部 API、中文原生 |
| 代码语义检索 | mcp-server-qdrant + snippets-mcp | 语义+关键词混合搜索、可自建索引 |
| 代码偏好 | Mem0 MCP Server | 记住编码风格、项目约定 |
| 代码图谱 | 待定 (GraphRAG / understand-anything / 自研) | 模块依赖、调用链、接口契约的图谱化 |
| 语言/运行时 | TypeScript / Bun | pi-agent 原生栈 |

---

## 核心能力矩阵

### 1. 代码工程（code-skill）
- ✅ 按你的风格写代码（记忆 L3 画像）
- ✅ 重构时先召回相关文件和影响面分析
- ✅ 自动补全 JSDoc / 中文注释
- ✅ 代码审查：对照你沉淀的最佳实践 checklist

### 2. 架构可视化（arch-skill）
- ✅ 读取代码 → 生成 PlantUML / Mermaid / D2 架构图
- ✅ 增量更新：代码变更后自动重绘受影响部分
- ✅ 多层级视图：系统架构 → 服务架构 → 模块架构

### 3. 数据资产（db-skill）
- ✅ 解析 SQL DDL / 连接数据库 → 生成 ER 图
- ✅ 表结构变更追踪 + 影响面分析
- ✅ 数据字典自动维护（表 → 字段 → 业务含义）

### 4. 任务编排（task-skill）
- ✅ 自然语言需求 → Task DAG 拆解
- ✅ 按拓扑序自动调度执行
- ✅ 子任务可分支、可回滚、可并行
- ✅ 验收标准自动生成 + 执行验证

### 5. 对接沉淀（integration-skill）
- ✅ SSO / OAuth2 / JWT 对接流程标准化
- ✅ 数仓接入（埋点、ETL、调度）
- ✅ OSS / CDN / 定时器 / 消息队列 对接模板
- ✅ 每次对接后自动沉淀"踩坑记录"到 L2 场景记忆

### 6. 接口与组件分析（api-comp-skill）
- ✅ OpenAPI/Swagger → 自动生成调用 SDK + 类型定义
- ✅ 前端组件扫描 → Props 接口提取 + 使用场景分析
- ✅ 接口变更自动检测 + 调用方影响分析

---

## 快速开始

> ⚠️ 项目处于早期阶段，以下安装方式可能随时变化

### 前置要求
- Node.js >= 22.16.0
- Bun >= 1.0
- Git

### 安装 oh-my-pi

```bash
# 克隆仓库
git clone https://github.com/KrabWW/oh-my-pi.git
cd oh-my-pi

# 安装依赖
bun install

# 配置环境变量
cp .env.example .env
# 编辑 .env，填入你的 API Key 和模型配置

# 初始化记忆层
bun run memory:init

# 启动交互式会话
bun run dev
```

### 接入 MCP 工具

```bash
# 安装代码片段管理 MCP
bun run mcp:add snippets

# 安装语义搜索 MCP
bun run mcp:add qdrant

# 安装偏好记忆 MCP
bun run mcp:add mem0
```

---

## 路线图 (Roadmap)

详见 [ROADMAP.md](./ROADMAP.md)

### Phase 1：底座搭建（进行中）
- [ ] pi-coding-agent 二次封装
- [ ] 核心 Skill 框架（SKILL.md 加载器）
- [ ] 基础 CLI 交互界面

### Phase 2：记忆接入
- [ ] TencentDB Agent Memory 集成
- [ ] L3 用户画像自动学习
- [ ] L2 场景记忆沉淀机制

### Phase 3：MCP 生态
- [ ] 代码片段语义检索
- [ ] 项目代码库向量化索引
- [ ] 编码偏好持久化

### Phase 4：知识图谱
- [ ] 代码库依赖图生成
- [ ] 接口契约图谱化
- [ ] 跨文件调用链分析

### Phase 5：任务编排
- [ ] Task DAG 自动生成
- [ ] 子任务调度执行引擎
- [ ] 验收标准自动验证

### Phase 6：生态完善
- [ ] Web UI（会话管理、记忆可视化）
- [ ] VS Code 插件
- [ ] 多项目管理

---

## 文档导航

| 文档 | 说明 |
|------|------|
| [docs/architecture.md](./docs/architecture.md) | 详细架构设计 |
| [docs/skills/code-skill.md](./docs/skills/code-skill.md) | 代码工程 Skill 设计 |
| [docs/skills/arch-skill.md](./docs/skills/arch-skill.md) | 架构可视化 Skill 设计 |
| [docs/skills/db-skill.md](./docs/skills/db-skill.md) | 数据资产 Skill 设计 |
| [docs/skills/task-skill.md](./docs/skills/task-skill.md) | 任务编排 Skill 设计 |
| [docs/skills/integration-skill.md](./docs/skills/integration-skill.md) | 对接沉淀 Skill 设计 |

---

## 贡献指南

欢迎 PR 和 Issue！无论是新 Skill、Bug 修复还是文档改进。

1. Fork 本仓库
2. 创建分支 (`git checkout -b feat/xxx`)
3. 提交更改 (`git commit -am 'feat: add xxx'`)
4. 推送分支 (`git push origin feat/xxx`)
5. 创建 Pull Request

---

## 致谢

- [pi-coding-agent](https://pi.dev/) — 极简而强大的 Agent 底座
- [TencentDB-Agent-Memory](https://github.com/Tencent/TencentDB-Agent-Memory) — 分层长期记忆引擎
- [Model Context Protocol](https://modelcontextprotocol.io/) — AI 工具标准化协议

---

## License

MIT © [oh-my-pi](https://github.com/KrabWW/oh-my-pi)
