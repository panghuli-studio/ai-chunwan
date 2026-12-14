import { z } from "zod"
import { project } from "./gala.ts"

const page = z.array(z.object({
  number: z.number().int().positive(),
  title: z.string(),
  labels: z.array(z.object({ name: z.string() })),
  reactions: z.object({ "+1": z.number().int().nonnegative() }),
  pull_request: z.unknown().optional(),
}))
export type Show = { id: number; name: string; votes: number; category: string }

export async function readShows(signal: AbortSignal) {
  const shows = new Map<number, Show>()
  for (let index = 1; ; index++) {
    const query = new URLSearchParams({ state: "open", labels: "节目", per_page: "100", page: String(index) })
    const res = await fetch("https://api.github.com/repos/" + project + "/issues?" + query, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]), cache: "no-cache",
    })
    if (!res.ok) throw new Error("GitHub " + res.status)
    const entries = page.parse(await res.json())
    for (const entry of entries) {
      const labels = entry.labels.map(label => label.name)
      if (entry.pull_request || !labels.includes("节目")) continue
      shows.set(entry.number, {
        id: entry.number,
        name: entry.title.replace(/^【(素材|点子)】/, "").trim() || entry.title,
        votes: entry.reactions["+1"],
        category: labels.includes("发起提案") ? "发起提案" : labels.includes("素材") ? "素材" : "点子",
      })
    }
    if (entries.length < 100) return Array.from(shows.values())
  }
}

export function order(shows: Show[], by: string) {
  return [...shows].sort((a,b) => (by === "votes" && b.votes - a.votes) || b.id - a.id)
}
