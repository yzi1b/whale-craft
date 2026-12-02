# DSH 宿主 CJS 解析兼容层

## 问题记录

2026-10-06 在 DSH 0.2.0-rc.2 的隔离实例中确认，从 npm/registry 安装的 whale_craft 因 `failed to import` 无法激活，本机 `link` 安装可以激活。问题已在项目 issue #5 中反馈给 DSH。

宿主 `dsh-app-boot` 的 `ResolutionRouter` 包装了 CJS 的 `Module._resolveFilename`。`routeScoped()` 对 link 层提前走 `routeLinked()`，registry 安装则会遍历 `createRequire(parent).resolve.paths(name)`。mineflayer 的依赖链包含 `readable-stream@4`，其中 `require('process/')` 让 `resolve.paths()` 返回 `null`，遍历时报 `TypeError: createRequire.resolve.paths is not a function or its return value is not iterable`，导致插件加载失败。

## 临时补丁

[`src/host/resolver-shim.mjs`](../../src/host/resolver-shim.mjs) 包装 `Module._resolveFilename`，先调用宿主解析器。遇到上述解析异常时，去掉请求尾部斜杠并尝试按 Node 内置模块解析，随后尝试 `_findPath`。这是一个只有副作用的模块，须通过 [`index.js`](../../index.js) 的第一条 import 加载，早于引入 mineflayer 的 `core.mjs`。

## 验证与移除条件

升级 DSH 时，用临时构建移除 shim 的 import，在独立 `DSH_HOME` 和干净 profile 中通过 npm/registry 安装，以实际宿主启动并确认 whale_craft 能激活、能加载 mineflayer。必须验证 registry 安装路径，`link` 安装走的是另一条解析分支。

确认受支持的宿主版本都通过后，删除 `src/host/resolver-shim.mjs` 和 `index.js` 的对应 import，更新模块文档、备忘索引和 CHANGELOG。
