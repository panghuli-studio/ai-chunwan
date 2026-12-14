import { chromium, firefox, webkit } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"

const base = process.argv[2] || "http://127.0.0.1:3978/"
const dir = process.env.SCREENSHOTS || "test-results"
await mkdir(dir, {recursive:true})
async function scan(p, description) {
  const {violations} = await new AxeBuilder({page:p}).withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze()
  for(const v of violations) console.error(description, v.id, v.nodes[0].target, v.nodes[0].failureSummary)
  if(violations.length) process.exitCode=1
}
for(const engine of [chromium,firefox,webkit]){
  const browser = await engine.launch(engine===webkit && process.env.WEBKIT_EXECUTABLE ? {executablePath:process.env.WEBKIT_EXECUTABLE}: {})
  try {
    for (const width of [375,1280]){
      const ctx = await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"})
      const page = await ctx.newPage()
      page.setDefaultTimeout(16000)
      const errors=[]
      page.on("pageerror",e=>errors.push(e.message))
      page.on("console",m=>{if(m.type()==="error")errors.push(m.text())})
      page.on("response",r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
      await page.goto(base)
      const first = page.locator(".entry").first()
      await first.waitFor()
      assert.match(await first.getAttribute("href"),/^https:\/\/github.com\/panghuli-studio\/ai-chunwan\/issues\/\d+$/)
      for (const colorScheme of ["light","dark"]){
        await page.emulateMedia({colorScheme})
        await page.evaluate(()=>document.fonts.ready)
        await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a instanceof CSSTransition).map(a=>a.finished)))
        const name=engine.name()+"-"+width+"-"+colorScheme
        const measure = await page.evaluate(()=>[document.documentElement.scrollWidth,...[".red",".outline-link","[role=tab]",".entry","h1",".mascot"].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)})])
        console.log(name,JSON.stringify(measure))
        assert.equal(measure[0],width)
        if(engine===chromium){
          await page.screenshot({path:dir+"/"+name+".png",fullPage:true})
          await scan(page,name)
        }
      }
      await page.getByRole("button",{name:"我要投稿"}).click()
      const dialog=page.getByRole("dialog")
      await dialog.waitFor()
      assert.match(await dialog.getByText("版权与免责声明").getAttribute("href"),/copyright.md$/)
      assert.deepEqual(await dialog.locator(".choice").evaluateAll(a=>a.map(el=>new URL(el.href).searchParams.get("template"))),["idea.yml","work.yml"])
      if(engine===chromium)await scan(page,"投稿对话框")
      await page.keyboard.press("Escape")
      await dialog.waitFor({state:"hidden"})
      await page.getByRole("link",{name:"去投票"}).click()
      await page.waitForURL("**/#shows")
      await page.getByRole("tab",{name:"最新投稿"}).click()
      await page.getByRole("tab",{name:"最想看"}).click()
      await page.getByText("只有一句点子也能投吗？").click()
      await page.getByText(/可以。说说/).waitFor()
      assert.match(await page.getByText("我想赞助").getAttribute("href"),/support.yml$/)
      assert.match(await page.getByText("查看公开账本").getAttribute("href"),/ledger.md$/)
      if(engine===chromium){
        for (const [state,word] of [["empty","还没有节目"],["error","暂时读不到票数"],["loading","正在加载节目"]]){
          await page.goto(base+"?state="+state)
          await page.locator(".notice").filter({hasText:word}).waitFor()
          await scan(page,state)
        }
      }
      assert.deepEqual(errors,[])
      await ctx.close()
    }
  }finally{await browser.close()}
}
