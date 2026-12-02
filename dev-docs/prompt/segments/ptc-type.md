```yaml
name: whale-craft:ptc-type
```

## PTC 类型声明主体

以下为 PTC 类型申明（`.d.ts`）的主体内容：

```typescript
type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue }

interface ToolArgsMap {
  // 按工具名列出参数类型
}

interface ToolOutputMap {
  // 按工具名列出返回值类型
}

type ToolName = keyof ToolOutputMap & keyof ToolArgsMap

declare class ToolCallError extends Error {
  readonly name: "ToolCallError"
  readonly toolName: ToolName
}

declare const tools: {
  [K in ToolName]: (args: ToolArgsMap[K]) => Promise<ToolOutputMap[K]>
}
```
