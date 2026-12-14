#!/usr/bin/env node
// PostToolUse（Write | Edit | MultiEdit）：agent 每改完一个前端文件立刻查。
// 退出码 2 撤不回这次修改，只是把报错喂回给 agent，让它当场改。
// 只跑秒级的检查；构建、截图在 Stop 钩子和 CI。
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join, relative, resolve, sep } from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8') || '{}')
const file = input.tool_input?.file_path
if (!file || process.env.FRONTEND_CHECK === 'off') process.exit(0)

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()
const cfgFile = join(root, '.claude', 'frontend.json')
if (!existsSync(cfgFile)) process.exit(0)
const cfg = JSON.parse(readFileSync(cfgFile, 'utf8'))
const app = resolve(root, cfg.app ?? '.')
const scripts = join(app, 'scripts', 'design')
const abs = resolve(root, file)
const inside = (dir) => abs === dir || abs.startsWith(dir + sep)
const failures = []

function run(label, cmd, args) {
  const r = spawnSync(cmd, args, { cwd: app, encoding: 'utf8', timeout: 90_000 })
  if (r.status !== 0) failures.push(`【${label}】\n${`${r.stdout}\n${r.stderr}`.trim()}`)
}

const ext = extname(abs)
if (inside(app) && ['.tsx', '.jsx'].includes(ext) && !abs.includes(`${sep}node_modules${sep}`)) {
  const eslint = join(app, 'node_modules', '.bin', 'eslint')
  // 只看 error：文件里本来就有的 warning（如复杂度）不该让改一行字的人被拖去重构
  if (existsSync(eslint)) run('eslint', eslint, ['--quiet', '--no-warn-ignored', abs])
  run('组件库底座', 'node', [join(scripts, 'check-ui-base.mjs'), abs])
}

const design = resolve(app, cfg.design ?? 'DESIGN.md')
const css = resolve(app, cfg.css ?? 'app/globals.css')
if (abs === design) run('DESIGN.md', 'node', [join(scripts, 'design-lint.mjs'), '--allow-todo', '--warn-contrast'])
if (abs === design || abs === css) run('设计变量一致性', 'node', [join(scripts, 'design-tokens.mjs'), '--check'])

const pages = join(resolve(root, cfg.docs ?? 'docs/design'), 'pages')
if (inside(pages) && ext === '.md') run('页面说明', 'node', [join(scripts, 'check-design-docs.mjs'), abs])

if (failures.length) {
  console.error(`${relative(root, abs)} 改完后的检查没通过，先修好再继续：\n\n${failures.join('\n\n')}`)
  process.exit(2)
}
