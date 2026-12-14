#!/usr/bin/env node
// 公开页面的搜索引擎检查：从 robots.txt 找到 sitemap，逐个抓 sitemap 里的页面，查搜索引擎拿到的 HTML。
//
//   node scripts/design/seo-check.mjs [--base <地址>] [--site <https://正式域名>]
//
// --base 是要抓的服务器，默认 .claude/frontend.json 的 url；对生产构建跑（next build && next start），
// 开发服务器的输出和线上不同。--site 是正式域名，默认 frontend.json 的 seo.site；canonical、sitemap、
// og:url 都必须写它。base 就是正式域名时，另外查 http 跳 https、另一个主机名跳到正式域名。
//
// 不查：Core Web Vitals、结构化数据够不够格拿富结果、没进 sitemap 也没配进 seo.pages 的页面、
// 预览环境有没有 noindex。这些见 frontend-build 技能的 references/seo.md。
import { parse } from 'node-html-parser'
import robotsParser from 'robots-parser'
import { loadConfig } from './lib.mjs'

const cfg = loadConfig()
const argv = process.argv.slice(2)
const opt = (n) => {
  const i = argv.indexOf(`--${n}`)
  return i === -1 ? undefined : argv[i + 1]
}
const base = new URL(opt('base') ?? process.env.FRONTEND_URL ?? cfg.url ?? 'http://localhost:3000').origin
const siteArg = opt('site') ?? cfg.seo?.site
if (!siteArg) throw new Error('没有正式域名：给 --site https://example.com，或在 .claude/frontend.json 写 "seo": { "site": "…" }')
const site = new URL(siteArg).origin
if (!site.startsWith('https://')) throw new Error(`正式域名要用 https，现在是 ${site}`)
const maxImageKB = cfg.seo?.maxImageKB ?? 500
const UA = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'

const problems = []
const fail = (where, msg) => problems.push(`${where}：${msg}`)
// 正式域名的地址换到被测服务器上抓
const toBase = (u) => (u.startsWith(site) ? base + u.slice(site.length) : u)
// https://example.com 和 https://example.com/ 是同一个地址，Next.js 给首页的 canonical 不带斜杠
const same = (a, b) => URL.canParse(a) && new URL(a).href === new URL(b).href
const get = (u) => fetch(toBase(u), { redirect: 'manual', headers: { 'user-agent': UA } })

// 1. robots.txt
const robotsRes = await get(`${site}/robots.txt`)
if (robotsRes.status !== 200) throw new Error(`robots.txt 返回 ${robotsRes.status}`)
const robotsTxt = await robotsRes.text()
const robots = robotsParser(`${site}/robots.txt`, robotsTxt)
robotsTxt.split(/\r?\n/).forEach((line, i) => {
  if (/\S.*sitemap\s*:/i.test(line) && !/^\s*sitemap\s*:/i.test(line)) fail(`robots.txt 第 ${i + 1} 行`, 'Sitemap 和别的规则粘在同一行，声明无效（多半是模板吃掉了换行）')
})
const sitemaps = robots.getSitemaps()
if (!sitemaps.length) fail('robots.txt', '没有声明 Sitemap')
for (const s of sitemaps) if (!s.startsWith(`${site}/`)) fail('robots.txt', `Sitemap 不是正式域名的 https 绝对地址：${s}`)

// 2. sitemap（含 sitemap 索引）
const urls = []
async function readSitemap(u, depth = 0) {
  const r = await get(u)
  if (r.status !== 200) return fail(u, `sitemap 返回 ${r.status}`)
  const doc = parse(await r.text())
  const locs = doc.querySelectorAll('loc').map((n) => n.text.trim())
  if (doc.querySelector('sitemapindex') && depth === 0) for (const l of locs) await readSitemap(l, 1)
  else urls.push(...locs)
}
for (const s of sitemaps.filter((s) => s.startsWith(`${site}/`))) await readSitemap(s)
if (sitemaps.length && !urls.length) fail('sitemap', '一个地址都没有')

// 3. 逐页
const titles = new Map()
const descriptions = new Map()
const images = new Set()
// 按解析后的地址比，主机名大小写不敏感
const insecure = (v) => URL.canParse(v) && new URL(v).protocol === 'http:' && new URL(v).host === new URL(site).host
const isNoindex = (res, doc) =>
  /noindex|none/i.test(res.headers.get('x-robots-tag') ?? '') ||
  doc.querySelectorAll('meta[name="robots"], meta[name="googlebot"]').some((m) => /noindex|none/i.test(m.getAttribute('content') ?? ''))

async function checkPage(url, inSitemap) {
  const res = await get(url)
  if (res.status !== 200) return fail(url, `返回 ${res.status}${res.headers.get('location') ? ` → ${res.headers.get('location')}` : ''}，要直接返回 200`)
  const doc = parse(await res.text())
  if (!inSitemap) {
    if (!isNoindex(res, doc)) fail(url, '不在 sitemap 里也没有 noindex：要么进 sitemap，要么标 noindex')
    return
  }
  if (isNoindex(res, doc)) return fail(url, '在 sitemap 里却是 noindex')

  // Next.js 的流式元数据会把标签追加到 <body>，所以在整页里找，不只找 <head>
  const canonicals = doc.querySelectorAll('link').filter((l) => (l.getAttribute('rel') ?? '').toLowerCase().split(/\s+/).includes('canonical'))
  if (canonicals.length !== 1) fail(url, `canonical 有 ${canonicals.length} 个，要正好 1 个`)
  else if (!same(canonicals[0].getAttribute('href'), url)) fail(url, `canonical 是 ${canonicals[0].getAttribute('href')}，要指向自己的 https 绝对地址`)

  if (!doc.querySelector('html')?.getAttribute('lang')) fail(url, '<html> 没有 lang')
  const title = doc.querySelectorAll('title').find((t) => !t.closest('svg'))?.text.trim()
  if (!title) fail(url, '没有 <title>')
  else titles.set(title, [...(titles.get(title) ?? []), url])
  const desc = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim()
  if (!desc) fail(url, '没有 meta description')
  else descriptions.set(desc, [...(descriptions.get(desc) ?? []), url])
  const h1 = doc.querySelectorAll('h1').length
  if (h1 !== 1) fail(url, `<h1> 有 ${h1} 个，要正好 1 个`)

  const og = (p) => doc.querySelector(`meta[property="og:${p}"]`)?.getAttribute('content')
  for (const p of ['title', 'description', 'image']) if (!og(p)) fail(url, `缺 og:${p}`)
  if (og('image') && !og('image').startsWith('https://')) fail(url, `og:image 要用 https 绝对地址：${og('image')}`)
  if (og('url') && !same(og('url'), url)) fail(url, `og:url 是 ${og('url')}，要和 canonical 一致`)
  for (const n of doc.querySelectorAll('link[href], meta[content]')) {
    const v = n.getAttribute('href') ?? n.getAttribute('content')
    if (insecure(v)) fail(url, `元数据里有 http 地址：${v}（构建时的站点地址被换成了 http）`)
  }

  for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
    const placeholder = s.text.match(/\{\{?\s*[A-Za-z_]\w*\s*\}?\}/)
    if (placeholder) fail(url, `结构化数据里有没替换的占位符 ${placeholder[0]}`)
    let data
    try {
      data = JSON.parse(s.text)
    } catch {
      fail(url, '结构化数据不是合法 JSON')
      continue
    }
    for (const n of [data].flat().flatMap((d) => d?.['@graph'] ?? [d])) {
      if (/^(Article|BlogPosting|NewsArticle)$/.test(n?.['@type'])) {
        const miss = ['headline', 'image', 'datePublished', 'author'].filter((k) => !n[k])
        if (miss.length) fail(url, `${n['@type']} 结构化数据缺 ${miss.join('、')}`)
      }
    }
  }

  const assets = [
    ...doc.querySelectorAll('link[rel="stylesheet"]').map((n) => n.getAttribute('href')),
    ...doc.querySelectorAll('script[src]').map((n) => n.getAttribute('src')),
    ...doc.querySelectorAll('img[src]').map((n) => n.getAttribute('src')),
  ]
  for (const a of assets) {
    const abs = new URL(a, url).href
    if (abs.startsWith(`${site}/`) && robots.isDisallowed(abs, 'Googlebot')) fail(url, `robots.txt 挡住了页面要用的 ${new URL(abs).pathname}，Google 渲染不出页面`)
  }
  for (const img of doc.querySelectorAll('img')) {
    const src = img.getAttribute('src') ?? ''
    if (img.getAttribute('alt') === undefined) fail(url, `图片没有 alt：${src}（装饰图写 alt=""）`)
    // next/image 的 fill 模式不写宽高，由绝对定位撑满父元素
    const fill = /position:\s*absolute/.test(img.getAttribute('style') ?? '')
    if (!fill && !(img.getAttribute('width') && img.getAttribute('height'))) fail(url, `图片没写 width 和 height：${src}`)
    const abs = new URL(src, url).href
    if (abs.startsWith(`${site}/`)) images.add(abs)
  }
}

for (const u of urls) {
  if (u.startsWith(`${site}/`)) await checkPage(u, true)
  else fail('sitemap', `${u} 不是正式域名（${site}）的 https 绝对地址`)
}
for (const p of cfg.seo?.pages ?? []) {
  const u = new URL(p, site).href
  if (!urls.includes(u)) await checkPage(u, false)
}

for (const [t, us] of titles) if (us.length > 1) fail(`${us.length} 个页面`, `<title> 都是「${t}」：${us.join('、')}`)
const head = (us) => `${us.slice(0, 5).join('、')}${us.length > 5 ? ' 等' : ''}`
for (const [d, us] of descriptions) if (us.length > 1) fail(`${us.length} 个页面`, `meta description 都是「${d.slice(0, 40)}」：${head(us)}`)

for (const img of images) {
  const kb = (await (await get(img)).arrayBuffer()).byteLength / 1024
  if (kb > maxImageKB) fail(img, `图片 ${Math.round(kb)} KB，超过 ${maxImageKB} KB：缩到显示尺寸或改用 next/image`)
}

// 4. 不存在的地址要真的返回 404，返回 200 是软 404
const missing = await get(`${site}/__seo-check-${Date.now()}`)
if (missing.status !== 404) fail('不存在的地址', `返回 ${missing.status}，要返回 404`)

// 5. 被测的就是线上站点时，查跳转
if (base === site) {
  const host = new URL(site).host
  const other = host.startsWith('www.') ? host.slice(4) : `www.${host}`
  for (const from of [`http://${host}/`, `http://${other}/`, `https://${other}/`]) {
    const r = await fetch(from, { redirect: 'manual' }).catch(() => null)
    if (!r) continue // 另一个主机名没有解析，不算错
    const to = r.headers.get('location') ?? ''
    if (![301, 308].includes(r.status) || !to.startsWith(`${site}/`)) fail(from, `要 301/308 跳到 ${site}/，现在是 ${r.status} ${to}`)
  }
}

if (problems.length) {
  console.error(`✗ 搜索引擎检查 ${problems.length} 处问题\n${problems.map((p) => `  - ${p}`).join('\n')}`)
  process.exit(1)
}
console.log(`✓ 搜索引擎检查：sitemap ${urls.length} 个页面、${images.size} 张图片通过`)
