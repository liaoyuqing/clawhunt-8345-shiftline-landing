# Shiftline 落地页 · 第 3 轮需求（v3）：无障碍、性能与工程化（专家难度）

> 轮次：D3 · 在 v1/v2 基础上补齐专家级交付标准
> 本文件与 `rubric/rubric.md` 一一对应；验收以 rubric 的 15 条是/否条件为准。

## 1. 无障碍与键盘可用

- 整页恰有 **一个 `h1`**；标题层级按文档顺序不得向下跳级（h1 → h2 → h3；h3 → h2 允许）。所有标题有非空文本。
- 提供“Skip to main content”跳转链接（默认为视觉隐藏，聚焦时可见），指向 `<main id="main">`。
- 所有可见文本（含展开后的 FAQ 答案、表单错误与成功提示）与背景的对比度 ≥ 4.5:1；在 1440 与 390 两档都需成立。
- 所有可交互元素（链接、按钮、滑块、下拉、输入框）键盘可达；`:focus-visible` 焦点环清晰可见：`outline-style: solid`、宽度 ≥ 2px，且轮廓色与相邻背景对比度 ≥ 3:1（深色段用亮色环，浅色段用深色环）。
- 表单错误与输入框通过 `aria-invalid`、`aria-describedby` 关联；校验失败、提交成功、点击 `Send another request` 后的焦点落点按 v2 要求。
- 滑块有可访问名称、`aria-describedby` 辅助说明、`output` 与滑块关联（`for`）。
- 尊重 `prefers-reduced-motion: reduce`（关闭平滑滚动与过渡）。
- 移动菜单焦点管理按 v2；图标与装饰性插图对辅助技术隐藏（`aria-hidden="true"` 或 `alt=""`），Hero 排班卡给出 `role="img"` 与说明。
- 对比度表头为 `<th scope="col">`，行首为 `<th scope="row">`；✓ / — 可用 `role="img"` + `aria-label` 说明含义（`Included in Team` / `Not included in Team`）。

## 2. 响应式与移动端可读性

- 1440×900、820×1180、390×844 三档：`documentElement.scrollWidth <= innerWidth`、`body.scrollWidth <= innerWidth`，且不存在右边界超出视口的可见元素。
- 390px 下：
  - Pricing 三张卡纵向单列、完整落在视口宽度内、无文字裁切；套餐价格字号 ≥ 24px、说明文字 ≥ 12px；
  - ROI 三个结果块纵向单列、完整落在视口宽度内、无裁切；
  - 对比表 4 列在 390px 内不产生页面横向滚动（可缩小字号与内边距）；
  - 触控目标高度 ≥ 44px（按钮、链接、菜单开关）。
- ≥900px 显示平铺导航；<900px 显示 Menu 开关。

## 3. 性能与产物预算

- 首屏 JS（`dist/index.html` 直接引用的 module 脚本与 `modulepreload` 资源）gzip 后合计 **≤ 140 KB**。
- 产物中不得包含 react、vue、svelte、astro、solid、lit、preact、alpine、mithril、angular、qwik、ember、aurelia、backbone 的运行时特征。特征按运行时签名匹配（见 `rubric/checks.json` Q4 的 `forbiddenPatterns`），例如 `solid-js`、`lit-html`、`__VUE_`、`Ember.VERSION`；不得按裸子串匹配，避免把 `hospitality`、`member.` 之类文案误判为 `lit`、`ember`。
- **Lighthouse 13 移动端默认预设**：性能分 ≥ 90、CLS < 0.1、LCP < 2.5 s（对 `vite preview` 的构建产物测量）。
- 所有交互过程中浏览器控制台 0 条 `error`、0 条未捕获异常、0 条失败请求。
- 不加载网络字体与第三方脚本；所有图标、Logo 为本地 SVG。

## 4. 工程化与验证

- TypeScript 严格模式（`strict`、`noUnusedLocals`、`noUnusedParameters`）；`npm run build` = `tsc --noEmit && vite build`，退出码 0。
- 纯逻辑模块（定价、ROI、表单校验与编号）配 Vitest 单测，至少覆盖：三套餐月付/年付价、年付合计 = 月付 × 10、ROI 四组参考数值、范围夹取与步进吸附、表单三字段校验与错误优先级、编号递增与四位补零、损坏存储回退、记录写入与读取。
- 提供 `rubric/checks.json` 对应的自动检查运行器：逐条执行并输出 `PASS/FAIL <id>` 与失败原因，汇总写入 `evidence/checks-results.json` 与 `evidence/check-log.txt`，截图写入 `evidence/screenshots/`。
- Lighthouse 脚本重新生成 `evidence/lighthouse-mobile.json`（只写指标与阈值，不写本地地址）。
- README 写清依赖、安装、构建、测试、检查命令与预期输出；VERIFY.md 记录一次真实实跑结果；PROVENANCE.md 写清来源与授权。

## 5. 推荐的实现约定（便于 rubric 自动定位）

以下 `data-testid` / id 是 rubric 运行器使用的定位标记，请保留（若改用其他结构，需同步说明并在等价位置保留这些标记）：

| 区域 | 标记 |
| --- | --- |
| 头/菜单 | `#menu-toggle`（`data-testid="menu-toggle"`，`aria-expanded`、`aria-controls="primary-nav"`）、`#primary-nav` |
| 计费切换 | `data-testid="billing-monthly"`、`data-testid="billing-annual"`（均带 `aria-pressed`）；导航 CTA `data-testid="nav-demo"` |
| 套餐 | `plan-card-<id>`、`plan-price-<id>`、`plan-note-<id>`、`plan-cta-<id>`（id ∈ starter / team / venue） |
| 对比表 | `<table data-testid="comparison-table">`，`thead` 4 列，`tbody` 6 行 × 3 个套餐格 |
| ROI | `roi-staff`、`roi-wage`、`roi-plan`、`roi-staff-value`、`roi-wage-value`、`roi-monthly-saved`、`roi-monthly-net`、`roi-annual-net` |
| FAQ | 按钮 `faq-button-<id>`、面板 `#faq-panel-<id>`（id ∈ device / import / swap / cost / payments，来自 `faqs.json`） |
| Demo | `demo-name`、`demo-email`、`demo-team-size`、`demo-submit`、成功面板 `#demo-success`（`data-testid="demo-success"`，`role="status"`，`tabindex="-1"`）、编号 `demo-success-id`、重置按钮 `demo-reset`、错误 `error-name` / `error-email` / `error-teamSize` |

推荐栈（本参考成品采用）：**Vite 6 + Hyperapp 2（`h` / `app` / actions / effects / subscriptions）+ TypeScript 5**；数据从 `../assets/*.json` 直接导入，图标从 `../assets/icons/*.svg` 导入，不复制数据。选其他栈也可以，只要满足上述全部条件。

## 6. 最终验收

`rubric/rubric.md` 中视觉 V1–V5、功能 F1–F5、定量 Q1–Q5 共 15 条全部为“是”，即 `npm run check` 输出 `15/15 conditions passed`，且 `npm run check:lighthouse` 的 `results.pass` 为 `true`。
