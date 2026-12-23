# 提示词翻译笔记

按 [TRANSLATE.md](../dev-docs/prompt/TRANSLATE.md) 执行。源文档在 `dev-docs/prompt/` 和 `dev-docs/tools/mc-tools-full.md`。供参考或再次写入代码的英文稿放在 `dev-docs/prompt-translated/`；程序直接读取的英文稿放在根目录 `prompt/`，目前片段位于 `prompt/segments/`，不在参考目录重复维护。构建复制整个 `prompt/` 到 `dist/prompt/`，npm 包同时带根目录 `prompt/` 供源码入口使用。工具描述按原顺序集中在 [tool-description.md](../dev-docs/prompt-translated/tool-description.md)。

## 正文范围

- 片段索引中的外层标题、快捷指令的条件标题、事件模板的情形和拼接说明，以及工具目录的类别标题保留中文。片段正文内部的标题随正文翻译。保留片段 ID、标签、代码、参数名和模板变量。
- 工具译稿包括概述、用法及参数说明。示例工具、实现备注、返回值与错误的实现规格，以及明确免译的调试工具不收录。

## 术语

特殊术语首次出现在独立提示词正文中时可附原中文。已经约定的 API 标识符直接保留。

| 原文 | 译法 |
| --- | --- |
| 程序化工具调用 | Programmatic Tool Calling (PTC) |
| 看门狗 | watchdog |
| 事件事实 | Event |
| 事件修饰 | Event Modifier |
| 全局配置 | Global Settings |
| 事件配置 | Event Config |
| 默认配置 | Default |
| 基础配置 | Base |
| 场景配置 | Scene |
| 注意配置 | Focus |
| 通用注册名 | qualified registered name |
| 钝感 | less sensitive |
| 结构化事件队列 | structured event queue |
| 游戏会话 | game session |
| 皮肤站 | skin site |
| MC设置 | MC Settings |
| MC 模式 / MC+模式 | MC Mode / MC+ Mode |
| Master | Master |

## 增量维护

工具的描述、参数说明或用法变更时，同步核对 [中文工具参考](../dev-docs/tools/mc-tools-full.md)、[英文工具译稿](../dev-docs/prompt-translated/tool-description.md) 和代码中实际注册的英文文案。工具或字段移除时，同步删除对应译文。

更新前对照原文、对应译稿各自的 Git 变更及上一版翻译，再合并新增、删除或变化的段落。对于尚未跟踪的文件，手动比较。最后核对术语、占位符、片段名和相对链接。
