// -*- coding: utf-8 -*-
// 说明：仓库源码态从 src/ 引即可；插件被装进 node_modules 时，Node 不允许对
// node_modules 内的 .ts 做类型剥离，只能引转译后的 dist/。两者都兼容一下。
const _core = await import('../dist/src/minecraft/core.mjs').catch(() => import('../src/minecraft/core.mjs'))
const { withTimeout, Vec3 } = _core

export const name = 'mc-container'

export async function apply ({ ctx, asTool, getSession, logLine }) {
  logLine('mc_container 扩展已加载')

  function containerAt (bot, x, y, z) {
    const pos = new Vec3(Number(x), Number(y), Number(z))
    const block = bot.blockAt(pos)
    if (!block) throw new Error('坐标没有方块')
    if (!/(chest|barrel|shulker_box)/.test(block.name || '')) {
      throw new Error('那里不是容器（现在是 ' + block.name + '）')
    }
    const d = bot.entity.position.distanceTo(pos)
    if (d > 4.5) throw new Error('够不着容器，还差 ' + d.toFixed(1) + ' 格')
    return block
  }

  // 选一个"外面是空气"的面去点。默认点顶面，箱子上面有方块时会被天花板挡住。
  function pickFace (bot, block) {
    const isEmpty = (d) => {
      const b = bot.blockAt(block.position.plus(d))
      return !!b && b.boundingBox === 'empty'
    }
    const rel = bot.entity.position.minus(block.position.offset(0.5, 0.5, 0.5))
    const prefer = [
      rel.x >= 0 ? new Vec3(1, 0, 0) : new Vec3(-1, 0, 0),
      rel.z >= 0 ? new Vec3(0, 0, 1) : new Vec3(0, 0, -1),
      new Vec3(0, 1, 0),
      rel.x >= 0 ? new Vec3(-1, 0, 0) : new Vec3(1, 0, 0),
      rel.z >= 0 ? new Vec3(0, 0, -1) : new Vec3(0, 0, 1),
      new Vec3(0, -1, 0),
    ]
    for (const d of prefer) if (isEmpty(d)) return d
    return new Vec3(0, 1, 0)
  }

  // 点击位置落在选中的那个面上，避免 insideBlock
  function cursorFor (face) {
    return new Vec3(0.5 + face.x * 0.5, 0.5 + face.y * 0.5, 0.5 + face.z * 0.5)
  }

  ctx.tools.register(asTool({
    name: 'mc_chest',
    description: '像真人一样操作箱子：list 查看 / deposit 放入 / withdraw 取出。',
    parameters: {
      action: { type: 'string', description: 'list | deposit | withdraw' },
      x: { type: 'number' },
      y: { type: 'number' },
      z: { type: 'number' },
      item: { type: 'string', description: '物品 id（deposit/withdraw 用）' },
      count: { type: 'number', description: '数量，默认全部' },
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

      const action = String(args.action || 'list')
      const block = containerAt(bot, args.x, args.y, args.z)

      // ===== DIAG：抓包诊断，定位 openContainer 为什么没回应 =====
      if (action === 'diag') {
        const sent = []
        const inbound = []
        const origWrite = bot._client.write.bind(bot._client)
        bot._client.write = (n, p) => {
          try {
            if (n === 'block_place') {
              sent.push({
                name: n,
                sequence: p && p.sequence,
                direction: p && p.direction,
                location: p && p.location ? [p.location.x, p.location.y, p.location.z] : null,
                insideBlock: p && p.insideBlock,
              })
            }
          } catch (e) {}
          return origWrite(n, p)
        }
        const onPkt = (data, meta) => {
          const n = meta && meta.name
          if (n && /screen|window|container|block_entity|block_update|acknowledge|open/i.test(n)) incoming(n)
        }
        const seen = new Set()
        function incoming (n) { if (!seen.has(n)) { seen.add(n); inbound.push(n) } }
        bot._client.on('packet', onPkt)

        const above = bot.blockAt(block.position.offset(0, 1, 0))
        const info = {
          block: { name: block.name, stateId: block.stateId, pos: [block.position.x, block.position.y, block.position.z] },
          blockAbove: above ? { name: above.name, boundingBox: above.boundingBox } : null,
          distance: +bot.entity.position.distanceTo(block.position).toFixed(2),
          heldItem: (bot.heldItem && bot.heldItem.name) || null,
          botPos: [ +bot.entity.position.x.toFixed(1), +bot.entity.position.y.toFixed(1), +bot.entity.position.z.toFixed(1) ],
        }
        try { await bot.activateBlock(block) } catch (e) { info.activateError = String((e && e.message) || e) }
        await new Promise((r) => setTimeout(r, 5000))
        bot._client.removeListener('packet', onPkt)
        bot._client.write = origWrite
        info.sentPackets = sent
        info.inboundPackets = inbound
        info.currentWindow = bot.currentWindow ? { id: bot.currentWindow.id, type: bot.currentWindow.type } : null
        return { ok: true, diag: info }
      }

      // FIX: 关闭残留窗口，避免 mineflayer 内部 window 状态卡死导致 openContainer 被忽略
      try { if (bot.currentWindow) { bot.closeWindow(bot.currentWindow) } } catch (e) {}
      const face = pickFace(bot, block)
      const cursor = cursorFor(face)
      let win
      try {
        win = await withTimeout(bot.openContainer(block, face, cursor), 15000, '打开箱子超时')
      } catch (e1) {
        // 兜底：直接发右键激活（同样用选中的面），再等一下窗口
        try { await bot.activateBlock(block, face, cursor) } catch (e2) {}
        win = await withTimeout(new Promise((res) => {
          const onWin = (w) => { bot.removeListener('windowOpen', onWin); res(w) }
          bot.once('windowOpen', onWin)
          setTimeout(() => { try { bot.removeListener('windowOpen', onWin) } catch (e3) {} ; res(bot.currentWindow) }, 4000)
        }), 6000, '兜底打开箱子超时')
        if (!win) throw e1
      }

      try {
        const invStart = Number.isFinite(win.inventoryStart) ? win.inventoryStart : 27
        const chestSlots = []
        const invSlots = []
        for (let i = 0; i < win.slots.length; i++) {
          if (i >= invStart) invSlots.push(i)
          else chestSlots.push(i)
        }

        const summarize = (slots) => {
          const out = {}
          for (const i of slots) {
            const it = win.slots[i]
            if (it) out[it.name] = (out[it.name] || 0) + it.count
          }
          return out
        }

        if (action === 'list') {
          return { chest: summarize(chestSlots), inventory: summarize(invSlots) }
        }

        const target = String(args.item || '').trim()
        if (!target) throw new Error('需要 item')
        const want = Number(args.count) > 0 ? Number(args.count) : Infinity

        const srcSlots = action === 'deposit' ? invSlots : chestSlots
        let moved = 0
        for (const slot of srcSlots) {
          if (moved >= want) break
          const it = win.slots[slot]
          if (!it || it.name !== target) continue
          const n = Math.min(it.count, want - moved)
          // shift+click = mouseButton 0, mode 1
          await withTimeout(bot.clickWindow(slot, 0, 1), 8000, '移动物品超时')
          moved += n
          if (n < it.count) break
        }

        return { action, item: target, moved, chest: summarize(chestSlots), inventory: summarize(invSlots) }
      } finally {
        try { win.close() } catch (e) {}
      }
    },
  }))
}
