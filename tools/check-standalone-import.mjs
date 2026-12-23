/**
 * 发布侧回归：干净安装后检查入口、游戏协议栈以及 DSH 可读取的依赖清单。
 * ============================================================================
 * 🔴 为什么必须"npm pack → 独立目录 npm install"：
 *   开发机的 node_modules（含 link 安装）解析得到宿主包（@deepseek-ai/dsh-tools / schemastery），
 *   永远复现不了 GitHub issue #5 —— 用户干净安装 / 官方 dsh-desktop（宿主包在 app.asar 里）
 *   上插件在**模块链接期**就失败，宿主只报一句 `failed to import`。
 *   所以本脚本模拟用户的安装布局，在不启动 DSH 的情况下验证加载契约。
 *
 * 反证（写完手动验一次）：把 index.js 改回**静态** import 两个宿主包，本脚本必须变红。
 * ============================================================================
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'whale-standalone-'))

/** npm 入口：优先 <node>/node_modules/npm/bin/npm-cli.js（Windows 官方包装法），
 *  POSIX 官方布局在 ../lib/node_modules/…；都没有再退到 PATH 上的 npm（Windows 需要 shell 才能跑 .cmd）。 */
const npmCli = [
  join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'),
  join(dirname(process.execPath), '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'),
].find((p) => existsSync(p))
const runNpm = (args) => npmCli
  ? execFileSync(process.execPath, [npmCli, ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  : execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' })

let ok = false
let detail = ''
try {
  // 1) 打包本仓库（files 白名单生效，与被发布的包一致）
  const packed = runNpm(['pack', '--pack-destination', dir, root])
  const tgz = packed.trim().split('\n').map((l) => l.trim()).filter((l) => l.endsWith('.tgz')).pop()
  if (!tgz) throw new Error(`npm pack 没产出 tgz；输出：${packed.slice(0, 200)}`)
  console.log(`📦 ${tgz}`)

  // 2) 干净目录安装：--omit=optional 不装 sharp（专测最小安装；两个 optional peer 本来就不会被装）
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'standalone-repro', private: true, type: 'module' }))
  runNpm(['install', `./${tgz}`, '--omit=optional', '--no-audit', '--no-fund'])

  // 宿主从 JS 入口向上找包清单；dist/package.json 会遮住根清单的客户端路径。
  const installed = join(dir, 'node_modules', 'whale_craft')
  const manifest = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'))
  // 插件页图标：DSH 的 readPluginMeta 读 package.json.icon（包内相对路径）；npm pack 漏了它 = 插件页没图标
  const iconRel = typeof manifest.icon === 'string' ? manifest.icon : ''
  if (!iconRel || !existsSync(join(installed, iconRel))) {
    throw new Error(`发布包缺少 package.json.icon 或其指向的文件：${iconRel || '未声明'}`)
  }
  const entryDir = dirname(join(installed, manifest.exports['.']))
  if (existsSync(join(entryDir, 'package.json')) || !existsSync(join(installed, manifest.exports['./client']))) {
    throw new Error('发布入口必须沿用根包清单，且客户端导出必须能定位到发布包内的文件')
  }

  // 3) 加载发布入口和游戏协议栈；不启动 DSH，也不连服务器。
  const versionModule = pathToFileURL(join(entryDir, 'src', 'minecraft', 'mcversion.mjs')).href
  detail = execFileSync(process.execPath, ['-e', `
    import('whale_craft').then(async (m) => {
      if (m.name !== 'whale_craft') throw new Error('name 不对：' + String(m.name))
      if (typeof m.apply !== 'function') throw new Error('apply 不是函数')
      if (!Array.isArray(m.inject)) throw new Error('inject 不是数组')
      const { supportedRange } = await import(${JSON.stringify(versionModule)})
      const range = supportedRange()
      if (range?.latest !== '26.4.1') throw new Error('游戏协议栈未加载到 26.4.1：' + JSON.stringify(range))
      console.log('OK: ' + Object.keys(m).sort().join(', ') + '｜MC ' + range.oldest + '–' + range.latest)
    }).catch((e) => { console.error('FAIL: ' + String(e?.code ?? '') + ' ' + String(e?.message ?? e)); process.exit(1) })
  `], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()

  // DSH 在加载插件前直接 JSON.parse 依赖清单，而 npm 和 Node 的包解析容忍 UTF-8 BOM。
  const requireInstalled = createRequire(join(installed, 'package.json'))
  const beyondName = '@whale-craft/mineflayer-beyond'
  const dataName = '@whale-craft/mc-data-beyond'
  const requireBeyond = createRequire(requireInstalled.resolve(beyondName))
  const manifests = [[beyondName, requireInstalled], [dataName, requireBeyond]]
  const withBom = manifests.filter(([name, req]) =>
    readFileSync(req.resolve(`${name}/package.json`), 'utf8').startsWith('\uFEFF'))
  if (withBom.length) {
    throw new Error(`DSH 无法读取带 UTF-8 BOM 的依赖清单：${withBom.map(([name]) => name).join(', ')}`)
  }
  ok = true
} catch (e) {
  detail = String(e.stdout ?? '').trim() || String(e.stderr ?? '').trim() || String(e.message ?? e)
} finally {
  if (ok) { try { rmSync(dir, { recursive: true, force: true }) } catch {} }
}

if (ok) {
  console.log(`✅ 干净安装加载检查通过：${detail}`)
  process.exit(0)
} else {
  console.log('❌ 干净安装加载检查失败：')
  console.log(detail.split('\n').slice(0, 15).map((l) => '   ' + l).join('\n'))
  console.log(`（保留现场供排查：${dir}）`)
  process.exit(1)
}
