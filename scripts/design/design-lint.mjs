#!/usr/bin/env node
// 检查 DESIGN.md：先跑 Google 的 `design.md lint`，再补它不管的几条。
//
//   node scripts/design/design-lint.mjs               严格：还有 TODO( 也算失败（CI 用）
//   node scripts/design/design-lint.mjs --allow-todo  第 5 步写完之前用
//
// `design.md lint` 只在出现 error 时退出 1；对比度不足、章节顺序错只是 warning，
// 退出码照样是 0。这里把这几类 warning 也当失败。
// 它也只对 components 里成对写出的「底色 + 文字色」算对比度，所以这里要求
// 每个 X / X-foreground 都写成了一个组件，否则漏掉的配对根本不会被算。
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { isDark, isRaw, loadConfig, readDesign } from './lib.mjs'

const allowTodo = process.argv.includes('--allow-todo')
// 改完文件钩子用：对比度不足只提示不拦。接管已有项目时现有界面的对比度问题要留到第 5 步改，
// 不能每改一次 DESIGN.md 就被要求先修。严格检查（CI、design:check）照常当失败。
const warnContrast = process.argv.includes('--warn-contrast')
const notes = []
const cfg = loadConfig()
const file = cfg.design
const rel = relative(cfg.root, file)
const problems = []

const FATAL_WARNINGS = new Set(['contrast-ratio', 'section-order', 'missing-typography', 'broken-ref'])

function runGoogleLint() {
  const local = join(cfg.app, 'node_modules', '.bin', 'design.md')
  const [cmd, args] = existsSync(local) ? [local, ['lint', file]] : ['npx', ['-y', '@google/design.md@0.4.0', 'lint', file]]
  const r = spawnSync(cmd, args, { encoding: 'utf8', cwd: cfg.app })
  try {
    return JSON.parse(r.stdout)
  } catch {
    problems.push(`design.md lint 没有输出 JSON：${(r.stderr || r.stdout || '').trim().slice(0, 400)}`)
    return { findings: [] }
  }
}

for (const f of runGoogleLint().findings ?? []) {
  const where = f.path ? `${f.path}：` : ''
  if (warnContrast && f.rule === 'contrast-ratio') notes.push(`${where}${f.message}`)
  else if (f.severity === 'error' || FATAL_WARNINGS.has(f.rule) || /duplicate/i.test(f.message)) problems.push(`${where}${f.message}`)
}

const { tokens, body, text } = readDesign(file, cfg.app)
const colors = tokens.colors ?? {}
const components = tokens.components ?? {}
const pairs = new Set(
  Object.values(components)
    .filter((c) => c && c.backgroundColor && c.textColor)
    .map((c) => `${c.backgroundColor}|${c.textColor}`),
)
for (const [k, v] of Object.entries(colors)) {
  const m = String(v).match(/^\{colors\.([\w-]+)\}$/)
  if (m && !(m[1] in colors)) problems.push(`colors.${k} 引用了不存在的 {colors.${m[1]}}`)
}
const ref = (n) => `{colors.${n}}`
const need = []
const usage = Object.keys(colors).filter((k) => !isRaw(k) && !isDark(k))
if (colors.background && colors.foreground) need.push(['background', 'foreground'])
for (const k of usage) if (colors[`${k}-foreground`] && !k.endsWith('-foreground')) need.push([k, `${k}-foreground`])
for (const [bg, fg] of [...need]) if (colors[`dark-${bg}`] && colors[`dark-${fg}`]) need.push([`dark-${bg}`, `dark-${fg}`])
for (const [bg, fg] of need) {
  if (!pairs.has(`${ref(bg)}|${ref(fg)}`)) {
    problems.push(`components 里缺「${bg} 底 + ${fg} 字」这一对，design.md lint 不会算它的对比度；照模板加一个组件`)
  }
}

// 有深色模式时，每个用途变量都要有 dark- 版本。少一个不会报错，只是深色下那处
// 悄悄用了浅色的值，而且只在特定元素上露出来。
if (Object.keys(colors).some(isDark)) {
  const missing = usage.filter((k) => !(`dark-${k}` in colors))
  if (missing.length) problems.push(`这些用途变量没有深色值，深色模式下会沿用浅色：${missing.map((k) => `dark-${k}`).join('、')}`)
}
if (!/^## Decisions Log\s*$/m.test(body)) problems.push('缺「## Decisions Log」一节：每个偏离默认、偏离客户品牌手册的决策都要记在这里')
if (!allowTodo) {
  const todos = text.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => l.includes('TODO('))
  for (const [n, l] of todos.slice(0, 20)) problems.push(`第 ${n} 行还有没填的 TODO：${l.trim().slice(0, 80)}`)
}

if (notes.length) console.log(`对比度不足（暂不拦，第 5 步要修）：\n${notes.map((n) => `  - ${n}`).join('\n')}`)
if (problems.length) {
  console.error(`✗ ${rel}\n${problems.map((p) => `  - ${p}`).join('\n')}`)
  process.exit(1)
}
console.log(`✓ ${rel} 通过（含对比度、章节顺序、配对覆盖${allowTodo ? '；未检查 TODO' : ''}）`)
