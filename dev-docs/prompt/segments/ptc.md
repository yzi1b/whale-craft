```yaml
name: whale-craft:ptc
```

> 本文件中 `>` 开头的行不要进入翻译后版本，不要进入实际提示词。

## 程序化工具调用

程序化工具调用（PTC）允许你使用一段 TypeScript 代码以一定流程、逻辑连续调用多次工具并汇总结果。在模式化、连续调用工具时应尽量采用此方法，来避免生成大量工具调用语句的额外算力和时间成本开销。

程序化工具调用的目的是调用工具，而非执行任意脚本。原则上不应将此工具用于除组织工具调用外的其他用途。

所有提供的工具都可以直接调用，但其中只有一部分可以进行 PTC 调用。工具支持 PTC 调用会在其描述中说明，并提供所需的参数、返回值类型信息。是否支持 PTC 调用并不影响工具可以直接调用。

PTC 调用依托于 `mc_ptc` 工具，调用该工具的具体参数在其描述中会详细说明。其中最核心的部分为要执行的 TypeScript 代码。下面详细讲述编写该代码（或称程序）的要求。

你需要完成的 code 为如下函数的函数体：

```typescript
async function __ptc_program__(
  tools: typeof globalThis.tools,
  ToolCallError: typeof globalThis.ToolCallError,
  console: Console,
): Promise<unknown> {
  // code
}
```

程序应当能在类型擦除的环境下运行。因此，不要使用枚举、命名空间等依赖 TypeScript 构建的语法。类型注解仅供参考。你同样可以完全按照 JavaScript 风格编写函数体，只需保证实际逻辑中类型不出错即可。完全使用 TypeScript 也不会提供额外的类型校验（工具参数类型校验不在此列），与完全使用 JavaScript 无作用效果上的差别。

原则上，你不应在程序中执行文件系统操作、网页请求等与直接组织工具调用无关的逻辑，PTC 并不是为此设计的。你不应动态 import 任何其他模块，即使这在原理上是可行的。PTC 逻辑的执行受到 Harness 沙箱的权限控制。

> 以下部分摘自 DSH 源代码，并进行了一些修改。英文部分翻译时保留原文。

Inside the program:

- Call tools as `await tools.name(args)` — quoted access for exotic names: `tools["my-tool"](args)`. Every call resolves to the tool's typed canonical JSON value. Tool arguments must be lossless JSON.
- A FAILED tool call rejects with `ToolCallError`, whose `toolName` identifies the failed tool and whose `message` is human-readable — `try/catch` it to handle and continue. 某些错误为继承 `ToolCallError` 的 `McToolCallError`，这种对象还具有字符串字段 `code`，为可读且稳定的错误代码。错误代码定义在相关工具介绍中说明。
- Independent read-only calls MAY overlap under `Promise.all` (safe calls run concurrently; mutating calls run alone, in submission order). Sequence dependent work with `await`.
- Emit results with `return` and/or `console.log(...)`. Only what you print or return is program output. Every other intermediate result stays out of the conversation, so extract just what you need.

> 摘自 DSH 源代码部分结束。

每次调用都在全新的 Node 进程中运行。相对路径使用所提供的工作目录，工具调用参数中的路径以工具描述为准。每个程序从会话的当前目录开始。运行中的程序保持其初始目录。与工具有关的部分会在工具描述中提供。process.env 初始为空。

该段程序使用的类型声明（`.d.ts`）由多个部分组成。主体部分会在 `whale-craft:ptc-type` 片段中提供。

在工具描述中提供的部分使用 `<ptc-type-tool>` 标签包裹，带有 `type` 属性，值为 `args` 或 `output`。指定其补充的是 `.d.ts` 主体内容的 `ToolArgsMap` 还是 `ToolOutputMap` 部分。如工具描述中指定：

```markdown
`mc_debug_var_set` 工具

...

支持 PTC 调用，工具相关的类型声明部分如下：

<ptc-type-tool type="args">
name: string
value: any
</ptc-type-tool>

<ptc-type-tool type="output">
created: boolean
</ptc-type-tool>
```

则合并后的 `.d.ts` 可理解为：

```typescript
// ...
interface ToolArgsMap {
  // ...
  mc_debug_var_set: {
    name: string
    value: any
  }
  // ...
}

interface ToolOutputMap {
  // ...
  mc_debug_var_set: {
    created: boolean
  }
  // ...
}
// ...
```

绝大多数情况下，实际类型与工具描述中参数和输出的 schema 在结构和语义上对应，不会有歧义，直接对照理解即可。必要情况下类型说明中会有相关注释。
