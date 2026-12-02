import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { isAbsolute } from 'node:path'

export const PROMPT_SEGMENT_SOURCE = 'plugin:whale_craft'
export const PROMPT_SEGMENT_TITLE = '# Prompt Segment Injection'

interface SegmentId {
  name: string
  hash: string
}

interface PromptSegment extends SegmentId {
  body: string
  previous?: SegmentId
}

interface SegmentBatch {
  kind: typeof PROMPT_SEGMENT_SOURCE
  form: 'notice'
  summary: string
  env: string
  type: 'prompt-segment'
  version: 1
  segments: SegmentId[]
}

interface SessionMessage {
  source?: unknown
}

interface PromptSession {
  snapshotEvents?: () => readonly { type: string; data: SessionMessage }[]
  deriveMessages?: () => readonly SessionMessage[]
  surface?: { replaceGeneration?: number }
}

const segmentName = /^[^:\s]+:(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/
const digest = /^[0-9a-f]{64}$/
const hashText = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex')
const segmentKey = ({ name, hash }: SegmentId) => `${name.split(':', 1)[0]}:${hash}`
const sourceRecord = (source: unknown) => source && typeof source === 'object' ? source as Record<string, unknown> : undefined

export function readSegmentBatch(source: unknown): SegmentBatch | undefined {
  const value = sourceRecord(source)
  if (value?.kind !== PROMPT_SEGMENT_SOURCE || value.form !== 'notice' || value.type !== 'prompt-segment'
    || value.version !== 1 || typeof value.env !== 'string' || !digest.test(value.env)
    || !Array.isArray(value.segments) || value.segments.length === 0) return undefined
  if (!value.segments.every((item: unknown) => {
    const entry = sourceRecord(item)
    return typeof entry?.name === 'string' && segmentName.test(entry.name)
      && typeof entry.hash === 'string' && digest.test(entry.hash)
  })) return undefined
  return value as unknown as SegmentBatch
}

function parseSegment(markdown: string): PromptSegment {
  const block = /^```yaml\n((?:[^\n]*\n)*?)```\n/.exec(markdown)
  if (!block) throw new Error('提示词片段缺少 YAML 元数据')
  const values = new Map<string, string>()
  for (const line of (block[1] ?? '').split('\n')) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue
    const field = /^(name|previous):\s*([^\s#]+)\s*(?:#.*)?$/.exec(line.trim())
    if (!field?.[1] || !field[2] || values.has(field[1])) throw new Error(`无效的提示词元数据 ${line}`)
    values.set(field[1], field[2].replace(/^(['"])(.*)\1$/, '$2'))
  }
  const name = values.get('name') ?? 'whale-craft:'
  if (!segmentName.test(name)) throw new Error(`无效的提示词片段名 ${name}`)
  const body = markdown.slice(block[0].length).trim().replace(/<\/?prompt-segment(?=[\s/>])[^<>]*>/gi,
    (tag) => tag.replaceAll('<', '&lt;').replaceAll('>', '&gt;'))
  if (!body) throw new Error(`提示词片段为空 ${name}`)
  const result: PromptSegment = { name, body, hash: hashText(body) }
  const previous = values.get('previous')
  if (previous !== undefined) {
    const colon = previous.indexOf(':')
    const namespace = previous.slice(0, colon)
    const hash = previous.slice(colon + 1)
    if (colon < 1 || !segmentName.test(`${namespace}:`) || !digest.test(hash)) {
      throw new Error(`无效的提示词前驱 ${previous}`)
    }
    result.previous = { name: `${namespace}:`, hash }
  }
  return result
}

export function loadPromptSegments(root: URL): PromptSegment[] {
  const read = (name: string) => readFileSync(new URL(name, root), 'utf8').replaceAll('\r\n', '\n').trim()
  // 索引标题为文档结构。只识别紧接标题的 YAML 块或独立文件链接。
  const index = read('_index.md')
  const entries = [...index.matchAll(/^## [^\n]+\n\s*(?=```yaml\n|\[[^\]\n]+\]\(\.\/[a-z0-9-]+\.md\))/gm)]
  if (!entries.length) throw new Error('提示词索引为空')
  return entries.map((entry, i) => {
    const text = index.slice(entry.index + entry[0].length, entries[i + 1]?.index).trim()
    const link = /^\[[^\]\n]+\]\(\.\/([a-z0-9-]+\.md)\)$/.exec(text)
    return parseSegment(link?.[1] ? read(link[1]) : text)
  })
}

export function promptEnvironmentHash(installAnchor: unknown, pluginVersion: string): string {
  let hostVersion = 'unknown'
  const anchor = typeof installAnchor === 'string' && isAbsolute(installAnchor) ? installAnchor : undefined
  const hostRequire = createRequire(anchor ?? import.meta.url)
  try {
    // npm Web 宿主的锚点就是 CLI manifest。桌面宿主可从它自己的锚点解析包。
    const manifest = anchor ? JSON.parse(readFileSync(anchor, 'utf8')) : undefined
    const host = manifest?.name === '@deepseek-ai/dsh' || manifest?.name === '@deepseek-ai/dsh-desktop-host'
      ? manifest : hostRequire('@deepseek-ai/dsh/package.json')
    if (typeof host?.version === 'string' && host.version) hostVersion = host.version
  } catch {
    try {
      const version: unknown = hostRequire('@deepseek-ai/dsh-agent-loop/package.json').version
      if (typeof version === 'string' && version) hostVersion = version
    } catch { /* 无宿主的离线加载也要工作 */ }
  }
  // 键按字典序写入。附属插件系统接入后再填充 addons。
  return hashText(JSON.stringify({ addons: [], hostVersion, pluginVersion }))
}

function renderPromptSegments(segments: readonly PromptSegment[]): string {
  return [PROMPT_SEGMENT_TITLE, ...segments.map(({ name, body }) => {
    const attribute = name.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    return `<prompt-segment name="${attribute}">\n${body}\n</prompt-segment>`
  })].join('\n\n')
}

export function selectPromptSegments(
  segments: readonly PromptSegment[],
  visible: readonly SegmentId[],
  afterCompaction: boolean,
): PromptSegment[] {
  const seen = new Set(visible.map(segmentKey))
  const selected = new Set<string>()
  return segments.filter((segment) => {
    const key = segmentKey(segment)
    if (seen.has(key) || selected.has(key)) return false
    if (segment.previous && (afterCompaction || !seen.has(segmentKey(segment.previous)))) return false
    selected.add(key)
    return true
  })
}

export function createPromptSegmentInjector(env: string, segments: readonly PromptSegment[]) {
  const checkedReplacements = new WeakMap<PromptSession, number>()
  return (session: PromptSession, manual: boolean) => {
    const generation = session.surface?.replaceGeneration
    const checked = generation !== undefined && checkedReplacements.get(session) === generation
    if (!manual && checked) return undefined
    const events = session.snapshotEvents?.() ?? []
    let afterCompaction = false
    let lastBatch: SegmentBatch | undefined
    for (let i = events.length - 1; i >= 0; i--) {
      const event = events[i]
      if (event?.type !== 'user/message') continue
      const source = event.data.source
      lastBatch = readSegmentBatch(source)
      if (lastBatch) break
      if (!checked && sourceRecord(source)?.kind === 'compact-checkpoint') afterCompaction = true
    }
    if (!afterCompaction && (!manual || lastBatch?.env === env)) {
      if (generation !== undefined) checkedReplacements.set(session, generation)
      return undefined
    }
    const visible = session.deriveMessages?.() ?? events.filter((event) => event.type === 'user/message').map((event) => event.data)
    const selected = selectPromptSegments(segments, visible.flatMap((message) => readSegmentBatch(message.source)?.segments ?? []), afterCompaction)
    if (!selected.length) {
      if (generation !== undefined) checkedReplacements.set(session, generation)
      return undefined
    }
    const source: SegmentBatch = {
      kind: PROMPT_SEGMENT_SOURCE,
      form: 'notice',
      summary: `提示词注入：${selected.length} 个片段`,
      env,
      type: 'prompt-segment',
      version: 1,
      segments: selected.map(({ name, hash }) => ({ name, hash })),
    }
    return { content: [{ type: 'text', text: renderPromptSegments(selected) }], source }
  }
}
