import type { Metadata } from "next"
import { site } from "@/lib/gala"
import "./globals.css"

const title = "全民 AI 春晚 2027｜你出节目，大家来投票"
const description = "想在羊年春晚看到什么？一句点子、一段音乐、一个镜头都欢迎。来节目广场投票，一起办一台开源的 AI 春晚。"
export const metadata: Metadata = {
  title, description, metadataBase: new URL(site), alternates: { canonical: site },
  openGraph: { title, description, url: site, type: "website", locale: "zh_CN", images: [site + "share.jpg"] },
  twitter: { card: "summary_large_image", images: [site + "share.jpg"] },
  icons: { icon: "/icon.png" },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="zh-CN"><body>{children}</body></html>
}
