#!/usr/bin/env node
// DESIGN.md 的 YAML 是设计变量的唯一来源，这个脚本把它写进 CSS 里一对标记之间的那段。
//
//   node scripts/design/design-tokens.mjs           生成并写回
//   node scripts/design/design-tokens.mjs --check   只比对，不一致退出 1（钩子和 CI 用）
//   node scripts/design/design-tokens.mjs --print   打印生成结果，不写文件
//   node scripts/design/design-tokens.mjs --adopt   接管已有项目：先删掉标记段之外
//                                                   与生成变量同名的手写声明（shadcn init
//                                                   留下的 :root / .dark / @theme inline），再生成
//
// 标记之外的 CSS 归人和 agent 管；标记之内只许由本脚本改。
// Google 的 `design.md export` 替代不了它：会把 oklch 转成十六进制、加 --color- 前缀、
// 不支持深色模式，而 shadcn 要的是 --background 这类名字和 .dark 一套。
import { readFileSync, writeFileSync } from 'node:fs'
import { relative } from 'node:path'
import { MARK_END, MARK_START, colorValue, extractBlock, isDark, isRaw, loadConfig, readDesign } from './lib.mjs'

const args = new Set(process.argv.slice(2))
const cfg = loadConfig()
const { tokens } = readDesign(cfg.design, cfg.app)
const colors = tokens.colors ?? {}
const typography = tokens.typography ?? {}
const rounded = tokens.rounded ?? {}
const spacing = tokens.spacing ?? {}
const rel = (p) => relative(cfg.root, p)

const raw = Object.keys(colors).filter(isRaw)
const usage = Object.keys(colors).filter((k) => !isRaw(k) && !isDark(k))
const dark = Object.keys(colors).filter(isDark)

for (const d of dark) {
  const base = d.slice('dark-'.length)
  if (!usage.includes(base)) throw new Error(`colors.${d} 没有对应的用途层变量 colors.${base}`)
}

const decl = (name, value) => `  --${name}: ${value};`
const val = (name) => colorValue(colors[name], colors).css

function fontStack(prefixes) {
  const hit = Object.entries(typography).find(([k]) => prefixes.some((p) => k === p || k.startsWith(`${p}-`)))
  return hit?.[1]?.fontFamily
}

// Tailwind 的 @theme inline 变量不一定输出成 :root 上的 CSS 变量，所以工具类里
// 直接写字体栈，不写 var(--font-sans)；普通 CSS 模式下变量一定存在，才引用变量。
function typeUtility(t, families, useVars) {
  const lines = []
  if (t.fontFamily) {
    const role = useVars && Object.entries(families).find(([, f]) => f === t.fontFamily)?.[0]
    lines.push(`font-family: ${role ? `var(--font-${role})` : t.fontFamily};`)
  }
  if (t.fontSize) lines.push(`font-size: ${t.fontSize};`)
  if (t.fontWeight !== undefined) lines.push(`font-weight: ${t.fontWeight};`)
  if (t.lineHeight !== undefined) lines.push(`line-height: ${t.lineHeight};`)
  if (t.letterSpacing) lines.push(`letter-spacing: ${t.letterSpacing};`)
  if (t.fontFeature) lines.push(`font-feature-settings: ${t.fontFeature};`)
  if (t.fontVariation) lines.push(`font-variation-settings: ${t.fontVariation};`)
  return lines
}

function generate() {
  const out = [`${MARK_START} 由 ${rel(cfg.design)} 生成，改值先改那里再运行 scripts/design/design-tokens.mjs */`]

  // 用途层单独一个 :root 放最前，深色块和它的键一一对应；原始值层另起一块。
  // 有的项目用测试比对「:root 和深色块的键一致」，混在一起会对不上。
  const root = usage.map((k) => decl(k, val(k)))
  if (cfg.mode === 'tailwind' && rounded.lg) root.push(decl('radius', rounded.lg))
  out.push(':root {', ...root, '}')

  if (dark.length) {
    const body = dark.map((d) => decl(d.slice('dark-'.length), val(d)))
    // dark：class → .dark；media → 跟随系统；其他字符串当选择器原样用，如 [data-theme='dark']
    if (cfg.dark === 'media') out.push('@media (prefers-color-scheme: dark) {', ':root {', ...body, '}', '}')
    else out.push(`${cfg.dark === 'class' ? '.dark' : cfg.dark} {`, ...body, '}')
  }
  if (raw.length) out.push(':root {', ...raw.map((k) => decl(k, val(k))), '}')

  const families = {
    sans: fontStack(['body']),
    heading: fontStack(['headline', 'display']),
    mono: fontStack(['mono', 'numeric']),
  }

  if (cfg.mode === 'tailwind') {
    const theme = []
    if (families.sans) theme.push(decl('font-sans', families.sans))
    if (families.heading ?? families.sans) theme.push(decl('font-heading', families.heading ?? families.sans))
    if (families.mono) theme.push(decl('font-mono', families.mono))
    for (const k of usage) theme.push(decl(`color-${k}`, `var(--${k})`))
    for (const [k, v] of Object.entries(rounded)) theme.push(decl(`radius-${k}`, v))
    for (const [k, v] of Object.entries(spacing)) theme.push(decl(k === 'base' ? 'spacing' : `spacing-${k}`, v))
    out.push('@theme inline {', ...theme, '}')
    for (const [k, t] of Object.entries(typography)) {
      out.push(`@utility type-${k} {`, ...typeUtility(t, families, false).map((l) => `  ${l}`), '}')
    }
  } else {
    // 不用 Tailwind 的项目（服务端拼 HTML 等）：字体和字号给成普通 class。
    const vars = []
    for (const [role, f] of Object.entries(families)) if (f) vars.push(decl(`font-${role}`, f))
    for (const [k, v] of Object.entries(rounded)) vars.push(decl(`radius-${k}`, v))
    for (const [k, v] of Object.entries(spacing)) vars.push(decl(`spacing-${k}`, v))
    if (vars.length) out.push(':root {', ...vars, '}')
    for (const [k, t] of Object.entries(typography)) {
      out.push(`.type-${k} {`, ...typeUtility(t, families, true).map((l) => `  ${l}`), '}')
    }
  }
  out.push(MARK_END)
  return out.join('\n')
}

// 生成段会定义的那些块：:root、深色块、@theme。只在这几种块里找重复定义——
// `.theme-x { --primary: … }` 这类有意的作用域覆盖不算。
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const darkSel = cfg.dark === 'class' ? '.dark' : cfg.dark === 'media' ? null : cfg.dark
const BLOCKS = new RegExp(
  String.raw`(^|\n)([ \t]*(:root|${darkSel ? esc(darkSel) : '(?!)'}|@theme(?:\s+inline)?)\s*\{)([^{}]*)\}`,
  'g',
)
const MEDIA_ROOT = /(@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*)(:root\s*\{)([^{}]*)\}(\s*\})/g
// 声明可能在行首，也可能挤在同一行的分号或花括号后面（`:root{--fg:#111;--mut:#555}`）
// 用后行断言只看前面的分隔符、不消耗它，否则上一个声明吃掉的分号会让下一个匹配不上
// 块里最后一个声明可以不写分号（`--r:12px}`），也要认
const DECL = /(?<=^|[\n;{])[ \t]*--([\w-]+)\s*:[^;{}]*?(?:;|(?=\s*$))/g
const owned = () => new Set([...generate().matchAll(/^\s*--([\w-]+)\s*:/gm)].map((m) => m[1]))

function outsideParts(css) {
  const block = extractBlock(css)
  return block ? [css.slice(0, block.start), css.slice(block.end)] : [css]
}

// 生成段之外再定义同名变量，后写的会覆盖生成值，改 DESIGN.md 就悄悄失效。
function strays(css) {
  const names = owned()
  const found = new Set()
  for (const part of outsideParts(css)) {
    const bodies = [...part.matchAll(BLOCKS)].map((m) => m[4])
    if (cfg.dark === 'media') bodies.push(...[...part.matchAll(MEDIA_ROOT)].map((m) => m[3]))
    for (const b of bodies) for (const d of b.matchAll(DECL)) if (names.has(d[1])) found.add(d[1])
  }
  return [...found]
}

// 只删和生成变量同名的声明（跨行的值也整条删）；块里还有别的内容就留着块，删空了才整块去掉。
// 只删生成段真正会输出的变量；没生成的（比如项目自己的 --font-sans 而 DESIGN.md 没写字体）留着。
function adopt(css) {
  const names = owned()
  const strip = (inner) => inner.replace(DECL, (d, name) => (names.has(name) ? '' : d))
  const clean = (part) =>
    part
      .replace(BLOCKS, (all, nl, open, _sel, inner) => {
        const kept = strip(inner)
        return kept.trim() ? `${nl}${open}${kept}}` : nl
      })
      .replace(MEDIA_ROOT, (all, media, open, inner, close) => {
        const kept = strip(inner)
        return kept.trim() ? `${media}${open}${kept}}${close}` : ''
      })
  const block = extractBlock(css)
  const out = block ? clean(css.slice(0, block.start)) + block.text + clean(css.slice(block.end)) : clean(css)
  return out.replace(/\n{3,}/g, '\n\n')
}

const next = generate()
if (args.has('--print')) {
  console.log(next)
  process.exit(0)
}

let css = readFileSync(cfg.css, 'utf8')
if (args.has('--adopt')) css = adopt(css)
const block = extractBlock(css)

if (args.has('--check')) {
  const problems = []
  if (!block) problems.push(`${rel(cfg.css)} 里没有 design-tokens 标记段；运行一次 design-tokens.mjs 生成`)
  else {
    if (block.text !== next) problems.push(`${rel(cfg.css)} 的生成段和 ${rel(cfg.design)} 不一致：有人手改了 CSS，或改了 DESIGN.md 没重新生成`)
    const dup = strays(css)
    if (dup.length) problems.push(`生成段之外又定义了 ${dup.map((n) => `--${n}`).join('、')}，会覆盖生成值；删掉这些手写定义`)
  }
  if (problems.length) {
    console.error(problems.map((p) => `✗ ${p}`).join('\n'))
    process.exit(1)
  }
  console.log(`✓ ${rel(cfg.css)} 与 ${rel(cfg.design)} 一致`)
  process.exit(0)
}

let written
if (block) written = css.slice(0, block.start) + next + css.slice(block.end)
else if (!cfg.css.endsWith('.css')) {
  // 样式写在 JS 等文件里时，生成段放哪只有人知道（比如某个模板字符串里面），不猜
  throw new Error(`${rel(cfg.css)} 不是 .css 文件：先在要放生成段的地方写一对标记 /* design-tokens:start */ 和 /* design-tokens:end */，再运行`)
} else {
  // 第一次生成：放在 @import / @custom-variant / @plugin 这些开头指令之后。
  const lines = css.split('\n')
  let at = 0
  for (let i = 0; i < lines.length; i++) if (/^\s*@(import|custom-variant|plugin|source|config)\b/.test(lines[i])) at = i + 1
  lines.splice(at, 0, '', next, '')
  written = lines.join('\n')
}
writeFileSync(cfg.css, written)
const dup = strays(written)
console.log(`✓ 已写入 ${rel(cfg.css)}`)
if (dup.length) {
  console.error(`✗ 生成段之外还有 ${dup.map((n) => `--${n}`).join('、')} 的手写定义（多半是 shadcn init 留下的 :root / .dark / @theme inline），删掉后再跑 --check`)
  process.exit(1)
}
