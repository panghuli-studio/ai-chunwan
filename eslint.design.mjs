// 设计规范的代码检查。在 eslint.config.mjs 里展开它：
//
//   import designRules from "./eslint.design.mjs"
//   export default defineConfig([...nextVitals, ...nextTs, ...designRules, globalIgnores([...])])
//
// 依赖：@shadcn/lint、eslint-plugin-tailwindcss（Tailwind v4 版）。
import { existsSync, readFileSync } from "node:fs"
import { plugin as shadcn } from "@shadcn/lint"
import tailwindcss from "eslint-plugin-tailwindcss"

const CSS = "app/globals.css"
const UI = "components/ui"

// 已有项目接管时，存量违规的文件记在 eslint.design-baseline.json（scripts/design/lint-baseline.mjs 生成）。
// 基线里的文件对下面这些规则只给警告，新文件和迁移完的文件照常报错；基线只许变短。
const RULES = [
  "shadcn/no-raw-colors",
  "shadcn/no-arbitrary-values",
  "shadcn/no-inline-styles",
  "shadcn/no-unknown-classes",
  "shadcn/no-restyle",
  "tailwindcss/no-contradicting-classname",
]
const BASELINE = new URL("./eslint.design-baseline.json", import.meta.url)
const legacy = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")) : []

const designRules = [
  {
    files: ["**/*.{tsx,jsx}"],
    plugins: { shadcn, tailwindcss },
    settings: { tailwindcss: { cssConfigPath: CSS } },
    rules: {
      "no-restricted-syntax": ["error", {
        selector: "JSXOpeningElement[name.name=/^(button|input|select|table|label|svg)$/]",
        message: "优先使用组件库并保留键盘与无障碍行为",
      }],
      // 写死的颜色，如 bg-pink-500、#333
      "shadcn/no-raw-colors": "error",
      // 任意值，如 p-[13px]、w-[347px]
      "shadcn/no-arbitrary-values": "error",
      // style={{…}} 和 <style>
      "shadcn/no-inline-styles": "error",
      // Tailwind 生成不出来的类名，如 rounded-huge
      "shadcn/no-unknown-classes": "error",
      // 用 className 改组件库组件的外观；页面只许管它的位置和大小
      "shadcn/no-restyle": ["error", { allow: ["layout"] }],
      // 互相矛盾的类名，如 p-2 p-4
      "tailwindcss/no-contradicting-classname": "error",
    },
  },
  {
    // 组件库源码本身就是在定义外观，「不许改样式」那几条对它不成立
    files: [`${UI}/**`],
    rules: {
      "no-restricted-syntax": "off",
      "shadcn/no-restyle": "off",
      "shadcn/no-arbitrary-values": "off",
      "shadcn/no-inline-styles": "off",
      // shadcn 生成的组件带 cn-input-otp 这类标记类，本来就不对应 CSS；组件目录由 shadcn 命令生成，不是手写拼错
      "shadcn/no-unknown-classes": "off",
    },
  },
  {
    // 设计系统页本身就是在展示色值和状态，shadcn 给的展示辅助组件用内联样式画色块
    files: ["app/(internal)/**", "src/app/(internal)/**"],
    rules: { "shadcn/no-inline-styles": "off", "shadcn/no-arbitrary-values": "off" },
  },
  ...(legacy.length ? [{ files: legacy, rules: Object.fromEntries(RULES.map((r) => [r, "warn"])) }] : []),
]

export default designRules
