#!/usr/bin/env node
// PreToolUse（Write | Edit | MultiEdit）：拦住 agent 自己改设计变量。
// 拦两处：DESIGN.md 的 YAML 头，CSS 里 design-tokens 生成段。退出码 2 会拦下这次修改。
//
// 第 6 步（设计系统页客户确认）之后才启用：之前 agent 正是要写 DESIGN.md 的。
// 开发者要改值时，先建 .claude/design-tokens.unlock 这个空文件，改完删掉。
// 用 Bash 直接改文件拦不住；这里防的是顺手改，不是故意绕。
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8') || '{}')
const tool = input.tool_name
const args = input.tool_input ?? {}
if (!args.file_path) process.exit(0)

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()
const cfgFile = join(root, '.claude', 'frontend.json')
if (!existsSync(cfgFile) || existsSync(join(root, '.claude', 'design-tokens.unlock'))) process.exit(0)
const cfg = JSON.parse(readFileSync(cfgFile, 'utf8'))
const app = resolve(root, cfg.app ?? '.')
const design = resolve(app, cfg.design ?? 'DESIGN.md')
const css = resolve(app, cfg.css ?? 'app/globals.css')
const abs = resolve(root, args.file_path)
if (abs !== design && abs !== css) process.exit(0)

const regionOf = (text) => {
  if (abs === design) {
    const m = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/)
    return m ? [0, m[0].length] : null
  }
  const s = text.indexOf('/* design-tokens:start')
  const e = text.indexOf('/* design-tokens:end */')
  return s === -1 || e === -1 ? null : [s, e + '/* design-tokens:end */'.length]
}

const current = existsSync(abs) ? readFileSync(abs, 'utf8') : ''
const region = regionOf(current)
if (!region) process.exit(0)

let touches = false
if (tool === 'Write') {
  const next = regionOf(args.content ?? '')
  touches = !next || args.content.slice(...next) !== current.slice(...region)
} else {
  const edits = tool === 'MultiEdit' ? args.edits ?? [] : [args]
  // replace_all 会改到每一处，逐处看；否则只改第一处
  for (const e of edits) {
    const old = e.old_string ?? ''
    if (!old) continue
    for (let at = current.indexOf(old); at !== -1; at = e.replace_all ? current.indexOf(old, at + old.length) : -1) {
      if (at < region[1] && at + old.length > region[0]) touches = true
    }
  }
}
if (!touches) process.exit(0)

const what = abs === design ? 'DESIGN.md 的 YAML 头' : 'CSS 的设计变量生成段'
console.error(
  `不能改 ${what}：设计变量在设计系统页确认后锁定，改动要开发者批准。\n` +
    `需要新值或改值时，停下来说明要改什么、为什么，等开发者建 .claude/design-tokens.unlock 后再改 DESIGN.md 并运行 design-tokens.mjs。` +
    (abs === css ? '\nCSS 生成段永远不手改，改 DESIGN.md 后重新生成。' : ''),
)
process.exit(2)
