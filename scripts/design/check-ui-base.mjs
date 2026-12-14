#!/usr/bin/env node
// 前端必须站在组件库底座上：键盘、焦点、读屏、弹层贴边换向这些行为不自己写。
//
//   node scripts/design/check-ui-base.mjs [文件或目录 ...]   不给参数时扫整个前端目录
//
// 两层检查：
// 1. package.json：装了 react / next / vue 却没有任何组件库底座。
// 2. 页面代码：组件库目录（shadcn 的 components/ui）之外，出现手写的按钮、弹层、
//    菜单、可点击的 div。组件库目录本身就是在写底座，不查。
//
// 豁免：在那一行或上面两行写 `ui-base-ok: <理由>`（理由至少四个字）。
// 理由留在代码里，下次有人改这里时看得见当初的前提。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { extname, join, relative, resolve, sep } from 'node:path'
import { loadConfig } from './lib.mjs'

const cfg = loadConfig()
const uiDir = resolve(cfg.app, cfg.ui ?? 'components/ui')
const SKIP_DIRS = new Set(['node_modules', '.next', 'dist', 'build', 'out', 'coverage', 'e2e', 'test', 'tests', '__tests__', 'public'])
const EXTS = new Set(['.tsx', '.jsx'])

const FRAMEWORKS = /^(react|next|vue|nuxt|svelte|@sveltejs\/kit)$/
const BASES = [
  /^@base-ui\/react$/, /^radix-ui$/, /^@radix-ui\//, /^react-aria-components$/, /^@ark-ui\//,
  /^shadcn$/, /^@heroui\//, /^antd$/, /^@mui\/material$/, /^@mantine\/core$/, /^@chakra-ui\/react$/,
  /^primereact$/, /^naive-ui$/, /^element-plus$/, /^vuetify$/, /^@nuxt\/ui$/, /^radix-vue$/, /^reka-ui$/,
]

const RULES = [
  { re: /^button$/, msg: '手写 <button>：用 components/ui 的 Button，状态和焦点样式才统一' },
  { re: /^select$/, msg: '原生 <select>：用组件库的 Select / NativeSelect' },
  { re: /^dialog$/, msg: '手写 <dialog>：用组件库的 Dialog / AlertDialog / Sheet' },
  { re: /^input$/, attr: /\btype=["'{]?\s*["']?(checkbox|radio|range)\b/, msg: '原生勾选框 / 单选 / 滑块：用 Checkbox / RadioGroup / Slider' },
  { re: /^(div|span|li|td|tr|img|p|section|article)$/, attr: /\bonClick=/, msg: '可点击的非交互元素：键盘点不到、读屏读不出，改用 Button 或链接' },
  { re: /.*/, attr: /\brole=["'](dialog|alertdialog|menu|menubar|menuitem|listbox|combobox|tooltip|tablist|tab)["']/, msg: '手写的弹层 / 菜单 / 标签页（role=…）：用组件库对应组件' },
]

let failed = 0
const report = (where, msg) => {
  console.log(`✗ ${where}  ${msg}`)
  failed++
}

function checkPackage(file) {
  const pkg = JSON.parse(readFileSync(file, 'utf8'))
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })
  if (!deps.some((d) => FRAMEWORKS.test(d))) return
  const exempt = pkg['x-ui-base']
  if (typeof exempt === 'string' && /\S+\s*[—–-]\s*\S{4,}/.test(exempt)) return
  if (!deps.some((d) => BASES.some((re) => re.test(d)))) report(relative(cfg.root, file), '装了前端框架但没有组件库底座')
}

// 注释和 JS 字符串里的尖括号不是元素：`// 以前这里是 <button>`、`"<div onClick=x>"`。
// 标出这些区间，落在里面的 `<tag` 跳过。JSX 属性值（type="checkbox"）在 `<tag` 之后，不受影响；
// 只把前面是 = ( , : [ { ? & | ! + 或行首的引号当成 JS 字符串，免得 JSX 文本里的 Don't 被当成引号。
function masked(src) {
  const ranges = []
  let i = 0
  while (i < src.length) {
    const c = src[i]
    const two = src.slice(i, i + 2)
    if (two === '//') {
      const end = src.indexOf('\n', i)
      ranges.push([i, end === -1 ? src.length : end])
      i = end === -1 ? src.length : end
    } else if (two === '/*') {
      const end = src.indexOf('*/', i + 2)
      ranges.push([i, end === -1 ? src.length : end + 2])
      i = end === -1 ? src.length : end + 2
    } else if (c === '`' || ((c === '"' || c === "'") && /(^|[=(,:[{?&|!+]|return)\s*$/.test(src.slice(Math.max(0, i - 12), i)))) {
      let j = i + 1
      while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1
      ranges.push([i, j + 1])
      i = j + 1
    } else i++
  }
  return (pos) => ranges.some(([a, b]) => pos >= a && pos < b)
}

// 从 `<tag` 起读到配对的 `>`，跳过 {…} 和引号里的 `>`。
function tags(src) {
  const out = []
  const inMask = masked(src)
  const re = /<([a-z][\w-]*)\b/g
  let m
  while ((m = re.exec(src))) {
    if (inMask(m.index)) continue
    let i = re.lastIndex
    let depth = 0
    let quote = null
    for (; i < src.length; i++) {
      const c = src[i]
      if (quote) {
        if (c === quote) quote = null
        continue
      }
      if (c === '"' || c === "'" || c === '`') quote = c
      else if (c === '{') depth++
      else if (c === '}') depth--
      else if (c === '>' && depth === 0) break
    }
    out.push({ name: m[1], attrs: src.slice(re.lastIndex, i), at: m.index })
  }
  return out
}

function checkSource(file) {
  if (resolve(file).startsWith(uiDir + sep)) return
  const src = readFileSync(file, 'utf8')
  const lines = src.split('\n')
  const lineOf = (pos) => src.slice(0, pos).split('\n').length
  for (const t of tags(src)) {
    const rule = RULES.find((r) => r.re.test(t.name) && (!r.attr || r.attr.test(t.attrs)))
    if (!rule) continue
    const n = lineOf(t.at)
    const near = lines.slice(Math.max(0, n - 3), n).join('\n')
    if (/ui-base-ok:\s*\S{4,}/.test(near)) continue
    report(`${relative(cfg.root, file)}:${n}`, rule.msg)
  }
}

function walk(p) {
  const st = statSync(p)
  if (st.isDirectory()) {
    for (const e of readdirSync(p)) if (!SKIP_DIRS.has(e) && !e.startsWith('.')) walk(join(p, e))
  } else if (EXTS.has(extname(p)) && !/\.(test|spec|stories)\.[jt]sx$/.test(p)) checkSource(p)
}

const targets = process.argv.slice(2)
if (existsSync(join(cfg.app, 'package.json'))) checkPackage(join(cfg.app, 'package.json'))
for (const t of targets.length ? targets.map((x) => resolve(x)) : [cfg.app]) if (existsSync(t)) walk(t)

if (failed) {
  console.log(`\n${failed} 处绕开了组件库。确实需要原生元素时，在那一行上面写 // ui-base-ok: <理由>`)
  process.exit(1)
}
console.log('✓ 页面都站在组件库底座上')
