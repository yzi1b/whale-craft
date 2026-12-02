# HOL 扫描器检查与已知误判

2026-12-02：HOL Action 固定 `c96833de5070fab4e564010b5ab6e3c3d7e07a3e`，使用 plugin-scanner 3.57.0。首次扫描 50/100，门槛为 75。

本地用同版本扫描器在干净源码快照（附构建后的 dist）复扫为 **85/100**，保留下面的数组声明和动态测试两条 finding。GitHub 上实际分数仍以重新运行结果为准。

- 扫描前必须构建：package.json 的根入口是 `dist/index.js`，仅 checkout 会触发 `DSH_RUNTIME_APPLY_MISSING`。扫描工作流使用 Node 24，先安装依赖并构建。
- 该版本 `deepseek_harness_support.validate_dsh_package()` 只处理字符串形式的 `dsh.bundle.patch`。本仓库按 DSH 0.2.2 契约使用数组，触发 `DSH_BUNDLE_PATH_UNSAFE`；不要为迁就检测器破坏声明式 preset 的挂载。
- `HARDCODED_SECRET` 原先指向 selfcheck.mjs 中账户隔离测试的虚构密码。现改为每轮随机生成凭据，逐项验证原值不出现在公开视图，继续检验真实隔离行为。
- `DANGEROUS_DYNAMIC_EXECUTION` 指向自检从仓库 client.js 提取 apiUrl 函数并验证前缀部署的代码，不是外部输入执行路径。保留真实测试，等待检测器支持测试上下文或由维护者评审，不能通过压分门槛或隐藏测试消除提示。
- CI、Release 和发布模板中的 Actions 固定完整 SHA；Dependabot 管理 GitHub Actions/npm 更新。安全报告方式见根 SECURITY.md。
- 扫描工作流输出 Markdown 报告，失败时仍写入 job summary 并上传 artifact，方便查看具体 finding。

升级扫描器时，复查数组声明和测试上下文的支持情况；以相同源码、相同策略重扫，不使用仓库基线豁免。扫描依赖隔离安装在 `.dev/scanner-venv/`，本地报告和复现快照放 `.dev/`，不要提交。
