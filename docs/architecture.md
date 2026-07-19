# 详细架构设计

> 本文档描述 oh-my-pi 的技术架构、组件交互和数据流。

---

## 1. 总体架构

```
┌─────────────────────────────────────────────────────────────────────┐
│                         用户交互层                                   │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────────────────────┐ │
│  │  CLI 终端    │ │  Web UI      │ │  VS Code 插件 (Phase 6)      │ │
│  │  (v1)        │ │  (v2)        │ │                              │ │
│  └──────────────┘ └──────────────┘ └──────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────┤
│                         oh-my-pi 核心层                              │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────────────────────┐ │
│  │ 会话管理器   │ │ Skill 调度器 │ │ 任务编排引擎 (Phase 5)       │ │
│  │ Session Mgr  │ │ Skill Loader │ │ Task Orchestrator            │ │
│  └──────────────┘ └──────────────┘ └──────────────────────────────┘ │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────────────────────┐ │
│  │ 记忆管理器   │ │ MCP 工具管理 │ │ 代码图谱引擎 (Phase 4)       │ │
│  │ Memory Mgr   │ │ MCP Manager  │ │ Code Graph Engine            │ │
│  └──────────────┘ └──────────────┘ └──────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────┤
│                         pi-coding-agent 底座                         │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────────────────────┐ │
│  │ Agent 会话   │ │ 工具执行器   │ │ 模型路由器 (15+ Provider)    │ │
│  │ AgentSession │ │ Tool Exec    │ │ Model Router                 │ │
│  └──────────────┘ └──────────────┘ └──────────────────────────────┘ │
│  ┌──────────────┐ ┌──────────────┐                                  │
│  │ Tree History │ │ RPC / SDK    │                                  │
│  │ 树状会话历史 │ │ 接口         │                                  │
│  └──────────────┘ └──────────────┘                                  │
├─────────────────────────────────────────────────────────────────────┤
│                        外部集成层                                    │
│  ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────────┐ │
│  │ TencentDB Agent  │ │ MCP Servers      │ │ 代码库 (Git)        │ │
│  │ Memory (本地)    │ │ (snippets/       │ │ (待索引/已索引)      │ │
│  │                  │ │  qdrant/mem0)    │ │                      │ │
│  └──────────────────┘ └──────────────────┘ └──────────────────────┘ │
│  ┌──────────────────┐ ┌──────────────────┐                         │
│  │ 数据库 (可选)     │ │ 图数据库 (可选)   │                         │
│  │ SQLite/PostgreSQL│ │ Neo4j / DGraph   │                         │
│  └──────────────────┘ └──────────────────┘                         │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. 核心组件说明

### 2.1 会话管理器 (Session Manager)

- 封装 pi-coding-agent 的 `AgentSession`
- 维护 tree-structured session history
- 支持分支、回退、书签（bookmark）
- 会话文件持久化到 `~/.oh-my-pi/sessions/`

### 2.2 Skill 调度器 (Skill Loader)

- 自动扫描 `skills/` 目录和 `~/.oh-my-pi/skills/` 目录
- 加载 `SKILL.md` 文件，解析 metadata 和 prompt template
- 按 Skill 类型注册为 Agent 的工具或系统提示
- 支持热重载（`/reload`）

**Skill 目录结构示例：**

```
skills/
├── code/
│   ├── SKILL.md              # Skill 定义（名称、描述、能力、模板）
│   ├── templates/
│   │   ├── refactor.md       # 重构模板
│   │   ├── comment.md        # 注释模板
│   │   └── review.md         # 代码审查模板
│   └── rules/
│       └── best-practices.md # 最佳实践规则
├── arch/
│   ├── SKILL.md
│   └── templates/
│       ├── system-diagram.md
│       └── data-flow.md
└── db/
    ├── SKILL.md
    └── templates/
        ├── er-diagram.md
        └── schema-diff.md
```

### 2.3 记忆管理器 (Memory Manager)

- 封装 TencentDB Agent Memory 的 API
- 提供统一的记忆读写接口（隐藏四层细节）
- 自动在会话关键节点触发记忆沉淀（L1→L2→L3）

**记忆接口设计：**

```typescript
interface MemoryManager {
  // 记录一次原始交互（L0）
  logRaw(sessionId: string, entry: LogEntry): Promise<void>;
  
  // 提取原子记忆（L1）
  extractAtoms(sessionId: string): Promise<Atom[]>;
  
  // 聚类场景记忆（L2）
  buildScenario(sessionId: string, scenarioId: string): Promise<Scenario>;
  
  // 更新用户画像（L3）
  updatePersona(userId: string, delta: PersonaDelta): Promise<Persona>;
  
  // 检索记忆（自顶向下）
  recall(query: string, context: Context): Promise<MemoryRecallResult>;
}
```

### 2.4 MCP 工具管理器 (MCP Manager)

- 管理所有 MCP Server 的生命周期（启动、连接、关闭）
- 统一将 MCP tools 暴露给 pi-agent
- 支持动态添加/移除 MCP Server

```typescript
interface MCPManager {
  addServer(name: string, config: MCPConfig): Promise<void>;
  removeServer(name: string): Promise<void>;
  listTools(): Promise<MCPTool[]>;
  callTool(name: string, params: object): Promise<ToolResult>;
}
```

### 2.5 代码图谱引擎 (Code Graph Engine) — Phase 4

- 静态分析代码库（AST 解析）
- 构建模块依赖图、函数调用图、接口契约图
- 存储到图数据库或内存图结构
- 提供查询接口（影响分析、路径查找）

```typescript
interface CodeGraphEngine {
  // 索引代码库
  index(repoPath: string): Promise<GraphIndex>;
  
  // 查询影响面
  impactAnalysis(file: string, line: number): Promise<ImpactResult>;
  
  // 查找调用链
  callChain(from: string, to: string): Promise<CallChainResult>;
  
  // 导出可视化
  export(format: 'mermaid' | 'd2' | 'graphviz'): Promise<string>;
}
```

### 2.6 任务编排引擎 (Task Orchestrator) — Phase 5

- 自然语言 → Task DAG 解析
- 拓扑排序调度
- 子任务执行监控
- 回滚/重试机制

```typescript
interface TaskOrchestrator {
  // 分解任务
  decompose(goal: string, context: Context): Promise<TaskDAG>;
  
  // 执行 DAG
  execute(dag: TaskDAG): Promise<ExecutionResult>;
  
  // 回滚到指定节点
  rollback(nodeId: string): Promise<void>;
  
  // 获取执行状态
  status(): Promise<ExecutionStatus>;
}
```

---

## 3. 数据流

### 3.1 单次会话的数据流

```
用户输入
  │
  ▼
┌─────────────┐
│ 记忆检索    │ ←── L3画像（用户偏好）
│ (recall)    │ ←── L2场景（相关经验）
└─────────────┘
  │
  ▼
┌─────────────┐
│ MCP 工具    │ ←── qdrant（语义搜索相关代码）
│ 预处理      │ ←── snippets（召回可复用片段）
└─────────────┘
  │
  ▼
┌─────────────┐
│ pi-agent    │ ←── 模型推理 + 工具执行
│ 执行循环    │
└─────────────┘
  │
  ▼
┌─────────────┐
│ 输出给用户   │
└─────────────┘
  │
  ▼
┌─────────────┐
│ 记忆沉淀    │ ──→ L0 原始日志
│ (store)     │ ──→ L1 原子提取（异步）
└─────────────┘
```

### 3.2 长任务编排的数据流

```
用户输入："帮我搭建用户登录模块"
  │
  ▼
┌─────────────┐
│ Task DAG    │ 1. 生成数据库表（users, sessions）
│ 生成器      │ 2. 生成 API 接口（/login, /register, /logout）
│             │ 3. 生成前端页面（登录/注册/找回密码）
│             │ 4. 生成 JWT 工具函数
│             │ 5. 编写单元测试
│             │ 6. 接入 SSO（可选）
└─────────────┘
  │
  ▼
┌─────────────┐
│ 拓扑排序     │ 确定执行顺序：1 → 4 → 2 → 3 → 5
└─────────────┘
  │
  ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ 逐个执行    │ ──→ │ 执行工具    │ ──→ │ 验证结果    │
│ 子任务      │     │ (pi-agent)  │     │ (测试/lint) │
└─────────────┘     └─────────────┘     └─────────────┘
  │
  ▼
┌─────────────┐
│ 结果汇总    │
│ + L2 沉淀   │ ──→ "登录模块对接经验" 场景记忆
└─────────────┘
```

---

## 4. 技术选型细节

### 4.1 运行时
- **Bun**（pi-agent 原生要求，性能优于 Node.js）
- 备选：Deno（如果未来需要更严格的沙箱）

### 4.2 存储
| 数据 | 存储方式 | 理由 |
|------|---------|------|
| 会话历史 | 本地 JSON 文件 | pi-agent 原生支持，可版本化 |
| 四层记忆 | TencentDB Agent Memory（本地文件） | 完全本地，零外部依赖 |
| 代码向量 | Qdrant / sqlite-vec | 轻量，可本地 |
| 代码片段 | JSON 文件（snippets-mcp） | 简单，可版本化 |
| 代码图谱 | 内存图 + 可选 Neo4j | 查询灵活 |
| 用户配置 | YAML / JSON | 人类可读 |

### 4.3 模型路由
- 默认：用户通过环境变量配置主模型
- 支持：Claude、OpenAI、Gemini、Groq、Ollama（本地）等
- 未来：按任务类型自动选择模型（coding → Claude，长文本 → Gemini）

---

## 5. 扩展点

oh-my-pi 设计为可扩展框架，以下位置均可自定义：

1. **Skill 扩展**：在 `skills/` 目录添加 `SKILL.md` 即可
2. **MCP 扩展**：通过 `mcp add` 动态接入任意 MCP Server
3. **模型扩展**：通过 `models.json` 添加自定义 Provider
4. **记忆扩展**：替换 MemoryManager 实现为其他记忆后端
5. **UI 扩展**：RPC 模式允许任意前端接入

---

## 6. 安全考量

- **沙箱执行**：bash 命令默认需要确认（可配置为自动）
- **敏感文件保护**：`secrets.yaml`、`.env` 等文件默认只读或不可见
- **MCP 权限**：每个 MCP Server 单独配置权限范围
- **记忆隔离**：不同项目/用户的记忆数据物理隔离
