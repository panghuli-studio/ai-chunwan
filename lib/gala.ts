export const site = "https://chunwan.fun/"
export const project = "panghuli-studio/ai-chunwan"
export const repo = "https://github.com/" + project
export const issues = repo + "/issues"
export const submissions = issues + "?q=" + encodeURIComponent("is:issue is:open label:节目")
export const form = (kind: "idea" | "work" | "support") => issues + "/new?template=" + kind + ".yml"
