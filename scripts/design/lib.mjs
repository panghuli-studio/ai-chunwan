// 几个脚本共用的读取逻辑：找配置、读 DESIGN.md 的 YAML、解析颜色引用。
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createRequire } from 'node:module'

// 这些脚本给 agent 和 CI 看，出错时只要一行原因，不要堆栈。
process.on('uncaughtException', (e) => {
  console.error(`✗ ${e.message}`)
  process.exit(1)
})

export const MARK_START = '/* design-tokens:start'
export const MARK_END = '/* design-tokens:end */'

// 配置在仓库根的 .claude/frontend.json，由 install.mjs 写入。脚本可能从仓库根、
// 前端目录或子目录里被调用，所以从当前目录往上找。
export function loadConfig(from = process.cwd()) {
  let dir = resolve(from)
  for (;;) {
    const file = join(dir, '.claude', 'frontend.json')
    if (existsSync(file)) {
      const cfg = JSON.parse(readFileSync(file, 'utf8'))
      const root = dir
      const app = resolve(root, cfg.app ?? '.')
      return {
        ...cfg,
        root,
        app,
        design: resolve(app, cfg.design ?? 'DESIGN.md'),
        css: resolve(app, cfg.css ?? 'app/globals.css'),
        docs: resolve(root, cfg.docs ?? 'docs/design'),
        mode: cfg.mode ?? 'tailwind',
        dark: cfg.dark ?? 'class',
      }
    }
    const up = dirname(dir)
    if (up === dir) throw new Error('找不到 .claude/frontend.json，先运行 templates/web-design/install.mjs')
    dir = up
  }
}

// yaml 从前端项目的 node_modules 里找，脚本自己不带依赖。
export function yamlParser(app) {
  for (const base of [app, process.cwd(), import.meta.dirname]) {
    try {
      return createRequire(join(base, 'package.json'))('yaml')
    } catch {}
  }
  throw new Error('缺少 yaml 包：在前端目录执行 pnpm add -D yaml（或 npm i -D yaml）')
}

export function readDesign(file, app) {
  const text = readFileSync(file, 'utf8')
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
  if (!m) throw new Error(`${file} 没有 YAML 头（--- 包住的那段），设计变量无从读取`)
  const tokens = yamlParser(app).parse(m[1]) ?? {}
  return { text, tokens, body: text.slice(m[0].length), frontmatter: m[0] }
}

// 原始值层的名字是「色相-数字」或 white / black，其余都算用途层。
// 深色模式的值写成 dark-<名字>，指向同名的用途层变量。
export const isRaw = (name) => /^[a-z]+(-[a-z]+)*-\d{2,3}$/.test(name) || name === 'white' || name === 'black'
export const isDark = (name) => name.startsWith('dark-')

const REF = /^\{colors\.([\w-]+)\}$/
export function colorValue(value, colors, seen = []) {
  const v = String(value).trim()
  const m = v.match(REF)
  if (!m) return { css: v, ref: null }
  const target = m[1]
  if (!(target in colors)) throw new Error(`颜色引用 {colors.${target}} 指向不存在的变量`)
  if (seen.includes(target)) throw new Error(`颜色引用成环：${[...seen, target].join(' → ')}`)
  return { css: `var(--${target})`, ref: target }
}

export function extractBlock(css) {
  const s = css.indexOf(MARK_START)
  const e = css.indexOf(MARK_END)
  if (s === -1 || e === -1 || e < s) return null
  return { start: s, end: e + MARK_END.length, text: css.slice(s, e + MARK_END.length) }
}
