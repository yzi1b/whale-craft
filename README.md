<div style="display: flex; flex-direction: column; align-items: center;">

# Whale Craft / 鲸鱼工艺

<img src="docs/icon.png" alt="A very beautiful icon of this project" style="max-height: 96px;">

![CI](https://github.com/yzi1b/whale-craft/actions/workflows/ci.yml/badge.svg) ![Minecraft - 26.4.1](docs/mc-version.svg) ![npm - v0.2.0-beta.4](docs/npm-version.svg)

**[English](#english)** | 中文

</div>

**让 DSH 玩 MC** —— 一个 DSH（DeepSeek Harness）原生插件
把一台无头 Minecraft 机器人（mineflayer）跑在 DSH 进程里，让它进入到MC服务器中，通过工具调用与世界和玩家交互，完成创造、生存任务。

> ⚠️ **本项目即将迁移**
>
> whale-craft 将不再发布 0.2.0 正式版。下一次发布正式版时，版本号将直接跃升至 `1.0.0`。同时，插件包名将由现在的 `whale_craft` 改为 `@whale-craft/dsh-plugin`。旧 `whale_craft` 包将会标记为过时。请做好迁移包名的准备。本次 beta.4 仍使用现有包名和仓库。
>
> 另外，本插件仓库将在 1.0.0 正式发布时迁移至 `github.com/whale-craft-dev/dsh-whale-craft`。
>
> 以上内容不包含任何发布 1.0.0 正式版时间的承诺。正式版发布前是否还有其他测试版发布尚不确定。正式版发布前不会进行迁移。

- 🎮 **每会话一个独立机器人**：不同对话可以连不同服务器、用不同账号，互不干扰
- 👀 **看到这个世界**：地形图、高度图，以及方块、实体探索工具，帮助AI了解这个世界
- 🔔 **单代理+看门狗**：一个主代理负责决策，看门狗接收和记录游戏事件，按当前任务的配置提醒或打断助理，例如响应玩家召唤
- 🧠 **长期记忆**：`<工作区>/.whale-craft/` 文档树，由助理自动维护，保证工作、冒险的可持续性
- 🖥️ **友好的 UI**：游戏状态条、停止按钮、MC设置，以及一键连接到MC，简单易用
- 🔒 **账户安全**：支持离线账户、第三方皮肤站账户。凭据写在宿主配置中，AI不会直接拿到，使用类似“凭据管理器”的机制进行操作
- 📢 **提示词调优**：插件内置提示词，为游戏交互、记忆管理和建筑提供指导。

> ⚠️ **当前为预览版 `0.2.0-beta.4`**
>
> 预览版，要求 DSH **0.2.2-rc.1 及以上**。低版本不再兼容，仅保留用户数据迁移。**预览版可能存在未知问题，如遇到请向我们反馈。**
>
> ⚠️ **破坏性变更**
>
> 相较于 *0.1*、*0.2.0-beta.3* 存在破坏性变更，如果你从先前版本升级，请仔细阅读[变更日志](CHANGELOG.md)。

---

## 开始使用

1. 创建新对话，选中或新建一个工作区，选择“MC模式”；
2. 点击“连接到MC”按钮，选择好游戏账户，输入服务器地址并点击“连接”，或者点击连接到一个局域网服务器。
3. 在对话窗口下命令，或直接在游戏里聊天。

---

## 要求


| 项   | 要求                                                                    |
| ---- | ----------------------------------------------------------------------- |
| DSH  | 版本 `>=0.2.2-rc.1 <0.3.0`                                              |
| Node | ≥ 24.9.0（与 DSH 要求一致）                                             |
| 可选 | npm `sharp`（SVG→PNG 光栅化）用于 `mc_kit_image` 的渲染，不影响其它功能 |

---

## 安装

本插件包名为 `whale_craft`。

### DSH 插件管理

在 DSH 主界面找到“插件”，点击打开插件页面，点击“添加插件”按钮，在输入框中输入 `whale_craft@^0.2.0-beta.4`，点击安装。

安装完成后，在插件详情页面中点击开关，将插件启动。

### 手动安装

> 此处 profile 以 web 为例。DSH Desktop 的 profile 为 desktop，如果你使用了自己定义的 profile，情况有所不同。

在手动安装前，建议关闭 DSH。DSH Desktop 需要完全退出。

从 github 仓库安装：

```bash
dsh plugin --profile web add github:yzi1b/whale-craft
```

从 npm 安装：

```bash
dsh plugin --profile web add whale_craft@^0.2.0-beta.4
```

安装完成后再启动 DSH。

---

## MC模式 / MC+模式 与权限隔离

> 不止是权限隔离，有限的工具暴露可以让 AI 更专注于 MC 交互。

| | MC模式 |	MC+模式 |
| --- | --- | --- |
| 工具面 | 只提供与MC游戏有关的工具，以及其他必要的工具 |	额外提供标准模式下的所有工具，如运行命令 |
| 文件工具边界	| 只允许操作工作区下.whale-craft 子目录内的文件 |	允许操作工作区所有文件，权限放开后允许操作所有文件 |
| 提示词注入 | 内置英文片段，可选注入工作区根目录的 `AGENTS.md` | 同左 |
| 看门狗 / 长期记忆 / MC设置 |	✓ |	✓ |

除这两个模式外，其他模式不再暴露  MC 游玩相关工具，MC 管理工具除外。

## 落盘位置


| 东西               | 位置                                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| 全局配置           | `$DSH_HOME/whale_craft/config.json`                                                                           |
| 账户元数据         | `$DSH_HOME/whale_craft/accounts.json`                                                                         |
| 插件日志           | `$DSH_HOME/whale_craft/logs/whale-craft.log`（可用 `MC_LOG` 覆盖）                                            |
| 会话锁（连服期间） | `$DSH_HOME/whale_craft/.instance.<会话>.json`                                                                 |
| 记忆 | **`<会话工作区>/.whale-craft/`**，包含 AI 维护的 `README.md` 索引及文档、图片等文件 |
| 工作区配置 | `<会话工作区>/.whale-craft/config.json`。设 `injectWorkspaceAgentsMd` 为 `true` 可额外投递工作区根目录的 `AGENTS.md` |

> 记忆是**按会话工作区**的，与插件装在哪、DSH 装在哪都无关。

## 开发与自检

```bash
npm run typecheck             # 严格检查全部 TypeScript；旧 JS/MJS 暂不启用 checkJs
npm run build                 # 编译 TS → dist（含声明文件与 source map），并加载产物烟测
node tools/check-core.mjs     # 全树 JS/MJS/TS 语法 + 动态 import + 私有字段一致性
node selfcheck.mjs            # 800+ 条离线断言（含 Node 原生加载 .ts；不连 MC）
npm run check                 # 提交/发版前完整流水线：typecheck + check-core + selfcheck + build
node tools/check-standalone-import.mjs   # 干净环境回归：pack → 独立目录 install → import 必须成功（慢，CI 跑）
npm run dev:types             # 持续类型检查；另开终端运行 npm run dev:web 做隔离实例调试
```

新模块一律使用 `.ts`。Node ≥24.9 原生执行可擦除类型语法，源码直接参与调试；禁止 `enum`、`namespace`、
参数属性等需要生成运行时代码的 TypeScript 语法（`erasableSyntaxOnly` 会拦截）。旧 `.mjs` 按模块逐步迁移，
共享的 JSON、坐标、会话和看门狗事件类型从 `src/types.ts` 引用。

`selfcheck.mjs` 覆盖：工具面与参数、每会话实例隔离、超时/中断、放置判据（与 `minecraft-data` 真值表比对）、
看门狗唤醒投递与 job 结算、未签名/系统位置聊天的识别、工作区初始化与文件路径穿越防护、**设置 HTTP 真路由与信任栅栏**、
账户库与凭据隔离、配置校验、
提示词片段去重与压缩补投、声明式 preset 挂载、游戏会话关闭与看门狗同步结算、
依赖面（含"`vec3` 与 `mineflayer` 必须是同一份"这类运行时断言），以及客户端 bundle 的静态检查。

CI（`.github/workflows/ci.yml`）在 **Ubuntu 和 Windows 上均使用 Node 24**，各跑一次类型检查、语法检查、自检和构建；
「打包产物」job 等两平台检查通过后，用 Node 24 构建并执行 `npm pack`，不重复完整自检，再核对 tarball 里该有的文件都在、且没混进 `node_modules` / 日志 / 账户，
再跑一遍 **干净环境回归**（pack → 独立目录 `npm install` → `import('whale_craft')` 必须成功 ——
本机 link 安装永远测不出「宿主包解析不到」，只有干净安装复现得了用户环境，见 issue #5）。

发布走 tag（`.github/workflows/release.yml`）：`git tag v0.2.0-beta.4 && git push origin v0.2.0-beta.4` →
使用 Node 24 跑 `npm run check` + 校验 tag 与 `package.json` 版本一致，再 `npm pack` 并把 zip 挂到 GitHub Release
（正文取 `CHANGELOG.md` 里本版本那一节），最后**发 npm**（用仓库 secret `NPM_TOKEN`）。
GitHub 发布使用普通 Release 并设为 Latest，以显示在仓库首页；是否为测试版由版本号（如 `beta`、`rc`）和发布说明表达。npm 发布仍沿用 `latest` 标签；本机发布时可用 `--tag next` 指定其他标签。
发版工作流和本机发布脚本已先检查，再用 `npm publish --ignore-scripts` 避免重复；直接运行 `npm publish` 时由 `prepublishOnly` 执行完整检查。

- 🔴 **npm 那步是"先探再发"**：仓库里配了 `NPM_TOKEN` 才发；**没配就明确跳过**（只发 Release，工作流照样绿）。
  加 secret 的位置：仓库 **Settings → Secrets and variables → Actions → New repository secret**，
  名字必须是 `NPM_TOKEN`，值是 npm 的 Automation token。
- 也可以**在本机手动发**（不依赖任何 secret）：`npm login` 后跑 `npm run publish:npm`
  —— 前置校验、失败即停、默认要确认，细则见 `agent-docs/release.md`。
- **每个版本改了什么**见 [`CHANGELOG.md`](CHANGELOG.md)（`0.2.0-beta.4`：新游戏会话与看门狗、片段提示词、一键停止、重连修复，并要求 DSH 0.2.2 / Node 24.9；`0.2.0-beta.3`：新增联网搜索 / 网页抓取 / 规则查看 / 文件系统工具、
  MC 模式工具面调整，修 DSH 0.2.1-rc.2 上新建会话报错；`0.2.0-beta.2`：修新 DSH 上装不上 / 跑不起来、
  新增 MC+模式、连接类工具收口；`0.1.7`：修 1.21/1.21.1 进服掉线、断线状态不同步、`mc_events` 等待堵住唤醒；
  `0.1.6`：修皮肤站登录 400；`0.1.5`：修"连不存在的服把整个 DSH 搞崩"、`mc_lan` 只留局域网公告、新增 `mc_ping`）。

---

## 已知限制

- **微软正版登录未实现**（只有离线 / Yggdrasil 皮肤站）。
- **图片直接在对话里显示**：助手把图片写到工作区（默认 `.whale-craft/.out/`），回复里用 `![说明](.whale-craft/.out/x.png)` 即可内嵌（宿主原生文件渲染，web / 桌面 / 反代子路径都适用）。**不再提供对外分享链接**；非图片文件需要单独交付时用宿主的 `present`。
- **网页抓取默认是关的**：MC 模式的助手默认**不能抓网页**（MC+ 模式本身就有抓取工具；联网搜索另见「MC设置 → 联网搜索」，默认开）。
  要开放，去「MC设置 → 联网搜索 → 网页抓取」打开「允许网页抓取」，并按需填写**允许抓取的域名表**
  （一行一条，支持精确名 / `*.example.com` 通配 / `/正则/` / `*` 全部；默认放行 `minecraft.wiki` 及其子域），
  或直接打开「允许所有域名」。下面还有「允许的内容类型」三个开关（默认都开）：**网页 HTML**、**文本**（纯文本 / JSON / XML，含 SVG）、
  **图片**。三类都走插件**自己**的抓取（不依赖宿主），**一次请求**；**图片只支持 png / jpeg / gif / webp 四种**（别的格式一律算不支持），
  模型有视觉时直接把图给它看，也可以用 `dist` 参数把它存成文件。
  🔴 抓取**只能访问公网地址**（内网 / 本机 / 本机服务地址一律拒），图片同样；**不支持代理**（宿主有代理配置时也走直连）。
- 用户文档与工具描述以中文为主；内置提示词片段使用英文。
- 游戏协议栈随插件安装。[mineflayer-beyond](https://github.com/whale-craft-dev/mineflayer-beyond) 在 Mineflayer 4.39.1 基础上增加 Minecraft Java 26.2、26.3、26.4 和 26.4.1 支持。用 `mc_capabilities` 查看当前安装支持的版本。

## AI 使用声明

本项目大量代码由 AI 生成。作者不保证代码的安全性与可靠性，也不对人工审查作出任何承诺。使用或衍生开发即表示你已知情并自行承担相关风险，同时遵守项目许可证与贡献指南。

项目作者不对使用本项目代码产生的安全问题或其他问题负责，只是接受相关反馈，并在能力范围内优化和修复，不承诺响应时间或修复结果。但是，有意制造漏洞、注入后门甚至实施攻击的情况，不适用此条免责。

项目积极接受人工编写和 AI 生成等各种形式的贡献，同时保留视具体情况接受或拒绝贡献的权利。我们坚决反对人身攻击、歧视、骚扰，以及因开发方式不同而进行的极端批判。是否使用 AI，不应成为攻击他人的理由。

在适用法律允许的范围内，项目按具体开源许可证发布。贡献者提交内容即确认其有权按该项目许可证发布相关内容。AI 生成内容的可版权性因法域而异，本项目不对其版权归属作额外保证。特殊情况另行说明。

### AI 模型与工具

我们在此统一公示开发过程中使用的 AI 模型与相关工具。我们没有在代码注释、提交信息中，或按贡献者、子模块逐一标注相关信息的承诺和要求。

由于模型具体版本可能未知、开发工具版本不固定，也可能频繁更换或短期使用某些模型和工具，公示信息不能保证完全准确、毫无遗漏，恕不另行声明。

贡献者提交的更改达到一定规模时，需要更新此处信息，声明自己新使用的模型和工具。较小更改无需专门声明，以保证信息的纯净性和精简性。

**模型：**

- DeepSeek V4.1 Flash
- GPT-5.1/6.1/6.2 Sol

**工具：**

- DeepSeek Harness
- Claude Code
- Codex

（最后更新：2026.12.23）

## 许可

MIT（见 `LICENSE`）。第三方组件与许可见 `THIRD_PARTY_NOTICES.md`。

---

<div style="visibility: hidden; height: 0;">

## English

</div>

<div style="display: flex; flex-direction: column; align-items: center;">

English | **[中文](#whale-craft--鲸鱼工艺)**

</div>

**Let DSH play MC** — a native DSH (DeepSeek Harness) plugin that runs a headless Minecraft bot
(mineflayer) inside the DSH process, joins a Minecraft server, and interacts with the world and
players through tool calls to build, survive and finish tasks.

> ⚠️ **Planned project migration**
>
> whale-craft will not have a stable 0.2.0 release. The next stable release will be `1.0.0`, and the plugin package will be renamed from `whale_craft` to `@whale-craft/dsh-plugin`. The old `whale_craft` package will be deprecated. Please prepare for the package-name change. This beta.4 release still uses the current package name and repository.
>
> The repository will also move to `github.com/whale-craft-dev/dsh-whale-craft` when 1.0.0 is officially released.
>
> No release date is promised for 1.0.0. Whether there will be more preview releases before then is undecided. The package and repository will not migrate before the stable release.

- 🎮 **One bot per conversation** — different chats can play on different servers with different accounts, independently.
- 👀 **It sees the world** — terrain and height maps, plus block/entity exploration tools, help the agent understand the world.
- 🔔 **One agent + a watchdog** — one main agent makes decisions; the watchdog receives and records game events, then reminds or interrupts the agent according to the current task's settings, for example when a player calls it.
- 🧠 **Long-term memory** — a document tree under `<workspace>/.whale-craft/`, kept up to date by the agent, so work and adventures continue across sessions.
- 🖥️ **Friendly UI** — a game status chip, a stop button, MC Settings, and one-click "Connect to MC".
- 🔒 **Account safety** — offline and third-party (Yggdrasil) accounts. Credentials live in the host config and are never handed to the model directly, via a credential-manager-style flow.
- 📢 **Tuned prompts** — built-in prompts guide gameplay, memory management, and building.

> ⚠️ **Preview release `0.2.0-beta.4`**
>
> Requires DSH **0.2.2-rc.1 or newer**. Older hosts are no longer supported; only user-data migration
> remains. **A preview may have unknown issues — please report them if you hit any.**
>
> ⚠️ **Breaking changes**
>
> There are breaking changes from *0.1* and *0.2.0-beta.3*. If you are upgrading from an earlier version, please read the [changelog](CHANGELOG.md) carefully.

---

## Getting started

1. Start a new conversation, pick or create a workspace, and choose **MC mode**.
2. Click **Connect to MC**, pick a game account, enter the server address and click **Connect** — or
   connect to a LAN server.
3. Give orders in the chat, or talk to the bot directly in game.

---

## Requirements


| Item     | Requirement                                                                                  |
| -------- | -------------------------------------------------------------------------------------------- |
| DSH      | version `>=0.2.2-rc.1 <0.3.0`                                                                |
| Node     | ≥ 24.9.0 (same as DSH)                                                                       |
| Optional | npm `sharp` (SVG→PNG rasteriser) for `mc_kit_image` rendering; nothing else is affected      |

---

## Install

The plugin's package name is `whale_craft`.

### DSH plugin manager

From the DSH main UI, open **Plugins**, click **Add plugin**, enter `whale_craft@^0.2.0-beta.4`, and install.

After installation, turn the plugin on with the switch on its plugin detail page.

### Manual install

> The profile below is `web`. DSH Desktop's profile is `desktop`; a custom profile is different.

We recommend closing DSH before installing manually. DSH Desktop must be fully exited.

Install from the GitHub repo:

```bash
dsh plugin --profile web add github:yzi1b/whale-craft
```

Install from npm:

```bash
dsh plugin --profile web add whale_craft@^0.2.0-beta.4
```

Start DSH again after installation.

---

## MC mode / MC+ mode and permission isolation

> Beyond isolation, a limited toolset also keeps the agent focused on MC interaction.

| | MC mode | MC+ mode |
| --- | --- | --- |
| Toolset | Only MC-game tools, plus other necessary tools | Additionally exposes all standard-mode tools, e.g. running commands |
| File tool boundary | Only files under the workspace's `.whale-craft/` | All files in the workspace (all files once permissions are relaxed) |
| Prompt injection | Built-in English segments, with optional injection of the workspace root's `AGENTS.md` | Same |
| Watchdog / long-term memory / MC Settings | ✓ | ✓ |

Outside these two modes, other modes no longer expose MC-play tools (MC admin tools excepted).

## Where things live


| What               | Where                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| Global config      | `$DSH_HOME/whale_craft/config.json`                                                                           |
| Account metadata   | `$DSH_HOME/whale_craft/accounts.json`                                                                         |
| Plugin log         | `$DSH_HOME/whale_craft/logs/whale-craft.log` (override with `MC_LOG`)                                         |
| Session lock (while connected) | `$DSH_HOME/whale_craft/.instance.<session>.json`                                                   |
| Memory | **`<workspace>/.whale-craft/`** contains the agent's `README.md` index, documents, and images |
| Per-workspace settings | Set `injectWorkspaceAgentsMd` to `true` in `<workspace>/.whale-craft/config.json` to also inject the workspace root's `AGENTS.md` |

> Memory is **per workspace** — independent of where the plugin or DSH is installed.

## Development and self-check

```bash
npm run typecheck             # strict TypeScript check; legacy JS/MJS is not checked by checkJs yet
npm run build                 # compile TS to dist with declarations/source maps, then smoke-test output
node tools/check-core.mjs     # whole-tree JS/MJS/TS syntax + dynamic imports + private-field consistency
node selfcheck.mjs            # 800+ offline assertions, including native .ts loading
npm run check                 # complete pre-commit/release pipeline
node tools/check-standalone-import.mjs   # clean-env regression: pack → install → import must succeed (slow; CI)
npm run dev:types             # watch type errors; run npm run dev:web in another terminal
```

All new modules use `.ts`. Node ≥24.9 executes erasable TypeScript directly during development; `tsc`
provides strict checking and reproducible build artifacts. Legacy `.mjs` modules migrate incrementally.

`selfcheck.mjs` covers: the tool surface and parameters, per-session instance isolation,
timeouts/interruption, placement rules (checked against the real `minecraft-data` table), watchdog
wake-up delivery and job settlement, recognition of unsigned / system-slot chat, workspace
initialization and file path-traversal protection, **the settings HTTP real route and trust fence**,
the account store and credential isolation, config validation, prompt-segment de-duplication and
restoration after compaction, declarative preset mounting, game-session closure and watchdog settlement, the dependency surface
(including runtime assertions like "`vec3` and `mineflayer` must be the same copy"), and a static
check of the client bundle.

CI (`.github/workflows/ci.yml`) uses **Node 24 on both Ubuntu and Windows**, running type checks, syntax checks, self-checks, and a build once per platform.
The "package" job waits for both platforms to pass, builds with Node 24 without repeating the full checks, then runs `npm pack` and checks the tarball has the files it should and no
`node_modules` / logs / accounts, then runs the clean-env regression (pack → install in a separate
directory → `import('whale_craft')` must succeed — a local link install can never catch "host packages
not resolvable"; only a clean install reproduces the user's environment, see issue #5).

Releases go through a tag (`.github/workflows/release.yml`): `git tag v0.2.0-beta.4 && git push origin v0.2.0-beta.4`
→ run `npm run check` with Node 24 + verify the tag matches the `package.json` version, then `npm pack` and
attach the zip to the GitHub Release (the body is taken from that version's section in `CHANGELOG.md`),
and finally publish to npm (using the repo secret `NPM_TOKEN`). GitHub releases are published as regular releases and marked as Latest so they appear on the repository homepage; preview status is communicated through the version (such as beta or rc) and release notes. npm publishing continues to use the `latest` tag; the local publishing script accepts `--tag next` for a different tag.
The release workflow and local publishing script check first, then use `npm publish --ignore-scripts` to avoid duplicate checks. A direct `npm publish` runs the full checks through `prepublishOnly`.

- 🔴 The npm step "checks before publishing": it only publishes when the repo has `NPM_TOKEN`; **if not,
  it skips explicitly** (Release only, the workflow still goes green). Add the secret at
  **Settings → Secrets and variables → Actions → New repository secret**, name `NPM_TOKEN`, value an
  npm Automation token.
- You can also **publish from your own machine** (no secret needed): `npm login`, then
  `npm run publish:npm` — pre-flight checks, stops on failure, asks for confirmation by default;
  details in `agent-docs/release.md`.
- **What changed in each version** — see [`CHANGELOG.md`](CHANGELOG.md) (`0.2.0-beta.4`: new game sessions and watchdog, prompt segments, one-click stop, reconnection fixes, and DSH 0.2.2 / Node 24.9 requirements; `0.2.0-beta.3`: web search,
  web fetch, rules inspection and filesystem tools, MC-mode toolset changes, fix for session creation
  errors on DSH 0.2.1-rc.2; `0.2.0-beta.2`: fixes so it installs / runs on the new DSH, new MC+ mode,
  connection tools consolidated; `0.1.7`: 1.21/1.21.1 disconnect, connection state out of sync,
  `mc_events` wait blocking wake-ups; `0.1.6`: skin-site login 400; `0.1.5`: crash on a non-existent
  server, `mc_lan` kept to LAN announcements, new `mc_ping`).

---

## Known limitations

- **Microsoft (Mojang) login is not implemented** (offline / Yggdrasil only).
- **Images render inline in the chat**: the agent writes the image into the workspace (default
  `.whale-craft/.out/`) and replies with `![description](.whale-craft/.out/x.png)`, which the host renders
  natively (web / desktop / reverse-proxy prefix all work). **There is no external sharing link**; use the
  host's `present` tool for separate non-image deliverables.
- **Web fetching is off by default**: the agent in MC mode cannot fetch pages until it is enabled. MC+ mode also has the standard-mode fetching tools. Web search is a separate setting and is on by default.
  To enable fetching, open **MC Settings → Web Search → Web Fetch**, turn on **Allow web fetching**, and configure the allowed domains
  (one per line: exact names, `*.example.com`, `/regex/`, or `*`; the default allows `minecraft.wiki` and its subdomains),
  or enable **Allow all domains**. The three content-type switches are on by default: **HTML**, **text** (plain text / JSON / XML, including SVG), and **images**.
  The plugin fetches these directly in one request. Images support png / jpeg / gif / webp only; models with vision can receive the image directly, and `dist` can save it to a file.
  Fetching is limited to public addresses: private-network and local addresses are rejected, including for images. Proxies are not supported; requests connect directly even if the host has a proxy configured.
- User documentation and tool descriptions are mainly in Chinese; built-in prompt segments use English.
- The plugin installs its Minecraft protocol stack. [mineflayer-beyond](https://github.com/whale-craft-dev/mineflayer-beyond) adds support for Minecraft Java 26.2, 26.3, 26.4 and 26.4.1 to Mineflayer 4.39.1. Use `mc_capabilities` to check the installed version range.

## AI Usage Statement

A significant portion of the code in this project is generated by AI. The author does not guarantee the security or reliability of the code and makes no commitment to human review. By using or developing derivative works, you acknowledge this and assume all related risks, and you agree to comply with the project license and contribution guidelines.

The project author is not responsible for security issues or other problems arising from the use of this project's code. The author will only accept relevant feedback and optimize and fix issues within their capabilities, without committing to response times or fixes. However, this disclaimer does not apply to intentional creation of vulnerabilities, injection of backdoors, or attacks.

The project actively accepts contributions in various forms, including human-written and AI-generated contributions, and reserves the right to accept or reject contributions on a case-by-case basis. We firmly oppose personal attacks, discrimination, harassment, and extreme criticism arising from differences in development methods. Whether or not to use AI should not be a reason to attack others.

To the extent permitted by applicable law, the project is released under its specific open-source license. By submitting content, contributors confirm that they have the right to release the relevant content under the project's license. The copyrightability of AI-generated content varies by jurisdiction, and this project makes no additional guarantee as to its copyright ownership. Special cases will be addressed separately.

### AI Models and Tools

We publicly disclose the AI models and related tools used during development here. We make no commitment or requirement to annotate such information in code comments, commit messages, or on a per-contributor or per-submodule basis.

Because specific model versions may be unknown, development tool versions are not fixed, and some models and tools may be changed frequently or used only briefly, the disclosed information cannot be guaranteed to be completely accurate or exhaustive, and no separate notice will be provided.

When a contributor's changes reach a certain scale, they are required to update this information and state any new models and tools they have used. Smaller changes do not require separate disclosure, so as to keep the information clean and concise.

**Models:**

- DeepSeek V4.1 Flash
- GPT-5.6/6.1/6.2 Sol

**Tools:**

- DeepSeek Harness
- Claude Code
- Codex

(Last updated: 2026.12.23)

## License

MIT (see `LICENSE`). Third-party components and licences in `THIRD_PARTY_NOTICES.md`.
