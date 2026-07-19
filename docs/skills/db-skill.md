# Skill: db-skill（数据资产）

> 数据库不是黑盒。自动解析表结构、生成 ER 图、追踪变更、维护数据字典。

---

## 能力范围

### 1. 表结构解析（db:schema）

**触发方式**：
- "帮我看看 user 表有哪些字段"
- "解析一下数据库里的所有表结构"
- "生成数据库的完整文档"

**执行流程**：
1. 连接数据库（支持 PostgreSQL、MySQL、SQLite、MongoDB）
2. 读取 information_schema / 系统集合
3. 提取：表名、字段名、类型、约束、索引、外键关系
4. 生成结构化数据 + Markdown 文档

**输出格式**：
```markdown
## 数据库结构：user_center

### 表清单
| 表名 | 记录数 | 说明 |
|------|--------|------|
| users | 12,345 | 用户基础信息 |
| user_profiles | 12,345 | 用户扩展资料 |
| sessions | 45,678 | 登录会话 |
| oauth_bindings | 8,234 | 第三方登录绑定 |

### 表详情：users

| 字段 | 类型 | 约束 | 默认值 | 说明 |
|------|------|------|--------|------|
| id | UUID | PK | gen_random_uuid() | 主键 |
| email | VARCHAR(255) | UK, NOT NULL | - | 登录邮箱 |
| password_hash | VARCHAR(255) | NOT NULL | - | 密码哈希 |
| status | SMALLINT | NOT NULL | 1 | 状态：1-正常 2-禁用 3-删除 |
| created_at | TIMESTAMPTZ | NOT NULL | now() | 创建时间 |
| updated_at | TIMESTAMPTZ | NOT NULL | now() | 更新时间 |

### 索引
| 索引名 | 字段 | 类型 | 说明 |
|--------|------|------|------|
| idx_users_email | email | BTree | 登录查询 |
| idx_users_status | status | BTree | 按状态筛选 |

### 外键关系
| 源表 | 源字段 | 目标表 | 目标字段 | 删除策略 |
|------|--------|--------|----------|----------|
| user_profiles | user_id | users | id | CASCADE |
| sessions | user_id | users | id | CASCADE |
```

---

### 2. ER 图生成（db:er）

**触发方式**：
- "画一下数据库的 ER 图"
- "只看核心表，不要所有表"
- "突出显示外键关系"

**执行流程**：
1. 读取数据库元数据
2. 构建实体-关系模型
3. 过滤（可选：只看核心表、只看有关系的表）
4. 生成 ER 图（Mermaid / PlantUML / D2）

**输出示例（Mermaid erDiagram）**：
```mermaid
erDiagram
    USERS ||--o{ USER_PROFILES : has
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ OAUTH_BINDINGS : has
    
    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash
        smallint status
        timestamptz created_at
        timestamptz updated_at
    }
    
    USER_PROFILES {
        uuid id PK
        uuid user_id FK
        varchar nickname
        text avatar_url
        jsonb settings
    }
    
    SESSIONS {
        uuid id PK
        uuid user_id FK
        varchar token UK
        timestamptz expires_at
    }
    
    OAUTH_BINDINGS {
        uuid id PK
        uuid user_id FK
        varchar provider
        varchar provider_id
    }
```

---

### 3. 表结构变更追踪（db:diff）

**触发方式**：
- "对比一下 dev 和 prod 的数据库结构"
- "看看最近这次 migration 改了什么"
- "生成从 v1.2 到 v1.3 的 DDL 变更脚本"

**执行流程**：
1. 读取两个数据库（或两个时间点）的 schema
2. 对比差异：新增/删除/修改的表、字段、索引、约束
3. 生成 diff 报告 + 安全评估
4. 生成迁移 DDL（可选）

**输出格式**：
```markdown
## Schema Diff: dev → prod

### 变更概览
| 类型 | 数量 | 风险等级 |
|------|------|---------|
| 新增表 | 2 | 🟢 安全 |
| 删除表 | 0 | - |
| 新增字段 | 5 | 🟢 安全 |
| 删除字段 | 1 | 🔴 高风险 |
| 修改字段 | 3 | 🟡 中风险 |
| 新增索引 | 4 | 🟢 安全 |

### 高风险变更
#### 1. users.status 字段被删除
- **影响面**：查询 `WHERE status = ?` 的代码 12 处
- **建议**：先确认业务逻辑已迁移，再删除字段

### 迁移 DDL
```sql
-- 安全：先新增字段，应用代码迁移后再删除旧字段
ALTER TABLE users ADD COLUMN account_state SMALLINT NOT NULL DEFAULT 1;
-- TODO: 数据迁移脚本
-- ALTER TABLE users DROP COLUMN status;
```
```

---

### 4. 数据字典维护（db:dictionary）

**触发方式**：
- "给数据库字段加上业务含义"
- "生成数据字典，给产品经理看"
- "这个字段是干嘛用的？"

**执行流程**：
1. 读取 schema
2. 已有注释 → 提取业务含义
3. 无注释 → 根据字段名、类型、上下文推断（LLM）
4. 生成/更新数据字典
5. 可选：回写数据库注释（COMMENT ON）

**数据字典格式**：
```yaml
# db-dictionary.yaml
tables:
  users:
    description: "用户基础信息表，所有注册用户"
    business_owner: "用户中心团队"
    fields:
      id:
        description: "全局唯一用户标识"
        business_meaning: "用户 ID，所有系统通用"
        sensitive: false
      email:
        description: "登录邮箱"
        business_meaning: "用户登录凭证，也用于找回密码"
        sensitive: true
        pii: true
      status:
        description: "用户状态"
        business_meaning: "控制用户能否登录和使用系统"
        enum_values:
          1: "正常"
          2: "禁用（可恢复）"
          3: "删除（软删除）"
```

---

## 数据库连接配置

```yaml
# ~/.oh-my-pi/databases.yaml
connections:
  dev:
    type: "postgresql"
    host: "localhost"
    port: 5432
    database: "myapp_dev"
    username: "${DB_USER}"
    password: "${DB_PASS}"
  
  prod:
    type: "postgresql"
    host: "prod-db.example.com"
    port: 5432
    database: "myapp_prod"
    username: "${DB_USER}"
    password: "${DB_PASS}"
    read_only: true  # 生产环境只读
```

---

## 记忆沉淀规则

数据库操作后，自动提取：

| 类型 | 内容 | 示例 |
|------|------|------|
| 表结构 | 核心表定义 | "users 表：id, email, status, created_at, updated_at" |
| 关系 | 外键关联 | "user_profiles.user_id → users.id (CASCADE)" |
| 变更 | 迁移记录 | "v1.3: users 表新增 account_state 字段，准备废弃 status" |
| 业务含义 | 字段解释 | "status: 1=正常 2=禁用 3=删除，由用户中心团队维护" |

---

## 文件结构

```
skills/db/
├── SKILL.md
├── templates/
│   ├── schema.md
│   ├── er-diagram.md
│   ├── schema-diff.md
│   └── data-dictionary.md
├── connectors/
│   ├── postgres.ts
│   ├── mysql.ts
│   ├── sqlite.ts
│   └── mongodb.ts
└── formatters/
    ├── markdown.ts
    ├── yaml.ts
    └── json.ts
```
