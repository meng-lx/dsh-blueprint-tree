// arrange —— 自动排列（用户 2026-11-16，算法按用户 2026-11-30 的口径重写）
//
// 用户 2026-11-30 的规则（原话要点）：
//   「设 m 为一合适的数字，n 为上层单元下游个数，i 为当前单元是上游第几个下游，
//     坐标轴向下为正、向右为正。一、开始为 (0,0)，清空其他单元坐标；
//     二、上轮设置单元的下游为 (x + i*m, y + m)，跳过已有坐标的单元 ——
//         跳过那条改成**深覆盖浅**；执行完毕后对同样 y 的单元统计 x，
//         从小到大间隔为 m 排列，中点大致为 0；
//     间隔宽度在最后一步取 max(2*取最大(上一层 x 最大值, 下层 x 最大值)/(本层个数+1), m)，
//     从上往下跑一遍就够了。」
//   连不到结束的单元，x 前加负号（统一到左边）；连不到开始的单元从结束倒着算、
//   排在最右边；两头都不连的，统一排在开始那一排的右边、间隔 m。
//
// 这里按上面逐条实现；「循环向量」是回边，不占格子、不写坐标（跟客户端画法一致）。

import fs from 'node:fs'
import path from 'node:path'
import type { 结果 } from '../types.ts'
import { 成功, 失败 } from '../types.ts'
import type { 命令定义 } from '../commands.ts'
import { 生效配置, 第三层项目配置, 产物文件名 } from '../项目.ts'
import { 定位项目 } from '../登记表.ts'
import { 算同步性 } from '../蓝图工具.ts'
import { 规整单元 } from './unit-add.ts'
import type { 蓝图, 单元 } from './unit-add.ts'

const 格宽 = 150
const 格高 = 110
const 左留 = 60
const 上留 = 50

/** 普通向量出边：跳过 $结束、跳过不存在的、跳过「循环向量」（那是回边，不参与分层） */
function 普通出边(u: 单元, 表: Map<string, 单元>): string[] {
  return (u.下层 ?? []).filter((下) => {
    if (下 === '$结束') return false
    const v = 表.get(下)
    if (!v) return false
    if (v.类型 === '循环向量') return false
    return true
  })
}

/** 从某个单元出发，走普通出边能到的所有单元（含自己） */
function 走得到(起点: string, 出边: Map<string, string[]>): Set<string> {
  const 到 = new Set<string>()
  const 队 = [起点]
  while (队.length) {
    const 名 = 队.shift()!
    if (到.has(名)) continue
    到.add(名)
    for (const 下 of 出边.get(名) ?? []) if (!到.has(下)) 队.push(下)
  }
  return 到
}

/**
 * 排坐标：完全按用户 2026-11-30 的口径。
 *
 * ① 深覆盖浅：从开始往下走，父给子 (x = 父x + (i - (n-1)/2)*m, y = 父y + m)；
 *    只有「更深的到达」才覆盖已有的（这样汇合点的 y 是最长路径，不会出现同层横边）。
 * ② 连不到结束的单元：x = -(父x + i*m)，自然是往左边长。
 * ③ 同层等距：自顶向下，间隔 = max(2*相邻层像素宽度/(本层个数+1), m)，中点居中。
 * ④ 连不到开始但能到结束的：从结束倒着算，放最右边一列。
 * ⑤ 两头都不连的：放在开始那一排的右边，间隔 m。
 */
function 排坐标(
  单元们: 单元[],
  表: Map<string, 单元>,
  开始?: string,
  结束?: string,
): { 坐标: Map<string, [number, number]>; 层数: number } {
  const 参与 = 单元们.filter((u) => u.类型 !== '循环向量')
  const 出边 = new Map<string, string[]>()
  const 入边 = new Map<string, string[]>()
  for (const u of 参与) {
    const 下们 = 普通出边(u, 表)
    出边.set(u.名, 下们)
    for (const 下 of 下们) {
      const 组 = 入边.get(下) ?? []
      组.push(u.名)
      入边.set(下, 组)
    }
  }

  // 「能到结束」的集合：结束自己 + 反向能走到结束的
  const 到结束 = new Set<string>()
  if (结束 && 表.has(结束)) {
    const 队 = [结束]
    while (队.length) {
      const 名 = 队.shift()!
      if (到结束.has(名)) continue
      到结束.add(名)
      for (const 上 of 入边.get(名) ?? []) if (!到结束.has(上)) 队.push(上)
    }
  }

  const ys = new Map<string, number>()
  const xs = new Map<string, number>()
  if (开始 && 表.has(开始)) {
    ys.set(开始, 0)
    xs.set(开始, 0)
  }

  // ① 深覆盖浅：反复松弛，深的那次覆盖浅的
  let 有变化 = true
  let 轮 = 0
  while (有变化 && 轮 <= 参与.length + 2) {
    有变化 = false
    轮++
    for (const u of 参与) {
      const 我y = ys.get(u.名)
      if (我y === undefined) continue
      const 我x = xs.get(u.名) ?? 0
      const 下们 = 出边.get(u.名) ?? []
      const n = 下们.length
      for (let i = 0; i < n; i++) {
        const 下 = 下们[i]
        const 待y = 我y + 1
        const 旧y = ys.get(下)
        if (旧y !== undefined && 旧y >= 待y) continue // 不更深就不覆盖（同深度先到的算）
        const 待x = 到结束.has(下)
          ? 我x + (i - (n - 1) / 2) * 格宽
          : -(我x + i * 格宽) // ② 连不到结束的往左边长
        ys.set(下, 待y)
        xs.set(下, 待x)
        有变化 = true
      }
    }
  }

  // 结束永远在最下面
  let 最大y = 0
  for (const v of ys.values()) if (v > 最大y) 最大y = v
  if (结束 && 表.has(结束)) {
    ys.set(结束, 最大y + 1)
    xs.set(结束, 0)
    最大y += 1
  }

  // ③ 同层等距：先把每层成员按 x 排好，再自顶向下重新定 x
  const 行们: string[][] = []
  for (let L = 0; L <= 最大y; L++) 行们.push([])
  for (const u of 参与) {
    const L = ys.get(u.名)
    if (L === undefined) continue
    ;(行们[L] ??= []).push(u.名)
  }
  for (const 行 of 行们) 行.sort((a, b) => (xs.get(a) ?? 0) - (xs.get(b) ?? 0))

  const 宽 = (行: string[]): number => {
    let 大 = 0
    for (const 名 of 行) 大 = Math.max(大, Math.abs(xs.get(名) ?? 0))
    return 大
  }

  const 已排 = new Map<string, number>()
  for (let L = 0; L < 行们.length; L++) {
    const 行 = 行们[L]
    if (!行.length) continue
    // 一个单元独占一层时不重排：等距只对「同一层有两个以上」有意义，
    // 否则单链（开始→甲→乙→结束）会被全都拉回中线，又叠成一条竖线（用户 m20911 的迷惑点）。
    if (行.length === 1) {
      已排.set(行[0], xs.get(行[0]) ?? 0)
      continue
    }
    const 上宽 = L > 0 ? 宽(行们[L - 1]) : 0
    const 下宽 = L + 1 < 行们.length ? 宽(行们[L + 1]) : 0
    const 邻宽 = Math.max(上宽, 下宽)
    const 间隔 = Math.max((2 * 邻宽) / (行.length + 1), 格宽)
    for (let i = 0; i < 行.length; i++) {
      已排.set(行[i], (i - (行.length - 1) / 2) * 间隔)
    }
  }

  // ④ 连不到开始、但能到结束的：从结束倒着推，放最右边
  const 已定位 = new Set([...ys.keys()])
  let 右界 = 0
  for (const v of 已排.values()) 右界 = Math.max(右界, v)
  if (结束 && 表.has(结束) && 已排.has(结束)) {
    const 到结束层 = new Map<string, number>([[结束, 0]])
    const 队 = [结束]
    while (队.length) {
      const 名 = 队.shift()!
      const 层 = 到结束层.get(名) ?? 0
      for (const 上 of 入边.get(名) ?? []) {
        if (已定位.has(上)) continue
        if (到结束层.has(上)) continue
        到结束层.set(上, 层 + 1)
        队.push(上)
      }
    }
    右界 += 格宽
    for (const [名, 层] of 到结束层) {
      if (名 === 结束) continue
      ys.set(名, (ys.get(结束) ?? 0) - 层)
      已排.set(名, 右界)
      已定位.add(名)
    }
  }

  // ⑤ 两头都不连的：放在开始那一排的右边，间隔 m
  let 尾 = 右界
  for (const u of 参与) {
    if (已定位.has(u.名)) continue
    尾 += 格宽
    ys.set(u.名, 0)
    已排.set(u.名, 尾)
    已定位.add(u.名)
  }

  // 落到像素：整体平移到画布内（客户端画布只往右下撑，负坐标会被裁掉）
  let 最小x = 0
  let 最小y = 0
  for (const v of 已排.values()) 最小x = Math.min(最小x, v)
  for (const v of ys.values()) 最小y = Math.min(最小y, v)

  const 坐标 = new Map<string, [number, number]>()
  for (const u of 参与) {
    const x = 已排.get(u.名)
    const y = ys.get(u.名)
    if (x === undefined || y === undefined) continue
    坐标.set(u.名, [Math.round(x - 最小x) + 左留, Math.round((y - 最小y) * 格高) + 上留])
  }

  const 层数 = 最大y - 最小y + 1
  return { 坐标, 层数 }
}

export const 自动排列: 命令定义 = {
  名: 'blueprint.arrange',
  说明: '自动排列蓝图里的单元：开始在最上、结束在最下，其余按普通向量分层，尽量少交叉',
  中文: ['自动排列', '排列', '整理蓝图', '自动布局'],
  执行(参数): 结果 {
    const 定 = 定位项目(参数)
    if (!定.ok) return 定
    const 项目目录 = 定.数据.项目目录

    const 配置 = 生效配置(String(第三层项目配置(项目目录).项目名 ?? ''), 项目目录)
    const 蓝图名 = String(参数.蓝图 ?? 配置.蓝图.默认名).trim().replace(/\.json$/i, '')
    if (!蓝图名) return 失败('参数', '「蓝图」不能是空的', '蓝图')

    const 蓝图文件 = path.join(项目目录, 产物文件名(配置, 蓝图名).蓝图)
    if (!fs.existsSync(蓝图文件)) {
      return 失败('不存在', `蓝图不存在：${蓝图文件}`, 蓝图文件)
    }

    const 蓝图 = JSON.parse(fs.readFileSync(蓝图文件, 'utf8')) as 蓝图
    if (!Array.isArray(蓝图.单元) || !蓝图.单元.length) {
      return 成功({ 蓝图: 蓝图名, 排列: 0, 说明: '蓝图里没有单元' })
    }

    const 单元们 = 蓝图.单元
    const 表 = new Map(单元们.map((u) => [u.名, u]))
    const 开始 = 蓝图.开始 ?? 单元们.find((u) => u.类型 === '开始')?.名
    const 结束 = 蓝图.结束 ?? 单元们.find((u) => u.类型 === '结束')?.名

    const 布局 = 排坐标(单元们, 表, 开始, 结束)

    const 跳过: string[] = []
    for (const u of 单元们) {
      if (u.类型 === '循环向量') {
        跳过.push(u.名) // 回边不占格子
        continue
      }
      const p = 布局.坐标.get(u.名)
      if (p) u.坐标 = p
    }

    蓝图.单元 = 单元们.map(规整单元)
    蓝图.同步性 = 算同步性(蓝图)
    // 坐标不是数据，别动同步性以外的东西
    fs.writeFileSync(蓝图文件, JSON.stringify(蓝图, null, 2) + '\n', 'utf8')

    return 成功({
      蓝图: 蓝图名,
      排列: 布局.坐标.size,
      层数: 布局.层数,
      ...(跳过.length ? { 没占格子的: 跳过 } : {}),
    })
  },
}
