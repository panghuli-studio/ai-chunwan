#!/usr/bin/env node
// 已有项目接管时的「基线」：把现在违反设计规则的文件记下来，它们对设计规则只给警告，
// 新文件和迁移完的文件照常报错。这样存量违规不会拦住和设计无关的改动，新代码又守得住。
//
//   node scripts/design/lint-baseline.mjs           重新生成基线；只许变短，出现新文件就失败
//   node scripts/design/lint-baseline.mjs --init    第一次生成（接管时用）
//   node scripts/design/lint-baseline.mjs --status  打印还剩多少文件、多少处没迁移
//
// 基线写在前端目录的 eslint.design-baseline.json，由 eslint.design.mjs 读取。
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { loadConfig } from './lib.mjs'

const cfg = loadConfig()
const file = join(cfg.app, 'eslint.design-baseline.json')
const args = new Set(process.argv.slice(2))
const DESIGN = /^(shadcn|tailwindcss)\//

// 基线里的文件规则被降成 warn，所以按规则名统计 error 和 warning 两种，不看严重程度。
const eslint = join(cfg.app, 'node_modules', '.bin', 'eslint')
if (!existsSync(eslint)) throw new Error('前端目录里没有 eslint')
const r = spawnSync(eslint, ['.', '-f', 'json'], { cwd: cfg.app, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
let results
try {
  results = JSON.parse(r.stdout)
} catch {
  throw new Error(`eslint 没有输出 JSON：${(r.stderr || '').trim().slice(0, 400)}`)
}

const count = new Map()
for (const f of results) {
  const n = f.messages.filter((m) => DESIGN.test(m.ruleId ?? '')).length
  if (n) count.set(relative(cfg.app, f.filePath).replace(/[\\[\]{}()*?!+@]/g, '\\$&'), n)
}
const now = [...count.keys()].sort()
const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null

if (args.has('--status')) {
  const total = [...count.values()].reduce((a, b) => a + b, 0)
  console.log(`基线 ${old?.length ?? 0} 个文件；现在有设计规则违规的 ${now.length} 个文件、${total} 处`)
  for (const [f, n] of [...count].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  ${String(n).padStart(4)}  ${f}`)
  process.exit(0)
}

if (!old && !args.has('--init')) throw new Error('还没有基线：接管时用 --init 生成第一次')
if (old) {
  const added = now.filter((f) => !old.includes(f))
  if (added.length) {
    console.error(`✗ 这些文件不在基线里，却有设计规则违规；新代码要守规则，不能进基线：\n${added.map((f) => `  - ${f}`).join('\n')}`)
    process.exit(1)
  }
}
// 基线文件是给 eslint 当 files 用的 glob。Next 的动态路由目录 [id]、路由分组 (x) 里的括号
// 会被当成通配语法，原样写进去就匹配不上那个文件，所以转义。
writeFileSync(file, `${JSON.stringify(now, null, 2)}\n`)
const gone = old ? old.filter((f) => !now.includes(f)) : []
console.log(`✓ 基线 ${now.length} 个文件${gone.length ? `，这次迁移完 ${gone.length} 个：${gone.join('、')}` : ''}`)
