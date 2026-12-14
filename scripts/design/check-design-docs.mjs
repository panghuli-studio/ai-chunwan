#!/usr/bin/env node
// 检查 docs/design/pages/ 下的页面说明。
//
//   node scripts/design/check-design-docs.mjs [页面说明.md ...]   不给参数时查整个 pages/ 目录
//
// 两条规则：
// 1. 页面说明只许引用设计变量，不许写色值和像素。要新值回 DESIGN.md 加，否则
//    页面说明会悄悄变成第二份设计系统，agent 不知道该信哪份。
// 2. 异常检查表 8 条每条都要填「做 / 不做 / 不适用」和理由，不许留空、不许删行。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'
import { loadConfig } from './lib.mjs'

const cfg = loadConfig()
const pagesDir = join(cfg.docs, 'pages')
const SITUATIONS = ['慢', '空的三种', '错的三种', '部分成功', '极值', '提交中', '断网', '数据过期']
const VERDICTS = new Set(['做', '不做', '不适用'])

// #333 这种全数字的三位色值不报：和 Issue 编号 #123 分不开。
const COLOR = /(^|[^\w&])(#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?|#(?=[0-9a-fA-F]{0,2}[a-fA-F])[0-9a-fA-F]{3})(?![\w-])|\b(rgba?|hsla?|oklch|oklab|lab|lch|hwb|color-mix)\(/
const PIXEL = /(^|[^\w.-])\d+(\.\d+)?px\b/
const ARBITRARY = /\b[a-z][\w-]*-\[[^\]]+\]/

function checkFile(file) {
  const problems = []
  const lines = readFileSync(file, 'utf8').split('\n')
  lines.forEach((line, i) => {
    const where = `第 ${i + 1} 行`
    if (COLOR.test(line)) problems.push(`${where} 写了色值：改成 DESIGN.md 里的变量名（如 muted-foreground）`)
    if (PIXEL.test(line)) problems.push(`${where} 写了像素值：改成 DESIGN.md 里的档位（如 gutter、rounded-xl、type-body-md）`)
    if (ARBITRARY.test(line)) problems.push(`${where} 写了任意值类名（如 p-[13px]）：改用设计变量`)
  })

  const head = lines.findIndex((l) => /^##\s*异常检查表/.test(l))
  if (head === -1) problems.push('缺「## 异常检查表」一节')
  else {
    const rows = []
    for (let i = head + 1; i < lines.length && !/^##\s/.test(lines[i]); i++) {
      // 行首行尾的竖线在 Markdown 里可写可不写
      const line = lines[i].trim()
      if (!line.startsWith('|')) continue
      const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
      if (cells.length < 4 || /^:?-+:?$/.test(cells[0]) || cells[0] === '#') continue
      rows.push({ n: i + 1, situation: cells[1], verdict: cells[2], reason: cells[3] })
    }
    for (const s of SITUATIONS) {
      const row = rows.find((r) => r.situation === s)
      if (!row) {
        problems.push(`异常检查表少了「${s}」这一行（8 行固定，不适用就填「不适用」）`)
        continue
      }
      if (!VERDICTS.has(row.verdict)) problems.push(`第 ${row.n} 行「${s}」的处理要填 做 / 不做 / 不适用，现在是「${row.verdict || '空'}」`)
      if (!row.reason || /TODO/.test(row.reason) || row.reason.length < 4) problems.push(`第 ${row.n} 行「${s}」缺理由（至少一句话）`)
    }
  }
  return problems
}

const args = process.argv.slice(2)
const files = args.length
  ? args.map((a) => resolve(a))
  : existsSync(pagesDir)
    ? readdirSync(pagesDir).filter((f) => f.endsWith('.md') && !f.startsWith('_')).map((f) => join(pagesDir, f))
    : []

let failed = 0
for (const f of files) {
  if (basename(f).startsWith('_')) continue
  const problems = checkFile(f)
  if (problems.length) {
    failed++
    console.error(`✗ ${relative(cfg.root, f)}\n${problems.map((p) => `  - ${p}`).join('\n')}`)
  }
}
if (failed) process.exit(1)
console.log(`✓ 页面说明 ${files.length} 份通过`)
