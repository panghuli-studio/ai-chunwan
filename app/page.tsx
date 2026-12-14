import Image from "next/image"
import { ArrowDown, ArrowUpRight, HandHeart, Lightbulb, MicVocal, Send, TvMinimalPlay, Clapperboard, MessageCircleQuestion } from "lucide-react"
import SiGithub from "@icons-pack/react-simple-icons/icons/SiGithub"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion"
import { Dialog, DialogTitle, DialogDescription, DialogContent, DialogTrigger } from "@/components/ui/dialog"
import { site, repo, form } from "@/lib/gala"
import { Board } from "./board"

const questions = [
  ["只有一句点子也能投吗？", "可以。说说你想看谁上台、演点什么。喜欢别人的点子，也可以在节目下留言，接着写、一起做。"],
  ["怎么分享作品或素材？", "点「我要投稿」，选「分享作品或素材」。填上标题，粘贴可公开访问的链接，或上传片段、贴上文字稿。请只分享有权公开的内容。"],
  ["投票后就一定会上春晚吗？", "大家的票帮助创作者决定先做什么。只统计节目正文的赞，评论点赞不计票。节目编排、署名和使用授权会另行确认。"],
  ["需要 GitHub 账号吗？", "浏览节目和票数无需登录。投稿、投票和留言需要 GitHub 账号。投稿会公开，请不要填写手机号或私人联系方式。"],
]
export default function Home() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@type":"WebSite",name:"全民 AI 春晚 2027",url:site})}}/>
    <a className="sr-only focus:not-sr-only" href="#content">跳到主要内容</a>
    <header id="top"><div className="wrap bar">
      <a className="brand" href="#top"><TvMinimalPlay aria-hidden="true"/>全民 AI 春晚</a>
      <nav aria-label="站内导航"><a href="#shows">节目广场</a><a href="#guide">参与指南</a><a href="#support">赞助与监督</a></nav>
      <a className="git" href={repo}><SiGithub aria-hidden="true"/>GitHub <ArrowUpRight aria-hidden="true"/></a>
    </div></header>
    <main id="content">
      <div className="stage">
        <div className="sparks" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i}/>)}</div>
        <div className="wrap hero">
        <div className="copy">
          <div className="edition"><span/> 2027 丁未羊年 <i/> 节目征集中</div>
          <h1 className="type-display-lg">全民 <b>AI</b> 春晚</h1>
          <p className="tagline">你出节目，大家来投票。</p>
          <p className="intro">一个脑洞、一段旋律、几秒画面都欢迎。<br/>一起办一台人人都能参与的 AI 春晚。</p>
          <div className="actions">
            <Dialog>
              <DialogTrigger><Send aria-hidden="true"/>我要投稿</DialogTrigger>
              <DialogContent>
                <DialogTitle>你想分享什么？</DialogTitle>
                <DialogDescription>将打开 GitHub 公开投稿表单，需要登录。请勿留下私人联系方式。</DialogDescription>
                <p className="rights"><a href={repo+"/blob/main/docs/copyright.md"} target="_blank" rel="noopener noreferrer">版权与免责声明</a>请只投有权公开的内容。投稿人依法承担相应侵权责任。版权归原权利人，剪辑、播出和宣传另行确认授权。</p>
                <a className="choice" href={form("idea")}><Lightbulb aria-hidden="true"/>投个点子<ArrowUpRight aria-hidden="true"/></a>
                <a className="choice" href={form("work")}><Clapperboard aria-hidden="true"/>分享作品或素材<ArrowUpRight aria-hidden="true"/></a>
              </DialogContent>
            </Dialog>
            <a className="pill outline-link" href="#shows">去投票<ArrowDown aria-hidden="true"/></a>
          </div>
        </div>
        <Image className="mascot" src="/goat.webp" alt="穿红唐装的小羊举起话筒，在灯笼和烟花间放声唱歌" width={1200} height={800} preload/>
      </div>
      </div>
      <div className="paper"><div className="wrap">
        <section id="shows"><Board/></section>
        <section id="guide">
          <h2><MessageCircleQuestion aria-hidden="true"/>参与指南</h2>
          <Accordion>{questions.map(([q,a])=><AccordionItem key={q}>
            <AccordionTrigger>{q}</AccordionTrigger><AccordionContent>{a}</AccordionContent>
          </AccordionItem>)}</Accordion>
        </section>
        <section id="support">
          <h2><HandHeart aria-hidden="true"/>赞助与监督</h2>
          <p>欢迎赞助全民 AI 春晚。众筹和专项赞助的每一笔收入、支出与奖励都会公开，接受大家监督。</p>
          <p>扣除服务器租赁、平台手续费等实际发生的必要费用后，<strong>全部结余都将奖励优秀内容创作者</strong>，可以是现金、AI 工具订阅或其他支持。</p>
          <p>目前只登记赞助意向，尚未开通项目收款。赞助不影响投票和节目入选。</p>
          <div className="actions"><a className="pill red" href={form("support")}>我想赞助<ArrowUpRight aria-hidden="true"/></a><a className="more" href={repo+"/blob/main/docs/ledger.md"}>查看公开账本<ArrowUpRight aria-hidden="true"/></a></div>
        </section>
      </div></div>
    </main>
    <footer className="wrap bar"><span><MicVocal aria-hidden="true"/>全民 AI 春晚 2027</span><a href={repo}>开源仓库 <ArrowUpRight aria-hidden="true"/></a></footer>
  </>
}
