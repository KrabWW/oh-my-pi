# Skill: integration-skill（对接沉淀）

> 工程师最怕的不是写代码，而是对接。SSO、数仓、OSS、定时器——每次都要踩一遍同样的坑。让 Agent 记住每次对接的套路，下次直接复用。

---

## 能力范围

### 1. 对接模板生成（integration:template）

**触发方式**：
- "帮我生成一个 OAuth2 对接的代码模板"
- "这个项目要用阿里云 OSS，给我初始化代码"
- "数仓接入的规范流程是什么？"

**执行流程**：
1. 从 L2 场景记忆召回：之前同类对接的经验
2. 从 snippets-mcp 召回：可复用的代码片段
3. 生成：对接文档 + 配置模板 + 代码骨架 + 踩坑 checklist

**输出格式**：
```markdown
## 对接模板：阿里云 OSS 文件上传

### 来源
- 场景记忆 L2-oss-upload（上次对接：2026-06-15）
- 代码片段 snippets-oss-upload-client（复用率：3 次）

### 前置条件
- [ ] 已创建阿里云 OSS Bucket
- [ ] 已获取 AccessKeyId + AccessKeySecret
- [ ] 已配置 CORS 规则（允许前端直传）

### 配置模板
```yaml
# config/oss.yaml
oss:
  endpoint: "oss-cn-hangzhou.aliyuncs.com"
  bucket: "myapp-files"
  region: "cn-hangzhou"
  accessKeyId: "${OSS_ACCESS_KEY_ID}"
  accessKeySecret: "${OSS_ACCESS_KEY_SECRET}"
  cdnDomain: "https://files.myapp.com"
  maxSize: 10485760  # 10MB
  allowedTypes:
    - image/jpeg
    - image/png
    - application/pdf
```

### 代码骨架
```typescript
// src/utils/oss.ts
import OSS from 'ali-oss';
import { config } from './config';

const client = new OSS({
  endpoint: config.oss.endpoint,
  bucket: config.oss.bucket,
  accessKeyId: config.oss.accessKeyId,
  accessKeySecret: config.oss.accessKeySecret,
  region: config.oss.region,
});

export async function uploadFile(key: string, file: Buffer): Promise<string> {
  const result = await client.put(key, file);
  return `${config.oss.cdnDomain}/${result.name}`;
}

export async function generateSignedUrl(key: string, expires: number = 3600): Promise<string> {
  return client.signatureUrl(key, { expires });
}
```

### 踩坑 Checklist（来自上次对接经验）
- [ ] 前端直传需要 STS 临时凭证，不要暴露长期 AccessKey
- [ ] 文件名用 UUID 避免中文乱码
- [ ] 大文件用分片上传，否则容易超时
- [ ] 图片上传后触发 OSS 图片处理（如缩略图）
- [ ] 删除文件时确认 CDN 缓存刷新
```

---

### 2. 对接流程引导（integration:guide）

**触发方式**：
- "我要接入公司内部的 SSO 系统"
- "怎么配置定时器任务？"
- "数仓的埋点规范是什么？"

**执行流程**：
1. 识别对接类型（SSO / 数仓 / OSS / 定时器 / 消息队列...）
2. 从 L2 召回已有的对接文档和经验
3. 如果没有经验 → 基于通用知识生成初始指南
4. 引导用户一步步完成配置
5. 每完成一步，记录到 L2 场景记忆

**支持的对接触型**：

| 类型 | 子类型 | 说明 |
|------|--------|------|
| **身份认证** | OAuth2 / OIDC / SAML / LDAP / JWT | 单点登录 |
| **数据仓库** | 埋点 → ETL → 数仓 → 报表 | 数据采集与分析 |
| **对象存储** | 阿里云 OSS / AWS S3 / 七牛 / MinIO | 文件上传/下载 |
| **定时任务** | node-cron / bull / Quartz / Airflow | 定时器与队列 |
| **消息队列** | Kafka / RabbitMQ / RocketMQ | 异步消息 |
| **缓存** | Redis / Memcached | 缓存策略 |
| **搜索** | Elasticsearch / Meilisearch | 全文检索 |
| **支付** | 微信支付 / 支付宝 / Stripe | 支付对接 |
| **推送** | 极光 / Firebase / APNS | 消息推送 |
| **监控** | Sentry / Prometheus / Grafana | 错误与性能监控 |

---

### 3. 踩坑记录沉淀（integration:lessons）

**触发方式**：
- "这次对接踩了个坑，记下来"
- "自动检测对接过程中的异常，记录教训"

**执行流程**：
1. 用户在对接过程中遇到问题（或 Agent 检测到异常）
2. 记录：问题现象 → 根因 → 解决方案 → 预防措施
3. 沉淀到 L2 场景记忆
4. 下次同类对接时自动提醒

**踩坑记录格式**：
```yaml
# 场景记忆 L2-oauth2-sso
lesson_id: "oauth2-redirect-uri-mismatch"
date: "2026-06-20"
severity: "high"  # high / medium / low
category: "OAuth2"
tags: ["redirect_uri", "SSO", "OAuth2"]

symptom: |
  用户登录后回调到 /auth/callback，但报错 "redirect_uri mismatch"。
  检查配置发现回调地址是 http://localhost:3000/auth/callback，
  但 SSO 平台注册的是 https://app.example.com/auth/callback。

root_cause: |
  本地开发时用了 http://localhost，但 SSO 平台只允许 https 域名。
  同时注册时忘了把 /auth/callback 路径加进去。

solution: |
  1. 本地开发用 ngrok 暴露 https 临时域名
  2. SSO 平台注册两个 redirect_uri：
     - https://app.example.com/auth/callback（生产）
     - https://xxx.ngrok.io/auth/callback（本地开发）
  3. 用环境变量区分不同环境的 redirect_uri

prevention: |
  所有 OAuth2 对接时，先确认 redirect_uri 配置清单：
  - [ ] 生产环境 HTTPS 地址
  - [ ] 本地开发 ngrok 地址
  - [ ] 路径完全匹配（包括末尾斜杠）
  - [ ] 已注册到 SSO 平台白名单

code_snippet: |
  ```typescript
  const redirectUri = process.env.NODE_ENV === 'production'
    ? 'https://app.example.com/auth/callback'
    : `${process.env.NGROK_URL}/auth/callback`;
  ```
```

---

### 4. 配置变更追踪（integration:track）

**触发方式**：
- "看看我们的 Redis 配置是怎么演进的"
- "数仓的表结构变更了，哪些地方需要更新？"
- "对接文档和代码是否同步？"

**执行流程**：
1. 监听对接相关配置文件的变化（yaml / json / env）
2. 对比代码中的使用位置和配置定义
3. 检测不一致（文档写了 A，代码用了 B）
4. 生成变更影响报告

---

## 记忆沉淀规则

每次对接完成后，自动沉淀到 L2 场景记忆：

| 字段 | 内容 | 示例 |
|------|------|------|
| 对接类型 | 大类 + 子类 | "OAuth2 / 企业微信 SSO" |
| 技术栈 | 使用的库/服务 | "ali-oss SDK v6.17" |
| 配置清单 | 必须配置的参数 | endpoint, bucket, accessKeyId... |
| 代码模板 | 可复用的代码片段 | uploadFile / generateSignedUrl |
| 踩坑记录 | lessons 数组 | redirect_uri mismatch, CORS... |
| 验收标准 | 如何确认对接成功 | 文件上传 → 下载 → 删除 完整流程 |
| 相关文档 | 外部文档链接 | 阿里云 OSS 官方文档 |

---

## 文件结构

```
skills/integration/
├── SKILL.md
├── templates/
│   ├── template.md             # 对接模板生成
│   ├── guide.md                # 对接流程引导
│   ├── lessons.md              # 踩坑记录
│   └── track.md                # 变更追踪
├── catalogs/
│   ├── oauth2.yaml             # OAuth2 对接知识库
│   ├── sso.yaml                # SSO 对接知识库
│   ├── data-warehouse.yaml     # 数仓对接知识库
│   ├── oss.yaml                # OSS 对接知识库
│   ├── cron.yaml               # 定时器对接知识库
│   ├── message-queue.yaml      # 消息队列对接知识库
│   └── ...                     # 更多对接类型
└── lessons/
    └── 按类型分类的踩坑记录
```

---

## 与其他 Skill 的协作

| 协作 Skill | 场景 |
|-----------|------|
| code-skill | 生成对接代码模板 |
| db-skill | 数仓接入时的表结构设计 |
| arch-skill | 展示对接在整个系统中的位置 |
| task-skill | 将大型对接任务拆分为子任务 |
