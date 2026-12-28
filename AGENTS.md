<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- frontend:start 由 templates/web-design/install.mjs 写入；重新安装会整段替换 -->
## 前端

@DESIGN.md

做任何界面之前按顺序读：上面的 DESIGN.md → `docs/design/COMPONENTS.md` → 要改的那页在 `docs/design/pages/` 的说明（有的话）。整条流程见 solo-dev 插件的 `frontend-build` 技能。

硬规则：

1. 颜色、字号、圆角、间距只用 DESIGN.md 里的设计变量（`bg-card`、`text-muted-foreground`、`type-body-md`、`rounded-xl`、`p-gutter`）。不写色值，不写 `p-[13px]` 这类任意值，不写 `style={{…}}`。
2. 改设计变量只改 DESIGN.md 的 YAML，再运行 `node scripts/design/design-tokens.mjs`。不手改 CSS 里 `design-tokens:start` 到 `design-tokens:end` 那一段。
3. 按钮、输入框、下拉、弹窗、标签页、提示、日期选择、表格排序分页、表单校验用组件库（`components/ui`），不自己写。确实要用原生元素时写 `// ui-base-ok: <理由>`。
4. 新页面从 shadcn 官方成品页面块起手（`npx shadcn@latest add <block>`），不从空白开始。
5. 每个数据界面做出加载中、空、出错三种状态，能用 `?state=loading|empty|error` 打开。加载中不显示 0，缺失值显示「—」。
6. 卡片里不套卡片。平面卡片用细线不用阴影，只有弹层用阴影。

做完的定义：改过的页面在 375 和 1280 宽度下截图看过、控制台无报错、axe 无障碍扫描通过。前两样由 `Stop` 钩子在收工时自动查；axe 在验收和 CI 跑。

检查命令（在前端目录运行）：

```bash
node scripts/design/design-lint.mjs          # DESIGN.md：结构、对比度、配对覆盖
node scripts/design/design-tokens.mjs --check # CSS 生成段和 DESIGN.md 一致
node scripts/design/check-ui-base.mjs        # 没有绕开组件库
node scripts/design/check-design-docs.mjs    # 页面说明没有色值、异常检查表填完
npx eslint .                              # 含 @shadcn/lint
node scripts/design/seo-check.mjs            # 有公开页面时：对跑着的生产构建查 sitemap、canonical、标题描述、noindex
```
<!-- frontend:end -->


<!-- studio:governance:start -->
## Studio collaboration

- Read the repository and directory instructions before editing. Keep each PR focused and preserve unrelated changes.
- Validate affected components and report the checks and any gaps. Keep credentials, user records and private infrastructure details out of commits, logs and PRs.
- For shared changes, identify affected clients and release channels. A merge reminder requests a decision. Follow the project's release authorization and verify the published version separately.
<!-- studio:governance:end -->
