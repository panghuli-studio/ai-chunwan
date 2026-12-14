---
paths:
  - "**/*.tsx"
  - "**/*.jsx"
  - "**/*.css"
---

# 改前端代码时

- 不写色值（`#333`、`rgb()`、`bg-pink-500`）、不写任意值（`p-[13px]`）、不写内联样式；只用 DESIGN.md 里的设计变量。`@shadcn/lint` 会在每次改完 `.tsx` 后报出来。
- 不绕开组件库：按钮、弹层、菜单、标签页、勾选框用 `components/ui` 里的组件。底座检查脚本会查。
- 要一个 DESIGN.md 里没有的值：先改 DESIGN.md 的 YAML 并在决策记录写一行原因，再运行 `node scripts/design/design-tokens.mjs`。CSS 里 `design-tokens:start` 到 `design-tokens:end` 那段由脚本生成，不手改。
- 改完数据界面，确认加载中、空、出错三种状态都能用 `?state=` 打开。
