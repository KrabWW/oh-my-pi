# Skill: code-skill（代码工程）

> 让 oh-my-pi 成为你的专属代码工程师。写代码、重构、注释、审查——全部按你的风格来。

---

## 能力范围

### 1. 代码生成（code:generate）

**触发方式**：
- "帮我写一个用户认证的中间件"
- "生成一个 React 的 useDebounce hook"
- "按我们项目的规范，写一个数据库迁移脚本"

**执行流程**：
1. 从 L3 用户画像读取：你的技术栈、命名规范、代码风格
2. 从 snippets-mcp 召回：是否有可复用的类似代码
3. 从 qdrant-mcp 召回：项目内是否有相关实现
4. 生成代码 + 测试用例
5. 写入指定文件（或展示 diff）

**输出格式**：
```markdown
## 生成结果：useDebounce.ts

```typescript
// 文件路径: src/hooks/useDebounce.ts
// 生成时间: 2026-07-19
// 模型: claude-sonnet-4

import { useState, useEffect } from 'react';

/**
 * 防抖 Hook
 * @param value 需要防抖的值
 * @param delay 延迟时间（毫秒）
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
```

## 测试用例

```typescript
// src/hooks/__tests__/useDebounce.test.ts
// ...
```

## 复用检查
- ✅ 项目内已有一个 `useDebounce`，但缺少泛型支持，已覆盖升级
- ✅ 符合 ESLint 规则（no-explicit-any: pass）
```

---

### 2. 代码重构（code:refactor）

**触发方式**：
- "把 `src/utils/api.ts` 重构成使用 axios 拦截器的模式"
- "这个 200 行的函数太长了，帮我拆一下"
- "把 Class 组件改成 Hooks"

**执行流程**：
1. 读取目标文件 + 相关依赖文件（通过代码图谱分析影响面）
2. 生成重构方案（Plan）
3. 用户确认方案
4. 执行重构（可能涉及多个文件）
5. 运行 lint + 类型检查验证
6. 生成 diff + 影响面报告

**输出格式**：
```markdown
## 重构方案：api.ts

### 目标
- 将重复的错误处理逻辑抽取为拦截器
- 减少代码量约 40%

### 影响面分析
| 文件 | 影响类型 | 说明 |
|------|---------|------|
| src/utils/api.ts | 重写 | 主目标 |
| src/services/user.ts | 调用方 | 需更新错误处理方式 |
| src/services/order.ts | 调用方 | 需更新错误处理方式 |

### 执行步骤
1. 创建 `src/utils/api-client.ts`（新封装）
2. 修改 `src/utils/api.ts`（迁移）
3. 更新 `src/services/user.ts`（适配）
4. 更新 `src/services/order.ts`（适配）
5. 运行 `npm run type-check`

### 确认执行？
[Y] 执行全部  [n] 取消  [p] 预览详细变更
```

---

### 3. 代码注释（code:comment）

**触发方式**：
- "给这个文件补一下 JSDoc"
- "把中文注释改成英文"（或反过来）
- "这个算法太复杂了，加一些解释性注释"

**执行流程**：
1. 读取文件
2. 分析函数复杂度、参数类型、返回值
3. 按用户偏好（L3）生成 JSDoc / 行内注释 / README 说明
4. 输出 diff

**注释风格偏好（L3 配置）**：
```yaml
# ~/.oh-my-pi/persona.yaml
comment_style:
  language: "zh"              # 注释语言：zh / en
  style: "jsdoc"              # 风格：jsdoc / tsdoc / minimal
  include_examples: true      # 是否包含示例代码
  include_complexity: true    # 是否标注复杂度
```

---

### 4. 代码审查（code:review）

**触发方式**：
- "review 一下这个 PR"
- "看看这个文件有没有潜在问题"
- "对照我们的最佳实践检查一下"

**执行流程**：
1. 读取文件（或 diff）
2. 加载 `rules/best-practices.md`（项目级）和 L2 场景记忆
3. 按 checklist 逐项审查
4. 输出问题列表 + 严重程度 + 修改建议

**审查 Checklist（可配置）**：
```markdown
## 代码审查 Checklist

### 安全性
- [ ] 是否存在 SQL 注入风险？
- [ ] 是否存在 XSS 风险？
- [ ] 敏感信息是否泄露？
- [ ] 权限校验是否完整？

### 性能
- [ ] 是否有 N+1 查询？
- [ ] 是否有不必要的重复计算？
- [ ] 大循环中是否有阻塞操作？

### 可维护性
- [ ] 函数长度是否超过 80 行？
- [ ] 圈复杂度是否超过 10？
- [ ] 是否有魔法数字？
- [ ] 命名是否清晰？

### 测试
- [ ] 新增代码是否有对应测试？
- [ ] 边界条件是否覆盖？
- [ ] 异常路径是否处理？
```

---

## 记忆沉淀规则

代码执行后，自动提取以下原子记忆（L1）：

| 类型 | 内容 | 示例 |
|------|------|------|
| 代码片段 | 可复用的函数/组件 | "useDebounce 泛型版本，delay 默认 300ms" |
| 偏好 | 编码风格决策 | " prefers interface over type for object shapes" |
| 约束 | 项目特定规则 | "所有 API 调用必须经过 api-client.ts 封装" |
| 教训 | 踩过的坑 | "上次用 useEffect + async 导致内存泄漏，已修复" |

---

## 依赖的 MCP 工具

| 工具 | 用途 |
|------|------|
| snippets-mcp | 存储/召回可复用代码片段 |
| qdrant-mcp | 语义搜索项目代码库 |
| mem0-mcp | 读取编码偏好 |

---

## 文件结构

```
skills/code/
├── SKILL.md                  # 本文件
├── templates/
│   ├── generate.md           # 生成代码模板
│   ├── refactor.md           # 重构模板
│   ├── comment.md            # 注释模板
│   └── review.md             # 审查模板
├── rules/
│   ├── best-practices.md     # 通用最佳实践（可覆盖）
│   └── security-checklist.md # 安全审查清单
└── examples/
    ├── generate-example.md   # 生成示例
    └── refactor-example.md   # 重构示例
```
