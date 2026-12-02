import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs'
import { join } from 'node:path'

export const WS_CONFIG_FILE = 'config.json'
export const WS_SCHEMA = 1
export const WS_DEFAULTS = { injectWorkspaceAgentsMd: false }

export function wsConfigPath (root) { return join(root, WS_CONFIG_FILE) }

/** 识别历代工作区配置，避免旧工作区文件被搬成全局配置。 */
export function isWsConfigData (parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false
  return typeof parsed.schema === 'number'
    || 'injectWorkspaceAgentsMd' in parsed
    || 'rulesVersion' in parsed
    || 'rulesFollowVersion' in parsed
    || 'injectWhaleCraftAgentsMd' in parsed
}

function readConfig (file) {
  const data = JSON.parse(readFileSync(file, 'utf8'))
  if (!isWsConfigData(data)) throw new Error(`不是本插件的工作区配置：${file}`)
  return data
}

export function values (root) {
  try {
    const { injectWorkspaceAgentsMd } = readConfig(wsConfigPath(root))
    if (typeof injectWorkspaceAgentsMd === 'boolean') return { injectWorkspaceAgentsMd }
  } catch { /* 缺失或损坏的配置按默认值运行 */ }
  return { ...WS_DEFAULTS }
}

/** 初始化工作区配置，旧版全局设置只用于首次建档。已有文件保持原样。 */
export function migrate (root, { injectWorkspaceAgentsMd } = {}) {
  const file = wsConfigPath(root)
  try {
    if (existsSync(file)) {
      readConfig(file)
      return { created: false, error: null }
    }
    const data = { schema: WS_SCHEMA }
    if (typeof injectWorkspaceAgentsMd === 'boolean') data.injectWorkspaceAgentsMd = injectWorkspaceAgentsMd
    const temp = `${file}.tmp`
    writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', 'utf8')
    renameSync(temp, file)
    return { created: true, error: null }
  } catch (error) {
    return { created: false, error: error.message }
  }
}
