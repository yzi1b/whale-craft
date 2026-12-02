# 版本史、事故档案与设计决策

> 快照：**0.2.0**（开发中，未发布；main 已宣告 0.2.0，距上次发布 0.1.7 多一批未发版改动），2026-10-04。
> 目的：遇到"这代码为什么写得这么绕/这么谨慎"时来这里找答案。每条都有出处（git log / CHANGELOG / 提交历史）。

## 1. 版本史（released）

| 版本 | 日期 | 主题 |
| --- | --- | --- |
| 0.1.0 | 2026-09-16 | 初版：原生 `mc_*` 工具 + 每会话独立实例 + `mc_watch` 唯一事件通道 + MC 模式权限隔离 |
| 0.1.1 | 2026-09-17 | 工具面扩充/修复（含一次不兼容变更） |
| 0.1.2 | 2026-09-17 | 修"0.1.1 里有一条会把整个 DSH 带崩的路径" |
| 0.1.3 | 2026-09-17 | 行事准则更新；修"部分 DSH 版本切不进 MC 模式"；修切出模式后白名单不撤销 / 提示词仍灌普通会话 |
| 0.1.4 | 2026-09-18 | 行事准则第二版（建筑须知）；**P0：pre-step 不交棒**；提示词注入挂点搬家（pre-step）；修"提示词一条都没注入"（dsh-llm 漏依赖）；投递失败不再静默 |
| 0.1.5 | 2026-09-18 | **P0：连不存在的服务器崩整个 DSH**；行事准则第五版（较长思考）；`mc_lan` 只留广播；新增 `mc_ping`；uncaughtException 通道收口 |
| 0.1.6 | 2026-09-19 | 皮肤站登录 400（authenticate 补 Yggdrasil 必填 `agent` 字段） |
| 0.1.7 | 2026-09-20 | 三修：断线状态不同步（三处撒谎）／`mc_events{waitSec}` 堵唤醒／1.21·1.21.1 进服秒踢（协议护栏）+ 幽灵在线 |
| main 未发版 | 2026-09 末 / 10-03 | GitHub issue #1 五处修复（工具组探针静默失效等，版本无关）；`tools/dev.mjs` 调试工具链（`chore: 调试工具`）；26.2 按键上报兼容层整体移除（上游尚无 26.2 数据；详见 F10）；DSH 版本范围声明（engines.dsh + dsh peer）；**0.1 时代死配置/死代码清理**（Config 的 7+2 个无人读字段、`jsonSafe`、`connect` 旧字符串签名、`BUILTIN_AUTH_SERVERS` 别名、patch.yml 的 autoConnect 块）；**插件页中英本地化**（鲸鱼工艺 / Whale Craft + 描述；`locale/*.json` 逐文件 exports——模式写法踩过 `en.json.json` 静默坑）；**按工作区 settings→`config.json`**（提示词三开关从全局下放 + `.rules-version` 迁入删除 + 受保护文件统一"可读不可写"）；**「MC+模式」+ MC模式转声明式 preset**；**issue #5「failed to import」**（见 F11）；**v4 会话 `source.kind` / 看门狗 job owner 修复**（见 F12） |
| 0.2.0-beta.1 | 2026-10-06 | 上表这批未发版大改的首度对外**预览**（MC+/声明式 preset、连接类工具收口、issue #5 修复…）。⚠️ **已知缺陷**：从 npm 安装后 `failed to import`（宿主 resolver bug，见 F14），link 安装不受影响 |

## 2. 事故档案（按主题）

### A. "把整个 DSH 带崩"系（P0）

| # | 现象 | 根因 | 修法 |
| --- | --- | --- | --- |
| A1 | 连一个**不存在的服务器** → 整个 DSH 进程崩溃（0.1.5 前） | 未处理的 Promise rejection —— 宿主 fail-loud 对任何 `unhandledRejection` 直接 `exit(1)` | `statusPing` 改为**永不抛异常**（收敛成 `{ok:false,error,hint}`）；`unhandledRejection` 记录器（最多 5 条）；账户索引刷新 / `persistAuth` / `ensureMcPreset` 等全部显式 catch |
| A2 | 装了某版本后**所有模式所有会话每一轮都失败**（0.1.4 前） | `agent/pre-step` 是 cordis **waterfall**，监听器没调 `next()` | 必须交棒；自检加断言；这段注释就留在代码里（"P0 事故"标记） |
| A3 | 某些错误把 DSH 带走 | `EventEmitter` 无监听者时 `emit('error')` **会 throw** | `#reportError` 只在 `listenerCount('error') > 0` 时 emit |
| A4 | 定时器回调里的异常杀进程 | 宿主只对 unhandledRejection fail-loud；`uncaughtException` 直接杀进程 | `setInterval` 回调自兜异常（看门狗 tick 等）；0.1.5 加"审计探针"再收一道 |
| A5 | 0.1.2 修的一条"把整个 DSH 带崩"的路径（0.1.1 引入） | 见 CHANGELOG 0.1.2 节 | 同上家族 |

### B. 提示词注入系

| # | 现象 | 根因 | 修法 |
| --- | --- | --- | --- |
| B1 | 别人 npm 装出来"工具都在、提示词全无"（0.1.4 前） | `@deepseek-ai/dsh-llm` 没进依赖声明，`createUserMessage` 解析不到 | 依赖声明补上 + `src/host/user-message.mjs` 自带**等价兜底实现**（永不退回"冒充用户"通道） |
| B2 | 提示词**晚一步**/注入时机不对（0.1.4 前） | 宿主 `preStep()` 先 `inbox.claim()`（把消息领走）**再**跑 `agent/pre-step` 瀑布——塞 `inbox.nextStep` 会晚一步 | 改为在 `agent/pre-step` 里**改写 `decision.messages`**，置于本步最前 |
| B3 | 切出 MC 模式后**提示词再也不投**（0.1.4 前） | 切模式漏清投递台账 | `withdrawAgentsMdNotices` 清队列 + 清台账 + 划 `since` 线 |
| B4 | MC 模式下 `.whale-craft/AGENTS.md` 会在**任何**模式被宿主额外注入 | 宿主把 `AGENTS.md`/`CLAUDE.md` 当工作区指令文件候选，不受插件开关控制 | 行事准则改名 **`RULES.md`**（不在候选名单）；老文件自动迁移 + `.bak` 改名 |
| B5 | 用户投诉："为什么这台服务器上叫 'auth' 的记忆它有？"（2026-09-16） | 旧看门狗把私人账号名/昵称写进默认叫法，随开源副本公开 | 旧叫法系统整体删除；聊天判断只用 `watchdog-catalog` 中可见、可配置的修饰器规则 |

### C. 权限隔离系

| # | 现象 | 根因 | 修法 |
| --- | --- | --- | --- |
| C1 | 用户真机投诉："不是只暴露我们指定的工具吗！"——MC 模式里 `pwsh` 照样能用（2026-09-16） | `allowOtherTools` 为空时退化成"只 deny 自家管理工具"的黑名单 | 改成**无条件白名单**（`tools.restrict`）；删掉无意义的 `denyOtherTools` |
| C2 | 切出 MC 模式后白名单不撤销 / 提示词与游戏事件仍灌进普通会话（0.1.3） | 缺少撤销侧 | `liftMcModePolicy`（release restrict + 撤回提示行）；三个钩子（created/session-start/preset-selected）双向对账 |
| C3 | "标准模式没 pwsh"事故 | 撤销时**没撤回提示行**（用户看到的通知残留） | lift 里显式 `withdrawAgentsMdNotices` |

### D. 协议 / MC 版本兼容系

| # | 现象 | 根因 | 修法 |
| --- | --- | --- | --- |
| D1 | 连 1.21/1.21.1 进服成功、**1 秒后被踢**：`Failed to decode packet 'accept_teleportation'`（0.1.7） | `player_input` 包（26.2 加的按键上报）是**无条件**发的，但 1.21/1.21.1 没有这个包；protodef **未知包名不报错**，写出 `02 00 00`（id=0x00 空 body），被服务端当 `accept_teleportation` 解 → DecoderException | `#supportsPacket` 护栏（查 `minecraft-data` 协议表，带缓存；每 tick 复查防重连换版本）；查不到就记日志不发 |
| D2 | "幽灵在线"：被踢后 `bot.entity` 残留 → 死连接被报成"在线"（0.1.7 一并修） | `online` 只看 `entity` | `online` 加"连接没结束"条件（`_client.ended !== true`）；`status()` 标 `ghost:true` + 提示重新 connect；`requireBot()` 明确报错 |
| D3 | 某皮肤站登录一直 400（0.1.6） | `authenticate` 少了 Yggdrasil 必填的 `agent` 字段 | 补 `agent: {name:'minecraft', version:1}` |
| D4 | 离线账户用假 token 做 session join → `ForbiddenOperationException`（2026-09-17 真炸） | 离线模式不该走 session join | `sessionFlags(mode)`：offline 的 `haveCredentials/useAccessToken=false` |
| D5 | 顶号（同账号另开）连接失败 | `already connected|already logged` | 建连 <9s 时最多重试 4 次 × 3.5s |
| D6 | yggdrasil 库新旧回调不兼容 → 悬空 rejection | 老式回调调用方 vs 新 async 库 | `wrapYggdrasilServer` 兼容层 + `takeAuthJoinError` 捞错 |
| D7 | 进 Paper 26.3 约 **1.5 秒即被踢**：`Invalid move player packet received`（issue #10 / PR #11 @ProgramCX，2026-11-21） | **上游 mineflayer 的缺陷，不是本插件**：26.3 起服务端强制"每 tick 只允许一个位置包"，而该计数**只在收到 serverbound `client_tick_end` 时复位**；原版客户端 1.21.2+ 每个物理 tick 结束都发，mineflayer 4.x 从不发 ⇒ **任何** bot 都在第二个移动包上被踢（[mineflayer#4189](https://github.com/PrismarineJS/mineflayer/issues/4189)） | `src/minecraft/core.mjs` 新增 `wrapMovementTickEnd(bot)`：每次 `createBot()` 后包装 `client.write`，`position`/`position_look`/`look`/`flying` 原包**成功返回后**补发空 `tick_end`；按发包时的 `client.version` 换成协议号，**≥1.21.2（768）且 `play/toServer` 映射里确有 `tick_end` 才发**，旧版/未知数据一律禁发（protodef 对未知包名会静默编码，不能只靠 try/catch）；原包异常原样抛出、不补包，补包异常兜底；无定时器、不改重连/停止。自检 3 条（含真实 `minecraft-protocol` 序列化）。**边界：只对 Via 协商到 ≥1.21.2 的服有效，原生 26.3（协议 777）minecraft-data 尚无数据，仍连不上** |

### E. 状态同步系（0.1.7 集中修）

| # | 现象 | 根因 | 修法 |
| --- | --- | --- | --- |
| E1 | "连接断开了状态没有同步"——`mc_status`/状态条/AI 都以为还连着 | **三处一起撒谎**：core 不 emit 断线、会话不转发、看门狗也没收到断线事实 | core emit `offline {reason, willReconnect}` → 会话转进事件队列并交给 `WatchdogEngine`；不重连时由游戏会话统一关闭和通知；前端 `active` 认 `reconnecting`、状态条显示**"重连中…"**、`reconnectPending` 覆盖"正在尝试连接"窗口 |
| E2 | （历史；相关工具与补丁已于 2026-11-16 删除）"等到消息也不唤醒，空等特别久"——`mc_events {waitSec:120}` 把唤醒堵住 | 宿主 `agent.steer` 在**下一步 step 边界**消费，而 step 边界要等当前工具返回；等待把正在等的事堵住了 | 当时用 `src/wait.mjs` + `interruptWait` 修复；新版结构化队列不再阻塞等待，因此整套补丁已删除 |

### F. 工程 / 环境系

| # | 事件 | 要点 |
| --- | --- | --- |
| F1 | e2e 清场步骤**把用户刚加的认证服务器删了** | 立隔离规矩：`tools/isolate.mjs`（独立 state/memory + `WHALE_CRAFT_NO_PRESET_WRITE`） |
| F2 | 2026-09-30 `runDsh` 漏传 `DSH_HOME` → 一条 `dsh plugin add link:` **把生产 web profile 的 whale_craft 从 npm 版换成本地 link** | 规矩升级：env 显式传给**每一个**子进程，不依赖继承（见 dev-workflow.md §1） |
| F3 | 2026-09-30 仓库 `.git/` 的**松散文件（HEAD/config/index/hooks/info）全部消失**，只剩 `objects/pack` 与 refs | 已按"`git init` + `symbolic-ref HEAD refs/heads/main` + `remote add origin` + `git reset` 重建 index"恢复，历史一条不丢、`git fsck` 干净；**再犯=坐实是运行时某环节干的**——先抓现场（当时哪个 DSH/IDE 在动这个目录），别急着重克隆（pack 和 refs 通常都在） |
| F4 | 自检在中文用户名路径下 `EPERM: mkdir` 崩（2026-09-24，issue #1 附带） | `new URL(...).pathname` 会把非 ASCII 百分号编码（`%E4%B8%80…`）——自检里一律 `fileURLToPath` |
| F5 | 自建 preset 的工具组补丁**静默失效**（issue #1） | `agentPresets.list()` 是 async、探测时机/来源不对；必须用**同步 `svc.roots` 扫目录**判断"这个部署里有没有那个包" |
| F6 | "假绿"教训 | 集成断言测不到真实现时绿得毫无意义（preset 复制完要改 persona/关 shell 那两条）；有一条断言专门**打真路由**（真机 404 的教训） |
| F7 | `mc_lan` 扫网段被砍（0.1.5） | 用户定性"Windows 很鸡肋"同款逻辑：只保留"听局域网公告"这一件原版的事，恒定按时返回 |
| F8 | 提示词页两条多余提示被删（0.1.5） | "还没到投递时机 / 开关是关的"——UI 别替用户做多余解释 |
| F9 | `mc_kit_share` 被删（2026-09-16） | 它只是在调宿主**另装**的 `dsh-file-host`，不是插件自己的实现；"让用户看到文件"改走宿主 `present` + 本插件 `mc_kit_express`。自检留了"已移除 / 无文件服务器残留"断言防回归 |
| F10 | 26.2 按键上报兼容层（`player_input`）整体移除（2026-10-02） | 上游还连不了 26.2——mineflayer 4.39.0 的 testedVersions 只到 26.1；minecraft-data 3.117.0 只收了 26.2 的**元数据**、没有数据目录（`minecraft-data('26.2')` 为 null）。插件里的该层属于不完整支持 → 代码 + 自检断言整体撤掉，留"已移除"护栏防残代码；将来上游就绪，按 CHANGELOG 0.1.7 的方案（先查后发）重建 |
| F11 | 官方 dsh-desktop / 干净安装上插件 **`failed to import`**（issue #5，2026-10-04） | `index.js` 顶层**静态** import 两个 optional peer（`@deepseek-ai/dsh-tools`/`schemastery`）——包管理器永不装、desktop 上宿主包在 `app.asar` 里喂不进来 ⇒ 模块**链接期**失败（与 B1 的 dsh-llm 漏依赖同族，这次是"包在宿主里但插件解析不到"）。修法：两个包全部**可缺省**（`src/host/tool-def.mjs` 宿主优先/内置兜底；Config 拿不到 schemastery 就**不导出**、apply 自己兜默认值）。**本机 link 安装测不出来** ⇒ 新增"无宿主模拟"子进程自检 + CI 干净安装回归（已反证：改回静态 import 必红） |
| F12 | v4 会话格式下**提示词注入/看门狗唤醒整轮失败** + 看门狗 job 挂不上（PR #2 @swan3146 的真机实验；2026-10-04 核实并修） | ① `source.kind` 写死 V3 包装值 `'plugin'`，**v4 准入点名拒绝**（规范值 `plugin:whale_craft`，宿主 `createUserMessage` 对 source 原样透传不修正）；② jobs 的 `owner`/`caller` 只认**会话 id 字符串**（`resolveOwner()` 拿它查 agents 注册表 `agents.get(session)`、`assertAccess()` 按 `job.owner.id === caller` 比对）——传 agent 对象 ⇒ job 挂不上（静默降级"无 job 模式"）、kill 被判"别人的 job"。两条都拿 desktop 0.2.0-rc.2 的 `app.asar` 逐字核对过（本机会话文件即 `session.v4.jsonl.zstd`）。修法：两处 source 改 v4 规范值；start/kill/list 全改传 `agent.id`，拿不到 id 不挂无主 job |
| F13 | 部分 DSH 版本上**切不进 MC 模式**：`persona … invalid config: - $text missing required value`（0.1.3） | persona 的"人设正文"字段名**跨 DSH 版本变过**（老版 `text`、新版 `prefix`），而 `ensureMcPreset` 此前写死 `prefix`。修法：键名**跟着该部署自带的源 preset 走**（源用 `text` 就用 `text`），只替换正文值、绝不新增对方 schema 里没有的键；认不出结构就一行都不动并记日志。启动自检对**插件自建的** preset 做键名核对与自动修复（`MC_PRESET_SPEC` 升版会重建），手写/改过的那份一律不碰 |
| F14 | **从 npm/registry 安装（非 link）的插件一律 `failed to import`**、整个不激活；**本机 link 调试却正常**（2026-10-06；issue #5 里 @Pub-Polaris 已顺带点出） | 宿主 `dsh-app-boot` 用 `ResolutionRouter` 补丁了 CJS `Module._resolveFilename`；其 `routeScoped()`（`lib/index.js` 约 1422 行）**对 link 层提前 `routeLinked` 返回、只有非 link 层**才走 `for (const p of createRequire(parent).resolve.paths(name))`。而 `readable-stream@4` 里是 `require('process/')`（**尾部带斜杠**，它留给打包器的写法）——普通 Node 把 `process/` 当内置 `process`，但 `resolve.paths('process/')` 返回 **null** ⇒ `for...of null` 抛 `TypeError: createRequire.resolve.paths is not a function or its return value is not iterable`。插件加载 mineflayer（依赖链含 readable-stream）时即炸 ⇒ bundle 拿不到 fiber、宿主只报一句 `failed to import`（本机 link 安装测不出）。**宿主 bug、与本插件无关**（issue #5 里已单独报给 DSH）。修法：`src/host/resolver-shim.mjs`（`index.js` 首条 import，必须早于 core.mjs）包一层 `_resolveFilename`，只在该 TypeError 时兜底 |
| F15 | `mc_kit_memory` 被删（2026-10-07） | 与宿主受限文件工具（read/write/edit/glob/grep/read_image，guard 已限在 `.whale-craft/` 内）功能重叠 —— **删工具不删模型**：固定目录、README 索引、`MemoryStore`（`src/memory.mjs`）与自检单元测试保留（索引注入见 F16）。自检改留 "mc_kit_memory 已移除" 断言防回归。已知缺口（等宿主补）：宿主暂无删文件工具、无二进制 `put` |
| F16 | README 记忆索引的**自动注入**被删（2026-10-07，紧随 F15） | 用户："把 readme.md 自动注入也移除掉吧。"——工具删掉后，那条每会话注入的索引（`memoryIndexText` → `.whale-craft/README.md` 插件提示行）也随之去掉。保留的只有**目录约定**：固定 `.whale-craft/`、`README.md` 由 agent 按 RULES.md 自行阅读/维护。注入条数 3→2（行事准则 + 版本提示）。连带清掉：`memoryIndexText`、`reconcileNotices` 的第 ④ 项、`noticeRelCandidates` 的 README 行、diag 的 `memoryIndex`/`memory-index` 键、能力探针的 `memory-index`。自检改留 "记忆索引不再自动注入（memoryIndexText 已删）" 断言。`MemoryStore.indexText/renderTree/list` 自此无生产消费方（保留为库） |
| F17 | 新增 `mc_kit_fs`（文件系统：copy/move/delete/make_dir，2026-10-08） | 补 F15/F16 之后缺的"删文件/目录、复制二进制、建目录"（宿主受限文件工具没有这些）。**用户拍板三条**：① 沙箱按模式——MC 限 `.whale-craft/`、MC+ 放工作区（相对路径基准=工作区根）；② **符号链接保留为链接、不跟随**；③ 末尾 `/*` 通配只选**直接**子项、`to` 不存在自动建；受保护文件/凭据**一律拒删**（通配命中则跳过报告）。实现：新 `src/files/fsops.mjs`（纯函数：包含式校验 + 父链 realpath 复查防越界链接；`cpSync{dereference:false,verbatimSymlinks:true}`；delete 走 `lstat`）为**权威防线**，guard 新增 `mc_kit_fs` 分支（沙箱 + 受保护/凭据）为**第二道锁**；`protected.mjs` 提出 `CREDENTIAL_PATH_RE`/`SECRETS_DIR_RE` 供 guard 与 fsops 共用。自检留：fsops 单测（通配/符号链接保留/越界拒/受保护拒）+ guard 越界/凭据/受保护断言 |
| F18 | MC 模式工具面按 `dsh-tools.md` 扩（2026-10-08） | 用户把 DSH 官方工具逐条标了 +/−/?（`dev-docs/tools/dsh-tools.md`），要"践行"。**本版把标 + 的宿主工具放进 MC 模式**：文件检索 `glob`/`grep`、后台任务 `job_list`/`job_output`/`job_kill`、目标 `get_goal`/`create_goal`/`update_goal`、待办 `todo_write`；**同时把 `present` 移出**（用户："免得误导 agent"，交付走 `mc_kit_express`）。子代理 / 联网 / 技能本轮**按用户要求视作 −**，不开放。两处一起改：① 组成 `presets/minecraft.patch.yml` 补挂 `tool-fs-search`/`tool-goal`/`tool-todo`、去掉 `present`（`tool-todo` 的 `allowParallelInProgress`、`tool-fs-search` 的 `sampleOverCapGlobResults` 是无默认的必填 config，照 standard 给值）；② 运行时白名单 `index.js` 新增 `MC_EXTRA_HOST_TOOLS` 纳入 `wanted`、去掉 `MC_PRESENT_TOOL`（判定保留供 guard 兜底 + allowOtherTools）。`MC_PRESET_TOOL_GROUPS` 同步加三组去 present、`MC_PRESET_SPEC` 7→8（重建插件自建的 preset）。文件工具仍 jailed `.whale-craft/`（glob/grep 也被 ③ 限在记忆夹内）。 |
| F19 | 记忆根的两级重定向被删（2026-10-08） | 用户看到 mc_kit_fs 报错里的 `E:\…\.dev\home\memory`，质问"哪来的记忆文件夹？不是一直说的工作区下的 `.whale-craft` 吗"。根因：`memoryRootFor` 有两级覆盖 —— env `WHALE_CRAFT_MEMORY_DIR`（`tools/dev.mjs` 起调试实例**默认**注入 `.dev/home/memory`）+ 全局配置 `config.memoryDir`。用户定调："**完全移除**，就是工作区下的 `.whale-craft`，调不调试都一致；调试就用一个专门的调试工作区；从来都需要工作区。" 改法：`memoryRootFor(cwd) = cwd ? join(cwd,'.whale-craft') : null`（**无兜底目录**，无工作区的路径自行退化/报错）；删全局兜底记忆库 `const memory = memoryFor(null)`（扩展 api 改拿 `memoryFor`，capabilities 的 memoryDir/agentsMd 无 cwd → null、不崩）；`wsCfgValues(null) = {}`、`wsCfgPatch` 无 cwd no-op；`mc_kit_image`/`mc_kit_express` 无工作区直接抛；guard 的文件 jail（③）与 `mc_kit_fs`（③′）无 cwd → **fail-closed 拒绝**（protectedHit 无根返回 false）。`tools/dev.mjs` 去掉 env 注入与 `--shared-memory`、`tools/isolate.mjs` 去掉 env（改用"独立临时工作区"）；`selfcheck` 改用 `mkdtemp` **临时工作区**当 cwd、删掉所有"临时删 env 让记忆跟工作区"的 save/restore 块、guard 测试 agent 补 cwd。删 `config.memoryDir`（DEFAULT_CONFIG / getter / validate / mc_admin_config 描述 / 文档）。 |
| F20 | `mc_kit_fs` 按修订规格重做（2026-10-08） | 用户修订了 fs 工具的文档/描述，并转来 AI 的实测问题：① move 不自动建目录；② `to` 含 `*` 报错难懂；③ `copy x.md → dir/` 造出名为 `dir` 的文件；④ 守卫大小写敏感；⑤ `make_dir` 含 `*` 按字面量建；⑥ delete 不存在 → 原始 `ENOENT`；⑦ 失败有副作用；⑧ "完成 N 项"口径不清；⑨ 错误透出 Node/Windows 本地化（乱码）。改法（`src/files/fsops.mjs` 重写 + `index.js` 的 `execute` 改成"**先做全部预检成 plan、全过才执行**"）：`to` 以分隔符结尾=放进该目录、否则作为目标名（已是目录则合并）、`from` 通配时 `to` 必须带分隔符；新增 `overwrite`（默认 false，已存在即报错）；copy/move 都 `ensureParentDir`；`resolveTarget` 拒末尾 `/.`；错误统一译成中文（`CODE_ZH` 映射系统错误码，不吐原文）；路径比较 Windows 大小写不敏感（`samePath` + guard 里的 `pk()`）；`make_dir`/`to` 含 `*` 明确报错；返回 `overwrite`/`skipped` 计数并写清口径。自检加了一整组对应用例（含"预检失败零副作用"）。 |
| F21 | 新增 `mc_kit_rules`（规则策略只读查询，2026-10-12） | 用户先在 `dev-docs/prompt/tool_descriptions.md` 里给 `mc_command` / `mc_kit_web_fetch` 各加一行"用 `mc_kit_rules{type:…}` 获取放行列表"，再要工具本体。缺口：MC 模式**看不见 `mc_admin_config`**（管理工具被白名单摘掉 + guard 硬拒），但助手要正确用 `mc_command` / `mc_kit_web_fetch` 就得知道"当前放行了什么"——只能猜。做法：新增 `mc_kit_rules{type}`（`type` 必填，**只读**），按 `type` 回**同一份** config（`pluginConfig.get`）的当前生效值，改完立即反映：`command` → `commandWhitelist` + `allowAllCommands`；`web_fetch` → `webFetchEnabled` + `webFetchDomains`/`allowAllFetchDomains` + 内容类型三开关（含内置图片格式 `WEB_IMAGE_FORMATS`）。**不给改**（改仍走普通会话的 `mc_admin_config`）。`mc_kit_*` 前缀 ⇒ 自动进 MC 白名单、非 MC 模式被 deny + guard 拒，无需额外接线。自检：注册/参数形状断言 + 两个 type 的功能断言 + 未知 type 报错。 |
| F22 | 公网 / 局域网部署下「MC设置」整页不可用（2026-11-07） | 信任栅栏仍在读 DSH **0.2.0-rc.2 的 `webRuntime` 服务**（0.2.1 起已删除）⇒ `liveTrustedHosts()` 恒为 `[]`，`/api/mc/*` 只认回环 Host。反代保留公网域名时所有请求 403（首屏 `accounts` 失败 ⇒ 整页报错）；反代改写 Host 时 GET 能过，但带 Origin 的 POST/PATCH 仍因 host 不一致 403。修法：改读宿主 `connection.trustedHosts`（权威来源，`webStartup` 只作就绪前兜底），并按宿主语义放行 `webServer.host` 绑定地址、按 Origin 协议归一化默认端口。自检新增四条真路由断言：可信主机 / 同源 Origin / 跨源 Origin / 绑定地址 |
| F23 | `--public-url` 子路径部署下 MC 设置仍不可用（2026-11-07，紧随 F22） | 客户端所有 API 请求写死根绝对路径 `/api/...`；DSH 0.2.2 的前缀部署（`document.baseURI` = `https://host/prefix/`）下会绕过前缀、打到域名根。修法：新增 `apiUrl()` 把路径按 `document.baseURI` 解析（`apiFetch` + 5 处直接 `fetch` 全部覆盖）；「当前地址」改报 `clientBase`（应用根**含前缀**，旧客户端的 `clientOrigin` 仍兼容）。自检：静态断言“无根绝对 `/api` fetch / apiUrl 用 baseURI”，以及 clientBase 前缀保留、旧别名、跨 host 拒绝 |
| F24 | DSH 0.2.2-rc.1 上「MC+模式」**无法识别**（2026-11-08） | `presets/minecraft-plus.patch.yml` 是 standard 的手抄副本（取自 0.2.0-rc.2）。0.2.2-rc.1 删除了 `dsh-tool-subagent-control/list-agents` 行（还改了 subagent 配置、新增 time-context/tool-schedule/tool-plugin-market）；旧副本仍引用它 ⇒ 宿主 `agentPresets.list()` 回 `broken: "tool-subagent-list-agents (…/list-agents): never started"` ⇒ 整份 preset 挂载失败，`composedPreset()` 为空，插件的 `isMcPlusAgent` 永远 false。修法：照 0.2.2-rc.1 的 `standard.patch.yml` 重抄组成（保留 MC persona 与本 preset 元数据）；`apply()` 启动 3s 后查一次 roster，遇到本插件的 preset `broken` 写日志，避免再次静默。真机验收：重查 `agentPresets/list`，`minecraft-plus` 不再带 `broken` |
| F25 | **文件分享整体移除**（2026-11-08，用户定） | 用户确认回复里 `![说明](.whale-craft/.out/x.png)` 的原生内嵌效果很好，且 DSH 自带固定系统提示 `@deepseek-ai/dsh-deliverable-file-references`（web/SDK/桌面均挂载）本来就引导 `![Description](<path>)` + `present`，与插件的 `.express` + `mc_kit_express` 引导冲突。决定**彻底撤下**：删 `mc_kit_express`、`.express/` 发布区、`/api/whale-craft/express/*` 路由、桌面独立端口服务（`src/express.mjs` / `src/express-server.mjs`）、四套 express 配置与 MC设置「文件分享」页；`PluginConfig.migrate()` 清理旧键。替代：图片写工作区（默认 `.out/`）并在回复内嵌；非图片/文件卡片用宿主 `present`（MC 模式重新放行，guard 限本会话工作区）。代价：不再提供"外部可访问链接"。自检改为断言分享路由/工具/页面已删干净、`present` 在 MC 白名单、preset 含 `dsh-tool-present` |

## 3. 设计决策记录（"为什么这么设计"）

| 决策 | 理由 |
| --- | --- |
| 事件唤醒只走 `mc_watch` **一条通道**、注入是"插件提示行" | 用户明确要求：**提示词注入，不模拟用户发言**。`source:{kind:'plugin:whale_craft',form:'notice'}`（v4 规范值）被宿主渲染成折叠一行；`agent.followup`/queue 类通道写死 `{kind:'user'}`，禁用 |
| 看门狗挂宿主 **job**（`kind:'mc-watch'`，整局存活） | 宿主任务条可见、可被"强制停止"；宿主 kill job → `cancel` → disarm 兜底 teardown，不会留孤儿 |
| 行事准则叫 `RULES.md` 而不是 `AGENTS.md` | 避开宿主对 `AGENTS.md`/`CLAUDE.md` 的自动注入（不受插件开关控制）；改名后注入只剩插件一条、且只对 MC 模式生效 |
| **连接参数全在 `mc_connect` 工具里**，Config 只留行为配置 | AI 按用户指令/记忆决定连哪；Config 无凭据可泄露；旧字段保留为 deprecated fallback |
| ~~发布区地址用**工作区 uuid** 指代~~ | 该设计随文件分享于 2026-11-08 移除（见 F25） |
| ~~`.out/` 与 `.express/` 分离~~ | 该设计随文件分享于 2026-11-08 移除（见 F25）；`.out/` 仍是默认出图目录 |
| 分享模式砍到只剩 `off`/`online`（砍 `local`） | 前端只认绝对 http(s) 地址，本地路径既点不开也内联不了——留着只会误导 |
| 记忆目录 `create:false`，只在两个时机建 | 不在用户没玩 MC 的普通会话里乱建 `.whale-craft/` |
| `mc_give` 走协议级 `set_creative_slot` | 创造模式即可用，**不需要 OP**；也绕过指令白名单 |
| `mc_sequence` 上限 64 步 | 让模型做"连串动作"比让它写脚本稳；步数上限防失控 |
| （历史，已废止）事件队列与看门狗留档**分家** | 旧 `sess.events` 已于 2026-11-16 连同 `mc_events` 删除；事件统一进入游戏会话绑定的 `WatchdogEngine` |
| 按工作区设置统一收进 `<工作区>/.whale-craft/config.json`（2026-10-03） | 提示词三开关原来存**全局**，而「MC设置」弹窗本身按工作区门控、RULES.md 也按工作区 —— 语义错位；版本标记原来是独立 `.rules-version` 文件。合并成一个文件后：保护语义统一为**可读不可写**（与 RULES.md 一致；散落的 `isAgentsMdPath`/PLUGIN_FILES 判定收编进 `src/files/protected.mjs`）、写入原子（tmp+rename）、坏文件只读不写、未知键保留；旧数据（`.rules-version`、全局旧值）在建档时一次性迁移，**写后回读校验通过才删**旧标记 |
| 「MC模式」「MC+模式」改为包内**声明式 preset**（`presets/*.patch.yml`，经 `dsh.bundle.patch` **数组**挂载） | DSH 0.2.0-rc.2+ 有 preset 注册表：装好即出现在模式列表、用户可用 Web 编辑器按行 id 覆盖组成。工具暴露按 `mcModePresets`/`mcPlusPresets` 判**三档**（其他模式用 `restrict({deny})` 摘掉 `mc_*`/`mc_kit_*` + guard 硬拒双保险，`mc_admin_*` 保留）。旧宿主的目录式自举曾暂留；0.2.0-beta.4 将最低版本提高到 DSH 0.2.2-rc.1 后已删除，仅迁移清理旧 `ensureMcPreset` 配置键 |
| `mc_ping` **不用**上游 `mc.ping()`，自己走一遍包序 | 上游 `ping()` ① **不暴露 client**：想在超时时真掐掉连接就得覆盖 `options.connect`，而 `ping.js` 结尾正是 `options.connect(client)` —— 覆盖掉它 = 谁都不建 socket（四种场景全只能干等硬超时）；② 它的超时是 `closeTimeout`，默认 **120 秒**，对一次工具调用太长。改法：用同一套底层（`Client` + `states` + `tcpDns`）自己发握手 + `ping_start`，**超时与清理自控**（默认 5 秒、上限 30；无论成功/失败/超时都 `end()` + `destroy()`） |
| 心跳默认**关**（300s） | 防睡死是可选需求；默认关省 token。开启才走心跳文案 |
| 唤醒矩阵多数"被动"事件默认关（pushed/捡物/上下线） | 太频繁，只记录不唤醒；现统一用 `mc_watchdog_queue` 查看 |
| 超时守卫定时器**故意 unref/不 unref** | `withTimeout` 守卫**不 unref**（否则只剩它跑时进程提前退出）；observer timer 可 unref；`disconnect` 宽限计时器**不 unref**（要等完） |
| 宿主包（`dsh-tools`/`schemastery`）**可缺省**，不塞进 `dependencies` | 塞 dependencies 会在 profile 里装出**第二份** Tool/schema，破坏"全进程单实例"语义（这正是它们当初被改成 optional peer 的原因）；宿主拿不到时用自带等价实现兜底，编译形状与报错文案**逐字对齐宿主**、由"无宿主模拟"自检钉死 |
| `check-core` 抓"私有字段一致性" | 大文件少换行 → V8 提前结束 class → 报误导性错误；`config.mjs` 两行粘连只有动态 import 才炸 |
| selfcheck 末尾恒 `exit(0)`、几乎不用 assert 库 | 设计成"人可读的 ✅ 清单"；只有 apply() 抛错才红——它定位是**回归护栏 + 文档**，不是严苛测试框架 |
| 用 monkey-patch 宿主 `Module._resolveFilename`（`src/host/resolver-shim.mjs`）绕过 DSH rc.2 的 resolver bug | 宿主 `routeScoped` 对**非 link** 插件的 `require('process/')` 会崩，导致 registry 装出的插件整个不加载；bug 在宿主、我们改不了，而 registry 安装是主要分发方式。shim **只在原函数抛该特定 TypeError 时**兜底、其余请求逐字透传；属临时手段，宿主修好后删除（见 F14 与 §4 待办） |

## 4. 待办 / 已知边界

- 微软正版登录未实现（只有离线 / Yggdrasil）。
- **待办（官方实现已存在，删除前须做干净安装验证）**：① `src/host/user-message.mjs` 的 `builtinUserMessage` → 只保留 `@deepseek-ai/dsh-llm.createUserMessage`；② `src/host/tool-def.mjs` 的内置编译/校验器 → 只保留 `@deepseek-ai/dsh-tools.defineTool`；③ `index.js` 的 Schemastery 动态 fallback → 只保留官方 schema。三项当初解决的是 **npm/desktop 包隔离导致宿主包解析不到**，不是旧 API 缺失；只有 registry（非 link）安装与 desktop 干净 profile 都能稳定加载这些宿主包，并且 CI 覆盖该部署形态后才能删除。删除时同步移除“无宿主等价实现”自检及 F11 对应说明。
- online 分享模式的 `base` 不做连通性自检（填错只有用户能发现）。
- `mc_move/mc_act/mc_build` 官方定性"不成熟"（版本硬提示词里让 AI 优先 `mc_command`）。
- 工具描述与文档目前中文。
- 能连的 MC 版本取决于依赖里的 mineflayer（想连新版本可自行替换）。
- **🔴 待办（等 DSH 修好 F14 的 resolver bug 后）**：删掉 `src/host/resolver-shim.mjs` + `index.js` 首条 `import './src/host/resolver-shim.mjs'`（连同 `src-modules.md` §16b 与本节这条），并记一条 CHANGELOG。判据：**registry（非 link）安装的插件加载 mineflayer 不再 `failed to import`**。
- **🔭 观察项（上游 mineflayer #4189，见 §2 D7）——需要定期回看**：该 tick_end 兼容层是**给上游打补丁**，不是本插件的正式能力。
  - **上游修好即拆**：判据 = mineflayer 在自己的 tick 循环里发 `client_tick_end`（[PrismarineJS/mineflayer#4189](https://github.com/PrismarineJS/mineflayer/issues/4189) 关闭/合并）。届时删除 `src/minecraft/core.mjs` 的 `wrapMovementTickEnd` 与其调用、`selfcheck.mjs` 的 3 条 tick_end 断言、`dev-docs/movement-tick-end.md`、`src-modules.md` 对应说明，并记一条 CHANGELOG。
  - **上游补数据即复验**：minecraft-data 收录 26.3（协议 777）后，确认 `mcData(777)` 非 null 再谈"支持原生 26.3"。
  - **静默失效风险**：这层靠 `catch {}` 降级，`minecraft-data` 协议表结构一变就悄悄不发包、**不报错**——升级依赖后必须跑 `node selfcheck.mjs` 看那 3 条断言（见 dev-workflow.md §6.1）。
