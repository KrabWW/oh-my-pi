## 代码生成模板

### 输入
- 需求描述
- 技术栈
- 输出路径（可选）

### 输出格式

```markdown
## 生成结果：{文件名}

```{语言}
// 文件路径: {路径}
// 生成时间: {时间}

{代码}
```

### 设计说明
- {为什么这样设计}
- {关键决策点}

### 测试建议
- {需要测试的场景}
```

### 示例

用户："帮我写一个 useDebounce hook"

响应：
```markdown
## 生成结果：useDebounce.ts

```typescript
// 文件路径: src/hooks/useDebounce.ts
// 生成时间: 2026-07-19

import { useState, useEffect } from 'react';

/**
 * 防抖 Hook
 * @param value 需要防抖的值
 * @param delay 延迟时间（毫秒），默认 300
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

### 设计说明
- 使用泛型 `T` 支持任意类型值
- `useEffect` 返回 cleanup 函数防止内存泄漏
- delay 默认 300ms 适合大多数输入场景

### 测试建议
- 测试值变化后 delay 时间内不更新
- 测试 delay 后正确更新
- 测试组件卸载时无内存泄漏
```
