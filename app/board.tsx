"use client"
import { useState, useSyncExternalStore } from "react"
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query"
import { ArrowUpRight, Clock3, Flame, ThumbsUp, Radio } from "lucide-react"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { issues, submissions } from "@/lib/gala"
import { order, readShows } from "@/lib/shows"

const subscribe = () => () => {}
function Listing() {
  const state = useSyncExternalStore(subscribe, () => new URLSearchParams(location.search).get("state"), () => null)
  const test = ["loading", "empty", "error"].includes(state ?? "")
  const result = useQuery({
    queryKey: ["shows"], queryFn: ({signal}) => readShows(signal), retry: false,
    enabled: !test, networkMode: "always", refetchOnWindowFocus: true,
  })
  const [limit, setLimit] = useState(10)
  const shows = state === "empty" ? [] : result.data
  const failed = state === "error" || result.isError
  function list(by: string) {
    if (failed) return <div role="alert" className="notice">暂时读不到票数。<a href={submissions}>去 GitHub 看节目</a>
      <Button variant="outline" onClick={() => state === "error" ? location.assign(location.pathname + "#shows") : result.refetch()}>重新加载</Button></div>
    if (!shows || state === "loading") return <p className="notice" role="status">正在加载节目…</p>
    if (!shows.length) return <p className="notice">还没有节目，<a href={issues + "/new?template=idea.yml"}>来投第一个点子</a></p>
    return <>
      <ol>{order(shows,by).slice(0,limit).map((show, index) =>
        <li key={show.id}>
          <a className="entry" href={issues + "/" + show.id} target="_blank" rel="noopener noreferrer">
            <span aria-hidden="true" className="rank">{String(index+1).padStart(2,"0")}</span>
            <span className="entry-title">{show.name}<span className="kind">{show.category}</span></span>
            <span className="vote"><ThumbsUp aria-hidden="true"/>{show.votes}<span className="sr-only">票，去 GitHub 给正文点赞</span><ArrowUpRight aria-hidden="true"/></span>
          </a>
        </li>)}</ol>
      {limit < shows.length && <Button variant="outline" onClick={() => setLimit(limit+10)}>显示更多</Button>}
    </>
  }
  return <Tabs defaultValue="votes">
    <div className="bar">
      <h2><Radio aria-hidden="true"/>节目广场</h2>
      <TabsList aria-label="节目排序">
        <TabsTrigger value="votes"><Flame aria-hidden="true"/>最想看</TabsTrigger>
        <TabsTrigger value="new"><Clock3 aria-hidden="true"/>最新投稿</TabsTrigger>
      </TabsList>
    </div>
    <p className="how">打开节目，在 GitHub 正文下点 👍 投票。每个节目都能投，再点可取消。</p>
    {["votes","new"].map(key => <TabsContent key={key} value={key}>{list(key)}</TabsContent>)}
    <a className="more" href={submissions}>在 GitHub 查看全部节目 <ArrowUpRight aria-hidden="true"/></a>
  </Tabs>
}
export function Board() {
  const [client] = useState(() => new QueryClient())
  return <QueryClientProvider client={client}><Listing/></QueryClientProvider>
}
