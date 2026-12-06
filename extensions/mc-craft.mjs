// -*- coding: utf-8 -*-
// 说明：仓库源码态从 src/ 引即可；插件被装进 node_modules 时，Node 不允许对
// node_modules 内的 .ts 做类型剥离，只能引转译后的 dist/。两者都兼容一下。
const _core = await import('../dist/src/minecraft/core.mjs').catch(() => import('../src/minecraft/core.mjs'))
const { withTimeout, Vec3 } = _core

export const name = 'mc-craft'

export async function apply ({ ctx, asTool, getSession, logLine }) {
  logLine('mc_craft 扩展已加载')

  ctx.tools.register(asTool({
    name: 'mc_craft',
    description: '合成物品（走 bot.craft）。给 table 坐标就去工作台合成。',
    parameters: {
      item: { type: 'string', description: '物品 id，如 diamond_pickaxe' },
      count: { type: 'number', description: '合成次数，默认 1' },
      table: { type: 'object', description: '工作台 {x,y,z}（可选）', additionalProperties: true },
    },
    output: {
      schema: { type: 'object', properties: {}, additionalProperties: true },
      render: (args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute (args, exec) {
      // getSession 返回 McSession；sess.bot 是 McBot（不是 mineflayer 的 bot）
      const sess = getSession(exec)
      const bot = sess?.bot?.requireBot ? sess.bot.requireBot() : null
      if (!bot?.entity) throw new Error('机器人不在线')

      const itemName = String(args.item || '').trim()
      const times = Math.max(1, Math.min(64, Number(args.count) || 1))
      const reg = bot.registry || {}
      const item = reg.itemsByName?.[itemName]
      if (!item) throw new Error('未知物品：' + itemName)

      let tableBlock = null
      if (args.table && typeof args.table === 'object') {
        const { x, y, z } = args.table
        const pos = new Vec3(Number(x), Number(y), Number(z))
        tableBlock = bot.blockAt(pos)
        if (!tableBlock) throw new Error('那个坐标没有方块')
        if (!/crafting_table/.test(tableBlock.name || '')) {
          throw new Error('那里不是工作台（现在是 ' + tableBlock.name + '）')
        }
        const d = bot.entity.position.distanceTo(pos)
        if (d > 5) throw new Error('够不着工作台，还差 ' + d.toFixed(1) + ' 格')
      }

      let recipes = bot.recipesFor(item.id, null, 1, tableBlock)
      if (!recipes || !recipes.length) recipes = bot.recipesFor(item.id, null, null, tableBlock)
      if (!recipes || !recipes.length) throw new Error('没有 ' + itemName + ' 的可用配方')

      await withTimeout(bot.craft(recipes[0], times, tableBlock), 30000, '合成超时')

      const inv = {}
      for (const it of bot.inventory.items()) inv[it.name] = (inv[it.name] || 0) + it.count
      return { crafted: itemName, times, usedTable: !!tableBlock, inventory: inv }
    },
  }))
}
