# Skill: arch-skill（架构可视化）

> 让代码自己说话。自动读取代码库，生成系统架构图、数据流图、模块关系图。

---

## 能力范围

### 1. 系统架构图（arch:system）

**触发方式**：
- "画一下我们系统的整体架构图"
- "帮我看看微服务之间的依赖关系"
- "生成一个架构图，用于技术评审"

**执行流程**：
1. 扫描项目目录结构（`src/`、`services/`、`packages/`）
2. 解析 package.json / docker-compose.yaml / k8s 配置
3. 识别服务边界、数据流、外部依赖
4. 生成架构图（PlantUML / Mermaid / D2）
5. 渲染为图片（可选）

**输出格式（Mermaid）**：
```mermaid
graph TB
    subgraph "前端层"
        WebApp["Web App (React)"]
        MobileApp["Mobile App (Flutter)"]
    end
    
    subgraph "网关层"
        APIGateway["API Gateway (Kong)"]
    end
    
    subgraph "服务层"
        UserService["用户服务"]
        OrderService["订单服务"]
        PaymentService["支付服务"]
    end
    
    subgraph "数据层"
        UserDB[("用户数据库<br/>PostgreSQL")]
        OrderDB[("订单数据库<br/>MongoDB")]
        Redis[("缓存<br/>Redis")]
    end
    
    WebApp --> APIGateway
    MobileApp --> APIGateway
    APIGateway --> UserService
    APIGateway --> OrderService
    APIGateway --> PaymentService
    UserService --> UserDB
    UserService --> Redis
    OrderService --> OrderDB
    OrderService --> Redis
    PaymentService --> OrderDB
```

---

### 2. 数据流图（arch:dataflow）

**触发方式**：
- "用户下单的流程，数据是怎么流转的？"
- "画一下从埋点到数仓的数据流"
- "帮我分析一下这个接口的完整数据链路"

**执行流程**：
1. 从入口（API / Event）开始追踪
2. 解析代码中的数据变换（request → validation → service → repository → response）
3. 识别中间件、缓存、消息队列等节点
4. 生成带数据类型的流图

**输出示例**：
```mermaid
flowchart LR
    A["用户请求<br/>POST /api/orders"] --> B["Auth Middleware<br/>验证 JWT"]
    B --> C["Request Validation<br/>Zod Schema"]
    C --> D["Order Service<br/>业务逻辑"]
    D --> E["Inventory Check<br/>Redis 库存"]
    E --> F{"库存足够?"}
    F -->|是| G["Order Repository<br/>创建订单"]
    F -->|否| H["Error: 库存不足"]
    G --> I["Payment Service<br/>调用支付"]
    I --> J["Event: order.created<br/>Kafka"]
    J --> K["Notification Service<br/>发送邮件"]
    G --> L["Response<br/>OrderDTO"]
```

---

### 3. 模块关系图（arch:modules）

**触发方式**：
- "看看 src/ 下面各模块的 import 关系"
- "找出循环依赖"
- "哪个模块被依赖得最多？"

**执行流程**：
1. 静态分析 import / require 语句
2. 构建模块依赖图（有向图）
3. 检测循环依赖
4. 计算模块中心性（哪个模块是核心枢纽）
5. 生成可视化

**输出格式**：
```markdown
## 模块依赖分析

### 依赖矩阵
| 模块 | 被依赖数 | 依赖外部数 | 循环依赖 |
|------|---------|-----------|---------|
| utils | 12 | 0 | ❌ |
| services | 8 | 5 | ❌ |
| components | 5 | 3 | ✅ Button → Modal → Button |
| hooks | 3 | 1 | ❌ |

### 建议
- `components` 存在循环依赖（Button → Modal → Button），建议抽取公共基础组件
- `utils` 是核心枢纽，变更影响面广，建议保持稳定
```

---

### 4. 增量更新（arch:update）

**触发方式**：
- "我改了这个服务，架构图需要更新"
- "自动追踪代码变更，更新对应的架构图"

**执行流程**：
1. 监听 Git 变更（或手动指定文件）
2. 分析变更影响的架构元素
3. 更新对应图表（只更新受影响部分）
4. 生成变更摘要

---

## 支持的图表格式

| 格式 | 优点 | 适用场景 |
|------|------|---------|
| **Mermaid** | GitHub 原生支持，无需渲染 | README、文档、Markdown |
| **PlantUML** | 功能最全，支持复杂架构 | 技术评审、详细设计文档 |
| **D2** | 语法简洁，布局美观 | 演示、汇报 |
| **Graphviz** | 布局算法强大 | 复杂模块依赖图 |

**默认输出**：Mermaid（可在 `.oh-my-pi/config.yaml` 中配置）

---

## 图表风格偏好（L3 配置）

```yaml
# ~/.oh-my-pi/persona.yaml
arch_style:
  default_format: "mermaid"       # 默认图表格式
  language: "zh"                   # 标签语言：zh / en
  color_scheme: "default"          # 配色：default / dark / monochrome
  detail_level: "standard"         # 详细程度：brief / standard / detailed
  include_tech_stack: true         # 是否标注技术栈
  include_data_types: true        # 是否标注数据类型
```

---

## 记忆沉淀规则

架构分析后，自动提取场景记忆（L2）：

| 场景 | 沉淀内容 |
|------|---------|
| 系统架构 | "本系统采用微服务架构，网关用 Kong，数据库分 PostgreSQL + MongoDB" |
| 数据流 | "用户下单流程：API → Auth → Validation → Service → Repository → Event" |
| 模块关系 | "components 模块存在循环依赖，已标记待修复" |

---

## 文件结构

```
skills/arch/
├── SKILL.md
├── templates/
│   ├── system-diagram.md
│   ├── data-flow.md
│   ├── module-deps.md
│   └── update-diff.md
└── renderers/
    ├── mermaid-renderer.ts
    ├── plantuml-renderer.ts
    └── d2-renderer.ts
```
