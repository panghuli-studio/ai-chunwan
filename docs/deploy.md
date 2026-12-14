# 发布与维护
页面部署在 GitHub Pages 自定义域名 https://chunwan.fun/。使用 Node.js 24 或 26 和 npm。运行 `npm ci`、`npm run check`，发布目录为 `out/`。

## 投稿和票数
Issue 表单为投稿加「节目」和「点子」或「素材」标签。网页分批读取 GitHub 公开 API 的开放节目，排除 PR。只计算正文的 `reactions["+1"]`，同票按较新编号在先。刷新或切回网页更新，GitHub 可能短暂缓存票数。访问受限时直接查看 GitHub。移除「节目」或关闭 Issue 可撤下投稿。

## 监督
在公开账本登记每笔实际收支和非现金奖励。发布凭证前遮盖隐私，保留必要的金额、日期和用途。赞助讨论和技术反馈不进入榜单。

主分支通过依赖审计、设计规范、静态检查、测试、构建和站点元数据检查后，GitHub Actions 将静态产物发布到 Pages。域名由 Pages 设置绑定，Cloudflare 仅做解析。发布后在 Pages 检查证书与强制 HTTPS，再运行 `npm run seo:check -- --base https://chunwan.fun`。回滚时还原对应改动后重新运行发布流程。

## 浏览器验证

本地生产构建后运行 `python3 -m http.server 3978 --bind 127.0.0.1 --directory out`，另一终端执行 `npx playwright install chromium firefox webkit` 和 `node tests/browser.mjs`。可传入正式地址 `node tests/browser.mjs https://chunwan.fun/`。测试需要访问 GitHub 且至少有一条开放节目，仅读取票数和检查外链，不会代投或提交表单。Linux 环境需具备 Playwright 对应的浏览器依赖，已准备单独运行环境时可通过 `WEBKIT_EXECUTABLE` 指定其启动路径。
