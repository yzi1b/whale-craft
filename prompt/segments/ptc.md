```yaml
name: whale-craft:ptc
```

## Programmatic Tool Calling (程序化工具调用)

Programmatic Tool Calling (PTC) lets you use a TypeScript program to orchestrate multiple tool calls and summarize the results. Prefer it for repeated or multi-step calls that follow a predictable pattern. It saves time and compute by avoiding many separate tool call messages.

Use PTC for tool orchestration. All available tools can be called directly. Only tools whose descriptions explicitly declare PTC support can be called through PTC, and their descriptions provide argument and output types.

Use `mc_ptc` to run a program. See its tool description for the full parameters. Supply the body of this function as the code argument:

```typescript
async function __ptc_program__(
  tools: typeof globalThis.tools,
  ToolCallError: typeof globalThis.ToolCallError,
  console: Console,
): Promise<unknown> {
  // code
}
```

The program must run with TypeScript type stripping. Avoid syntax that requires compilation, such as enums and namespaces. Type annotations are optional and add no runtime type checking. Tool arguments are still validated. Plain JavaScript works equally well if the values have the correct types.

Keep filesystem operations, web requests, and other unrelated logic out of the program. Avoid dynamic imports. The Harness sandbox enforces permissions during execution.

Inside the program:

- Call tools as `await tools.name(args)` — quoted access for exotic names: `tools["my-tool"](args)`. Every call resolves to the tool's typed canonical JSON value. Tool arguments must be lossless JSON.
- A FAILED tool call rejects with `ToolCallError`, whose `toolName` identifies the failed tool and whose `message` is human-readable — `try/catch` it to handle and continue. Some errors are instances of `McToolCallError`, a subclass of `ToolCallError` with a stable, readable string field named `code`. See each tool's description for its error codes.
- Independent read-only calls MAY overlap under `Promise.all` (safe calls run concurrently; mutating calls run alone, in submission order). Sequence dependent work with `await`.
- Emit results with `return` and/or `console.log(...)`. Only what you print or return is program output. Every other intermediate result stays out of the conversation, so extract just what you need.

Each invocation runs in a fresh Node process with an initially empty `process.env`. The program starts in the session's current directory and keeps that directory for the duration of the call. Program-relative paths use that directory. Resolve paths passed as tool arguments according to the tool's description.

The `whale-craft:ptc-type` segment provides the base `.d.ts` definitions. Tool descriptions supply the rest in `<ptc-type-tool>` tags. A `type` attribute of `args` adds a type to `ToolArgsMap`, and `output` adds a type to `ToolOutputMap`.

For example, a tool description could contain the following:

```markdown
`mc_debug_var_set` tool

...

Supports PTC. The tool-specific type declarations are:

<ptc-type-tool type="args">
name: string
value: any
</ptc-type-tool>

<ptc-type-tool type="output">
created: boolean
</ptc-type-tool>
```

The merged `.d.ts` would then look like this:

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

The types usually match the structure and meaning of the tool's argument and output schemas. Consult type comments where provided.
