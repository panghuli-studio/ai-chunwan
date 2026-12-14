#!/usr/bin/env node
// 已有项目接管的第一步：从现有全局样式读出颜色、圆角、字体，改写 DESIGN.md 的 YAML 头，
// 让接下来的 `design-tokens.mjs --adopt` 不改变页面外观。先换工具链、确认页面不变，再按流程改设计。
//
//   node scripts/design/import-css.mjs           改写 DESIGN.md 的 YAML 头（正文不动，决策记录加一行）
//   node scripts/design/import-css.mjs --print   只打印 YAML
//
// 只读生成段之外的 :root、深色块（按 .claude/frontend.json 的 dark）、@theme。
// 读不懂的值（calc 套 var 以外的写法、非颜色变量）原样留在 CSS 里，结尾列出来。
import { readFileSync, writeFileSync } from 'node:fs'
import { relative } from 'node:path'
import { extractBlock, loadConfig, readDesign, yamlParser } from './lib.mjs'

const cfg = loadConfig()
const css = readFileSync(cfg.css, 'utf8')
// 只放了一对空标记（样式在 JS 里时要先手工放好位置）不算接管过
if (/--[\w-]+\s*:/.test(extractBlock(css)?.text ?? '')) {
  throw new Error(`${relative(cfg.root, cfg.css)} 里已经有生成段：import 只用于还没接管的项目。先接管再导入弄反了的话，git checkout 样式文件和 DESIGN.md 再来`)
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function decls(source) {
  const out = {}
  for (const m of css.matchAll(new RegExp(source, 'g'))) {
    // 块里最后一个声明可以不写分号
    for (const d of m[1].matchAll(/--([\w-]+)\s*:\s*([^;]+?)\s*(?:;|$)/g)) out[d[1]] = d[2].trim()
  }
  return out
}
const root = decls(String.raw`(?:^|\n)\s*:root\s*\{([^{}]*)\}`)
const dark =
  cfg.dark === 'media'
    ? decls(String.raw`@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([^{}]*)\}`)
    : decls(String.raw`(?:^|\n)\s*${esc(cfg.dark === 'class' ? '.dark' : cfg.dark)}\s*\{([^{}]*)\}`)
const theme = decls(String.raw`(?:^|\n)\s*@theme(?:\s+inline)?\s*\{([^{}]*)\}`)

const KEYWORDS = new Set(['inherit', 'initial', 'unset', 'none', 'auto', 'normal'])
const isColorLiteral = (v) =>
  /^(#[0-9a-f]{3,8}|(rgba?|hsla?|oklch|oklab|lab|lch|hwb|color-mix)\(.*\)|transparent|currentcolor)$/i.test(v) ||
  (/^[a-z]+$/i.test(v) && !KEYWORDS.has(v.toLowerCase()))

const colors = {}
const skipped = []
for (const [k, v] of Object.entries(root)) {
  if (k === 'radius' || k.startsWith('font-')) continue
  const ref = v.match(/^var\(--([\w-]+)\)$/)
  if (ref && root[ref[1]] !== undefined) colors[k] = `{colors.${ref[1]}}`
  else if (isColorLiteral(v)) colors[k] = v
  else skipped.push(`--${k}: ${v}`)
}
for (const [k, v] of Object.entries(dark)) {
  if (!(k in colors)) {
    if (k !== 'radius') skipped.push(`深色块里的 --${k}（浅色没有同名变量）`)
    continue
  }
  const ref = v.match(/^var\(--([\w-]+)\)$/)
  if (ref && ref[1] in colors) colors[`dark-${k}`] = ref[1] in dark ? `{colors.dark-${ref[1]}}` : `{colors.${ref[1]}}`
  else if (isColorLiteral(v)) colors[`dark-${k}`] = v
  else skipped.push(`深色块 --${k}: ${v}`)
}
if (!Object.keys(colors).length) throw new Error(`${relative(cfg.root, cfg.css)} 的 :root 里没读到颜色变量`)

const { tokens, body } = readDesign(cfg.design, cfg.app)

// 圆角：shadcn 的写法是 --radius 一个基准，@theme inline 里各档写成倍数或减法。换算成具体值。
const SHADCN_MULT = { sm: 0.6, md: 0.8, lg: 1, xl: 1.4, '2xl': 1.8, '3xl': 2.2, '4xl': 2.6 }
const rounded = { ...(tokens.rounded ?? {}) }
const base = root.radius?.match(/^([\d.]+)(px|rem|em)$/)
if (base) {
  const n = Number(base[1])
  const unit = base[2]
  const fmt = (x) => `${Number(x.toFixed(4))}${unit}`
  for (const k of Object.keys(rounded)) {
    const t = theme[`radius-${k}`]
    let m
    if (!t) rounded[k] = SHADCN_MULT[k] ? fmt(n * SHADCN_MULT[k]) : rounded[k]
    else if (t === 'var(--radius)') rounded[k] = fmt(n)
    else if ((m = t.match(/^calc\(var\(--radius\)\s*\*\s*([\d.]+)\)$/))) rounded[k] = fmt(n * Number(m[1]))
    else if ((m = t.match(/^calc\(var\(--radius\)\s*([+-])\s*([\d.]+)px\)$/))) {
      const px = Number(m[2]) / (unit === 'px' ? 1 : 16)
      rounded[k] = fmt(m[1] === '-' ? n - px : n + px)
    } else if (/^[\d.]+(px|rem|em)$/.test(t)) rounded[k] = t
  }
}

// 字体：沿用项目现在的字体变量（多半是 next/font 给的），后面补中文回落字体。
const CJK = '"PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif'
const sans = theme['font-sans']
const heading = theme['font-heading'] && theme['font-heading'] !== 'var(--font-sans)' ? theme['font-heading'] : null
const mono = theme['font-mono']
const typography = structuredClone(tokens.typography ?? {})
for (const [k, t] of Object.entries(typography)) {
  if (/^(mono|numeric)/.test(k)) {
    if (mono) t.fontFamily = `${mono}, ui-monospace, monospace`
  } else if (/^(headline|display)/.test(k) && heading) t.fontFamily = `${heading}, ${CJK}`
  else if (sans) t.fontFamily = `${sans}, ${CJK}`
}

// 每对底色和文字色写成一个组件，design.md lint 才算它的对比度。
const components = {}
const usage = Object.keys(colors).filter((k) => !k.startsWith('dark-'))
const pair = (name, bg, fg) => {
  if (colors[bg] !== undefined && colors[fg] !== undefined) components[name] = { backgroundColor: `{colors.${bg}}`, textColor: `{colors.${fg}}` }
}
pair('page', 'background', 'foreground')
pair('page-muted-text', 'background', 'muted-foreground')
pair('destructive-text', 'background', 'destructive')
for (const k of usage) if (!k.endsWith('-foreground')) pair(k, k, `${k}-foreground`)
for (const name of Object.keys(components)) {
  const { backgroundColor: bg, textColor: fg } = components[name]
  const strip = (r) => r.slice('{colors.'.length, -1)
  pair(`${name}-dark`, `dark-${strip(bg)}`, `dark-${strip(fg)}`)
}

const next = { ...tokens, colors, typography, rounded, components }
const YAML = yamlParser(cfg.app)
const doc = new YAML.Document(next)
doc.commentBefore = ` 由 import-css.mjs 从 ${relative(cfg.app, cfg.css)} 导入：值等于接管前的外观。第 5 步按需求简报改写。`
const yaml = doc.toString({ lineWidth: 0 })

if (process.argv.includes('--print')) {
  console.log(yaml)
  process.exit(0)
}

const today = new Date().toISOString().slice(0, 10)
const row = `| ${today} | 设计变量从 \`${relative(cfg.app, cfg.css)}\` 导入，接管时外观不变 | 先换工具链、确认页面不变，再按流程改设计 | 直接用模板默认值（会立刻改变外观） |`
// 模板自带的那行决策（muted-foreground 调深）说的是模板默认值，对导入的项目不成立
const kept = body.split('\n').filter((l) => !l.includes('模板默认值取 shadcn 中性色')).join('\n')
writeFileSync(cfg.design, `---\n${yaml}---\n${kept.trimEnd()}\n${row}\n`)
console.log(`✓ 已从 ${relative(cfg.root, cfg.css)} 导入 ${usage.length} 个颜色变量（深色 ${Object.keys(colors).length - usage.length} 个）、${Object.keys(components).length} 对配色到 ${relative(cfg.root, cfg.design)}`)
if (skipped.length) console.log(`  没导入、留在 CSS 里的：\n${skipped.map((s) => `  - ${s}`).join('\n')}`)
console.log('  下一步：node scripts/design/design-tokens.mjs --adopt，然后确认页面外观没变')
