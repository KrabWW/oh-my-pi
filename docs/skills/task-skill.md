# Skill: task-skill（任务编排）

> 把"帮我做这件事"变成"自动拆解 → 自动调度 → 自动执行 → 自动验证"。

---

## 能力范围

### 1. 任务分解（task:decompose）

**触发方式**：
- "帮我实现用户登录模块"
- "把'重构订单系统'拆成具体步骤"
- "给我制定一个技术方案的实施计划"

**执行流程**：
1. 理解需求 + 召回相关场景记忆（L2）
2. 识别涉及的领域、技术栈、依赖
3. 生成 Task DAG（有向无环图）
4. 每个节点包含：任务描述、输入、输出、验收标准、预估时间

**输出格式**：
```markdown
## 任务分解：用户登录模块

### Task DAG

```mermaid
graph TD
    T1[1. 数据库设计<br/>users + sessions 表] --> T2[2. 密码工具<br/>bcrypt 封装]
    T1 --> T3[3. JWT 工具<br/>签发/验证/刷新]
    T2 --> T4[4. API 接口<br/>登录/注册/登出]
    T3 --> T4
    T4 --> T5[5. 前端页面<br/>登录/注册表单]
    T4 --> T6[6. 单元测试<br/>覆盖率 > 80%]
    T5 --> T7[7. 集成测试<br/>E2E 登录流程]
    T6 --> T7
```

### 任务详情

#### T1: 数据库设计（users + sessions 表）
- **优先级**：P0（阻塞后续所有任务）
- **输入**：需求文档
- **输出**：DDL 文件 + ER 图
- **验收标准**：
  - [ ] users 表包含 id, email, password_hash, status, created_at
  - [ ] sessions 表包含 id, user_id, token, expires_at
  - [ ] 外键关系正确
  - [ ] 索引覆盖查询场景
- **预估**：2h
- **技能**：db-skill

#### T2: 密码工具（bcrypt 封装）
- **优先级**：P0
- **输入**：安全规范
- **输出**：src/utils/password.ts
- **验收标准**：
  - [ ] hash 密码（salt rounds = 12）
  - [ ] 验证密码
  - [ ] 定时攻击防护（constant-time compare）
- **预估**：1h
- **技能**：code-skill

#### T3: JWT 工具（签发/验证/刷新）
- **优先级**：P0
- **输入**：安全规范
- **输出**：src/utils/jwt.ts
- **验收标准**：
  - [ ] 签发 access token（15min）
  - [ ] 签发 refresh token（7d）
  - [ ] 验证 token 签名和过期时间
- **预估**：1.5h
- **技能**：code-skill

#### T4: API 接口（登录/注册/登出）
- **优先级**：P0（依赖 T1, T2, T3）
- **输入**：接口设计文档
- **输出**：src/api/auth.ts
- **验收标准**：
  - [ ] POST /api/auth/login → 返回 token
  - [ ] POST /api/auth/register → 创建用户
  - [ ] POST /api/auth/logout → 销毁会话
  - [ ] 错误码规范统一
- **预估**：3h
- **技能**：code-skill

#### T5: 前端页面（登录/注册表单）
- **优先级**：P1（依赖 T4）
- **输入**：UI 设计稿
- **输出**：src/pages/login.tsx, src/pages/register.tsx
- **验收标准**：
  - [ ] 表单验证（邮箱格式、密码强度）
  - [ ] 错误提示友好
  - [ ] 响应式布局
- **预估**：3h
- **技能**：code-skill

#### T6: 单元测试（覆盖率 > 80%）
- **优先级**：P1（依赖 T4）
- **输入**：接口代码
- **输出**：**/*.test.ts
- **验收标准**：
  - [ ] 登录成功/失败场景
  - [ ] 注册验证规则
  - [ ] 令牌过期处理
  - [ ] 覆盖率 > 80%
- **预估**：2h
- **技能**：code-skill

#### T7: 集成测试（E2E 登录流程）
- **优先级**：P2（依赖 T5, T6）
- **输入**：完整系统
- **输出**：e2e/auth.spec.ts
- **验收标准**：
  - [ ] 注册 → 登录 → 访问受保护页面 → 登出
  - [ ] 全部通过
- **预估**：1.5h
- **技能**：code-skill

### 总预估：14h
### 关键路径：T1 → T2 → T4 → T5 → T7（或 T1 → T3 → T4 → T6 → T7）
```

---

### 2. 任务调度（task:execute）

**触发方式**：
- "开始执行上面分解的任务"
- "从 T3 开始执行"
- "并行执行没有依赖的任务"

**执行流程**：
1. 拓扑排序，确定执行顺序
2. 无依赖的节点并行执行（如果配置允许）
3. 每个节点执行前，先检查输入是否就绪
4. 执行 Skill（如 code-skill）生成代码
5. 运行验收标准（测试 / lint / 类型检查）
6. 通过后标记完成，解锁下游任务
7. 失败则暂停，等待用户决策（重试 / 回滚 / 跳过）

**执行状态面板**：
```markdown
## 执行状态

| 任务 | 状态 | 耗时 | 输出 |
|------|------|------|------|
| T1 数据库设计 | ✅ 完成 | 1.5h | schema/users.sql |
| T2 密码工具 | ✅ 完成 | 0.8h | src/utils/password.ts |
| T3 JWT 工具 | ⏳ 执行中 | - | - |
| T4 API 接口 | ⏸️ 等待 | - | 依赖 T2, T3 |
| T5 前端页面 | ⏸️ 等待 | - | 依赖 T4 |
| T6 单元测试 | ⏸️ 等待 | - | 依赖 T4 |
| T7 集成测试 | ⏸️ 等待 | - | 依赖 T5, T6 |

进度：2/7 完成，1/7 执行中，4/7 等待
```

---

### 3. 分支与回滚（task:branch / task:rollback）

**触发方式**：
- "T3 做了一半发现方案有问题，回退到 T2 重新来"
- "在 T4 这里尝试两种方案，A 和 B"
- "保存当前进度，我先看看效果"

**执行流程**：
1. 基于 tree-structured session，在任意节点创建分支
2. 分支可独立执行，不影响主线
3. 对比多个分支结果，选择最佳方案合并
4. 回滚到任意历史节点，丢弃后续变更

**操作示例**：
```bash
# 在 T4 处创建分支尝试另一种方案
oh-my-pi> task branch T4 --name "jwt-alternative"

# 在分支中执行替代方案
oh-my-pi> task execute T4 --branch jwt-alternative

# 对比主分支和替代分支的结果
oh-my-pi> task diff main jwt-alternative

# 选择替代方案，合并到主线
oh-my-pi> task merge jwt-alternative --into main

# 或者放弃替代方案
oh-my-pi> task drop jwt-alternative
```

---

### 4. 验收标准验证（task:verify）

**触发方式**：
- "验收一下 T4 的结果"
- "自动运行所有验收检查"

**验收类型**：
| 类型 | 工具 | 说明 |
|------|------|------|
| 单元测试 | vitest / jest | 测试覆盖率 |
| 类型检查 | tsc | 无类型错误 |
| 代码规范 | eslint / prettier | 符合项目规范 |
| 安全扫描 | npm audit / snyk | 无高危漏洞 |
| 功能验证 | 自定义脚本 | 业务逻辑正确 |

---

## 任务调度策略（L3 配置）

```yaml
# ~/.oh-my-pi/persona.yaml
task_strategy:
  max_parallel: 2              # 最大并行任务数
  auto_execute: false          # 分解后自动执行？
  confirm_before_each: true    # 每个任务前确认？
  confirm_before_risky: true   # 高风险操作前确认？
  auto_verify: true            # 完成后自动验收？
  rollback_on_fail: true       # 失败时自动回滚？
  retry_on_fail: 1             # 失败后重试次数
```

---

## 记忆沉淀规则

任务编排后，自动沉淀 L2 场景记忆：

| 场景 | 内容 |
|------|------|
| 任务分解 | "用户登录模块通常拆为：数据库 → 工具 → 接口 → 前端 → 测试" |
| 依赖关系 | "JWT 工具必须在 API 接口之前完成，否则接口无法验证 token" |
| 时间估算 | "登录模块完整实现约 14h，其中 API 接口最耗时（3h）" |
| 常见踩坑 | "E2E 测试时容易被邮件验证阻塞，建议用 mock SMTP" |

---

## 文件结构

```
skills/task/
├── SKILL.md
├── templates/
│   ├── decompose.md
│   ├── execute.md
│   ├── branch.md
│   └── verify.md
├── strategies/
│   ├── topological.ts       # 拓扑排序
│   ├── parallel.ts          # 并行调度
│   └── rollback.ts          # 回滚机制
└── verifiers/
    ├── test-verifier.ts
    ├── lint-verifier.ts
    └── security-verifier.ts
```
