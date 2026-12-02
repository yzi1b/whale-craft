```yaml
name: whale-craft:ptc-type
```

## PTC Type Declarations

The base PTC type definitions (`.d.ts`) are:

```typescript
type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue }

interface ToolArgsMap {
  // Argument types keyed by tool name
}

interface ToolOutputMap {
  // Output types keyed by tool name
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
