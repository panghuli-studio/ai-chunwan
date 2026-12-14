---
version: alpha
name: 全民 AI 春晚
description: 任何人都能参加的羊年节目征集。
colors:
  # ── 原始值层：只有名字和数值，没有用途。命名一律「色相-数字」或 white / black。
  white: "#FFFEF9"
  neutral-50: "#FFF7E7"
  neutral-100: "#F8EEDC"
  neutral-200: "#E5D8C1"
  neutral-300: "oklch(0.87 0 0)"
  neutral-400: "#C8B9AA"
  neutral-500: "oklch(0.556 0 0)"
  neutral-600: "#675646"
  neutral-700: "oklch(0.371 0 0)"
  neutral-800: "#39291F"
  neutral-900: "#2A1F18"
  neutral-950: "#211711"
  red-400: "#FF916E"
  red-600: "#C3291B"
  green-400: "oklch(0.792 0.209 151.711)"
  green-700: "oklch(0.527 0.154 150.069)"
  amber-300: "oklch(0.879 0.169 91.605)"
  amber-400: "#FFCB46"
  blue-400: "oklch(0.707 0.165 254.624)"
  blue-700: "oklch(0.488 0.243 264.376)"
  # ── 用途层（浅色）：变量名就是 shadcn 的名字，页面只用这一层。
  background: "{colors.neutral-50}"
  foreground: "{colors.neutral-950}"
  card: "{colors.white}"
  card-foreground: "{colors.neutral-950}"
  popover: "{colors.white}"
  popover-foreground: "{colors.neutral-950}"
  primary: "{colors.red-600}"
  primary-foreground: "{colors.white}"
  secondary: "{colors.neutral-100}"
  secondary-foreground: "{colors.neutral-900}"
  muted: "{colors.neutral-100}"
  muted-foreground: "{colors.neutral-600}"
  accent: "{colors.neutral-100}"
  accent-foreground: "{colors.neutral-900}"
  destructive: "{colors.red-600}"
  success: "{colors.green-700}"
  success-foreground: "{colors.white}"
  warning: "{colors.amber-400}"
  warning-foreground: "{colors.neutral-950}"
  info: "{colors.blue-700}"
  info-foreground: "{colors.white}"
  border: "{colors.neutral-200}"
  input: "{colors.neutral-200}"
  ring: "{colors.red-600}"
  chart-1: "{colors.neutral-300}"
  chart-2: "{colors.neutral-500}"
  chart-3: "{colors.neutral-600}"
  chart-4: "{colors.neutral-700}"
  chart-5: "{colors.neutral-800}"
  sidebar: "{colors.neutral-50}"
  sidebar-foreground: "{colors.neutral-950}"
  sidebar-primary: "{colors.neutral-900}"
  sidebar-primary-foreground: "{colors.neutral-50}"
  sidebar-accent: "{colors.neutral-100}"
  sidebar-accent-foreground: "{colors.neutral-900}"
  sidebar-border: "{colors.neutral-200}"
  sidebar-ring: "{colors.neutral-400}"
  # ── 用途层（深色）：dark-<名字> 覆盖同名变量。深色是独立的一套，不是浅色取反。
  dark-background: "{colors.neutral-950}"
  dark-foreground: "{colors.neutral-50}"
  dark-card: "{colors.neutral-900}"
  dark-card-foreground: "{colors.neutral-50}"
  dark-popover: "{colors.neutral-900}"
  dark-popover-foreground: "{colors.neutral-50}"
  dark-primary: "{colors.red-400}"
  dark-primary-foreground: "{colors.neutral-900}"
  dark-secondary: "{colors.neutral-800}"
  dark-secondary-foreground: "{colors.neutral-50}"
  dark-muted: "{colors.neutral-800}"
  dark-muted-foreground: "{colors.neutral-400}"
  dark-accent: "{colors.neutral-800}"
  dark-accent-foreground: "{colors.neutral-50}"
  dark-destructive: "{colors.red-400}"
  dark-success: "{colors.green-400}"
  dark-success-foreground: "{colors.neutral-950}"
  dark-warning: "{colors.amber-300}"
  dark-warning-foreground: "{colors.neutral-950}"
  dark-info: "{colors.blue-400}"
  dark-info-foreground: "{colors.neutral-950}"
  dark-border: "oklch(1 0 0 / 10%)"
  dark-input: "oklch(1 0 0 / 15%)"
  dark-ring: "{colors.red-400}"
  dark-chart-1: "{colors.neutral-300}"
  dark-chart-2: "{colors.neutral-500}"
  dark-chart-3: "{colors.neutral-600}"
  dark-chart-4: "{colors.neutral-700}"
  dark-chart-5: "{colors.neutral-800}"
  dark-sidebar: "{colors.neutral-900}"
  dark-sidebar-foreground: "{colors.neutral-50}"
  dark-sidebar-primary: "{colors.blue-700}"
  dark-sidebar-primary-foreground: "{colors.neutral-50}"
  dark-sidebar-accent: "{colors.neutral-800}"
  dark-sidebar-accent-foreground: "{colors.neutral-50}"
  dark-sidebar-border: "oklch(1 0 0 / 10%)"
  dark-sidebar-ring: "{colors.neutral-500}"
typography:
  # 生成 type-<名字> 工具类。body-* 的字体栈同时成为 font-sans，headline-* / display-* 的成为 font-heading，mono-* 的成为 font-mono。
  display-lg:
    fontFamily: '"Ma Shan Zheng", "STKaiti", "KaiTi", serif'
    fontSize: 96px
    fontWeight: 400
    lineHeight: 1.15
  headline-lg:
    fontFamily: 'system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif'
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.4
  headline-md:
    fontFamily: 'system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif'
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.45
  title-md:
    fontFamily: 'system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
  body-md:
    fontFamily: 'system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.7
  body-lg:
    fontFamily: 'system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.75
  label-md:
    fontFamily: 'system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif'
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: 'system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif'
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.5
  mono-md:
    fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: '"tnum"'
rounded:
  # 键名就是 shadcn 组件用的类名后缀：rounded-lg 是按钮输入框，rounded-xl 是卡片弹窗，rounded-4xl 是徽标。
  sm: 6px
  md: 8px
  lg: 10px
  xl: 14px
  2xl: 18px
  3xl: 22px
  4xl: 9999px
spacing:
  base: 0.25rem
  gutter: 24px
components:
  # 每一对「底色 + 文字色」写成一个组件，`design.md lint` 只对这里的配对算对比度。
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
  page-muted-text:
    backgroundColor: "{colors.background}"
    textColor: "{colors.muted-foreground}"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.card-foreground}"
  popover:
    backgroundColor: "{colors.popover}"
    textColor: "{colors.popover-foreground}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.lg}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.secondary-foreground}"
    rounded: "{rounded.lg}"
  muted:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.muted-foreground}"
  accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-foreground}"
  destructive-text:
    backgroundColor: "{colors.background}"
    textColor: "{colors.destructive}"
  success:
    backgroundColor: "{colors.success}"
    textColor: "{colors.success-foreground}"
  warning:
    backgroundColor: "{colors.warning}"
    textColor: "{colors.warning-foreground}"
  info:
    backgroundColor: "{colors.info}"
    textColor: "{colors.info-foreground}"
  sidebar:
    backgroundColor: "{colors.sidebar}"
    textColor: "{colors.sidebar-foreground}"
  sidebar-primary:
    backgroundColor: "{colors.sidebar-primary}"
    textColor: "{colors.sidebar-primary-foreground}"
  sidebar-accent:
    backgroundColor: "{colors.sidebar-accent}"
    textColor: "{colors.sidebar-accent-foreground}"
  page-dark:
    backgroundColor: "{colors.dark-background}"
    textColor: "{colors.dark-foreground}"
  page-muted-text-dark:
    backgroundColor: "{colors.dark-background}"
    textColor: "{colors.dark-muted-foreground}"
  card-dark:
    backgroundColor: "{colors.dark-card}"
    textColor: "{colors.dark-card-foreground}"
  popover-dark:
    backgroundColor: "{colors.dark-popover}"
    textColor: "{colors.dark-popover-foreground}"
  button-primary-dark:
    backgroundColor: "{colors.dark-primary}"
    textColor: "{colors.dark-primary-foreground}"
  button-secondary-dark:
    backgroundColor: "{colors.dark-secondary}"
    textColor: "{colors.dark-secondary-foreground}"
  muted-dark:
    backgroundColor: "{colors.dark-muted}"
    textColor: "{colors.dark-muted-foreground}"
  accent-dark:
    backgroundColor: "{colors.dark-accent}"
    textColor: "{colors.dark-accent-foreground}"
  destructive-text-dark:
    backgroundColor: "{colors.dark-background}"
    textColor: "{colors.dark-destructive}"
  success-dark:
    backgroundColor: "{colors.dark-success}"
    textColor: "{colors.dark-success-foreground}"
  warning-dark:
    backgroundColor: "{colors.dark-warning}"
    textColor: "{colors.dark-warning-foreground}"
  info-dark:
    backgroundColor: "{colors.dark-info}"
    textColor: "{colors.dark-info-foreground}"
  sidebar-dark:
    backgroundColor: "{colors.dark-sidebar}"
    textColor: "{colors.dark-sidebar-foreground}"
  sidebar-primary-dark:
    backgroundColor: "{colors.dark-sidebar-primary}"
    textColor: "{colors.dark-sidebar-primary-foreground}"
  sidebar-accent-dark:
    backgroundColor: "{colors.dark-sidebar-accent}"
    textColor: "{colors.dark-sidebar-accent-foreground}"
---

# 全民 AI 春晚设计系统
## Overview
喜庆、亲切、易读。海报参照 tiles/tiles.html 的年画样片。用红幕、灯笼和云纹围住拿话筒的小羊。
## Colors
红金舞台配米色节目单，亮金用于题字和首屏投稿按钮。朱红突出主按钮和题字，金色点缀。深色模式随系统。
## Typography
马善政毛笔字只给大标题。正文使用系统中文字体，票数用等宽数字。
## Layout
首屏左右分栏，移动端单列。节目和规则顺序阅读。
## Elevation & Depth
列表无阴影，弹层有遮罩。
## Shapes
操作使用圆角，列表用细线分行。
## Components
按钮、对话框、标签和问答采用 shadcn base-nova。
## Do's and Don'ts
- 标题保持一行。
- 图像标尺寸。
- 投票动作交代去向。
- 票数来自公开接口。
- 加载时不用零。
- 失联给出替代入口。
- 署名不放个人联系方式。
- 不暗示赞助影响排名。
- 作品授权单独确认。
## Decisions Log
2026-12-14 采用年画字和暖纸面，手持设备优先。夜场偏重灯光，满版红不利于连续阅读。

2026-12-14 第二版回应「不够喜庆热闹」。首屏改为红金舞台，横竖屏分别构图，标题烫金。节目区继续使用浅纸或暗色列表，保证长时间阅读。金屑短暂飘落，减少动态效果时保持静止。
