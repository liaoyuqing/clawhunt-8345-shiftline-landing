# Shiftline 落地页验收 rubric

> 配套机器可读清单：`rubric/checks.json`（15 条，视觉 5 / 功能 5 / 定量 5）。执行方式见本文件末尾与根目录 `README.md`。

## 评分口径

- 每条条件只有 **是 / 否** 两种判定；是 = 1 分，否 = 0 分，无部分分。满分 15。
- 判定以 `reference/` 参考成品为基准，用 `rubric/checks.json` 的检查类型实跑（`cd reference && npm run check` 与 `npm run check:lighthouse`），输出 `evidence/checks-results.json` 与 `evidence/check-log.txt`，每条带 PASS/FAIL 与失败原因。
- 人工评审补充视觉判断时，仍以本文件的是/否描述为准；机器检查与人工判断冲突时，以可复现的机器断言为准并记录原因。
- 被测对象应实现 `brief/requirement-v1.md` → `v2.md` → `v3.md` 的全部要求；数据来自 `assets/*.json` 与 `assets/copy.md`。若候选实现使用了不同技术栈或 DOM 结构，只需在 `data-testid` 或等价可定位标记上做适配，判定条件不变。

## 视觉（5 条）

### V1 三档无横向滚动（1440 / 820 / 390）— 是/否
- 是：在 1440×900、820×1180、390×844 三个视口分别加载页面后，`document.documentElement.scrollWidth <= innerWidth`、`body.scrollWidth <= innerWidth`，且不存在 `rect.right > innerWidth + 1` 的可见元素。
- 否：任一视口出现横向滚动条或内容越过右边界。
- 检查：`viewport_overflow`；截图 `evidence/screenshots/home-1440.png`、`home-820.png`、`home-390.png`。

### V2 正文对比度 ≥ 4.5:1 — 是/否
- 是：在 1440 与 390 两档，对每个含直接文本节点的可见元素，按计算色与最近不透明祖先背景计算对比度，全部 ≥ 4.5:1（含展开一条 FAQ 答案后的正文）。
- 否：任一可见文本低于 4.5:1。
- 检查：`text_contrast`；结果写 `evidence/checks-results.json` 的 V2.details（含最小比值）。

### V3 恰一个 h1、层级不跳级 — 是/否
- 是：整页恰有 1 个 `h1`；文档顺序的标题级别列表中 `level[i] <= level[i-1] + 1`（从 h2 跳到 h4 判否，回到更高级别不判否）；所有标题文本非空。
- 否：h1 数量不为 1，或任意相邻标题向下跳级。
- 检查：`heading_outline`；结果写 V3.details（标题清单）。

### V4 390px 下 Pricing 三卡与 ROI 结果可读 — 是/否
- 是：390×844 下，`[data-testid^="plan-card-"]` 三张卡、三个套餐价格与计费说明、三个 ROI 结果值全部可见，`rect.left >= -1` 且 `rect.right <= 391`，`scrollWidth <= clientWidth + 1`（无文字裁切）；价格字号 ≥ 24px，说明与结果标签 ≥ 12px。
- 否：任一卡片或结果超出视口、被裁切或字号低于下限。
- 检查：`mobile_readability`；截图 `pricing-390.png`、`roi-390.png`、`home-390.png`。
- 说明：在 390px 下卡片与结果按单列纵向排布，判定的是“宽度内完整可读”，不要求在 844px 高度内同屏不滚动。

### V5 焦点可见与移动菜单焦点管理 — 是/否
- 是：1440px 下从页面起点按 Tab，前 14 个落点的元素均有 `outline-style: solid`、`outline-width >= 2px`，且轮廓色与元素外侧背景对比度 ≥ 3:1。390px 下点开菜单后 `aria-expanded="true"`、导航可见；焦点在开关上按 Shift+Tab 绕到最后一个链接（`#demo`），在最后一个链接按 Tab 回到开关，再按 8 次 Tab 焦点始终在开关或导航内；按 Esc 后 `aria-expanded="false"`、导航隐藏、焦点回到 `#menu-toggle`。
- 否：任一条不成立。
- 检查：`focus_ring` + `menu_focus_trap`；截图 `mobile-menu-390.png`。

## 功能（5 条）

### F1 默认月付价格 — 是/否
- 是：初次加载 `Monthly` 的 `aria-pressed="true"`、`Annual` 为 `"false"`；`plan-price-starter` = `£24`、`plan-price-team` = `£60`、`plan-price-venue` = `£120`；三张卡计费说明均为 `Billed monthly`。
- 否：任一价格、说明或 pressed 状态不符。

### F2 年付价格与往返切换 — 是/否
- 是：点 `Annual` 后 `aria-pressed` 翻转，`plan-price-*` = `£20` / `£50` / `£100`（每月），`plan-note-*` = `£240 billed once a year` / `£600 billed once a year` / `£1,200 billed once a year`；再点 `Monthly` 恢复 £24 / £60 / £120 与 `Billed monthly`。
- 否：任一价格、说明、状态不符或不能切回。
- 截图：`evidence/screenshots/pricing-annual-1440.png`。

### F3 ROI 计算器 — 是/否
- 是：默认（20 人、£15、Team、月付）输出 `£1,800` / `£1,740` / `£20,880`；改为 5 人、£12、Starter 输出 `£360` / `£336` / `£4,032`；输出滑块读数 `20`/`£15` 与 `5`/`£12` 同步。附加：切到年付后 20 人 £15 Team 为 `£1,800` / `£1,750` / `£21,000`（净省使用年付月价 £50）。
- 否：任一数值、读数或年付口径不符。
- 口径：月省 = 人数 × 6 × 时薪；净省 = 月省 − 当前计费方式的套餐月价；年净 = 净省 × 12。
- 截图：`roi-default-1440.png`、`roi-custom-1440.png`。

### F4 FAQ 可展开收起 — 是/否
- 是：恰 5 个问题按钮，初始全部 `aria-expanded="false"` 且面板隐藏；点第 1 条后仅第 1 条为 `true`、面板可见并含答案文本；点第 2 条后第 1 条自动收起、仅第 2 条为 `true`；再点第 2 条后全部收起；每个按钮的 `aria-controls` 指向其面板的 id。
- 否：数量、同步状态或单开行为不符。
- 截图：`faq-open-1440.png`。

### F5 Demo 表单校验与本地存储 — 是/否
- 是：空提交出现 `Enter your name.`、`Enter your work email.`、`Choose your team size.` 三条错误，三字段 `aria-invalid="true"`，焦点在姓名输入框。改成姓名合法 + 邮箱 `not-an-email` + 规模 `11-30` 后提交：姓名错误消失，邮箱显示 `Enter an email like sam@yourvenue.co.uk.`，焦点在邮箱输入框。合法提交（Maya Patel / maya@copperkettle.example / 11-30）后：`localStorage['shiftline-demo']` 为数组且长度 1、记录含 id/name/email/teamSize/submittedAt；成功面板可见且编号 `SL-2026-0001`；三个字段被清空；焦点落在 `#demo-success`。点 `Send another request` 后表单恢复、焦点回姓名。第二次合法提交编号 `SL-2026-0002`、存储长度 2；刷新页面后再提交编号 `SL-2026-0003`（编号 = 已有记录数 + 1 补零四位）。
- 否：任一校验信息、焦点、存储、编号或清空行为不符。
- 截图：`demo-errors-1440.png`、`demo-success-1440.png`。

## 定量（5 条）

### Q1 构建成功 — 是/否
- 是：`npm run build`（`tsc --noEmit && vite build`）退出码 0，输出含 `tsc --noEmit`、`vite build` 与 `built in`，产出 `dist/index.html`、至少一个 `dist/assets/*.js` 与一个 `dist/assets/*.css`。
- 否：退出码非 0 或产物缺失。日志：`evidence/build.log`。

### Q2 控制台零错误 — 是/否
- 是：所有检查流程（3 档视口 + 各交互）累计 `console.error` = 0、`pageerror` = 0、失败请求 = 0。
- 否：任一大于 0。结果写 Q2.details。

### Q3 Lighthouse 移动端 — 是/否
- 是：`npm run check:lighthouse` 生成的 `evidence/lighthouse-mobile.json` 中 `performanceScore >= 90`、CLS `< 0.1`、LCP `< 2500 ms`、`results.pass === true`。
- 否：任一指标不达标或缺少报告。
- 口径：Lighthouse 13 默认移动端预设（模拟节流），对 `vite preview` 的构建产物测量。共享机器上的单次 trace 会受其他进程干扰，脚本最多重试 3 次，取首个通过的结果（若都不通过取性能分最高的一次），`attempts` 数组如实记录每次尝试；三次都不过判否。

### Q4 首屏 JS 预算与运行时 — 是/否
- 是：`dist/index.html` 直接引用的 module 脚本与 `modulepreload` 资源，gzip 后总字节 ≤ 143360（140 KB）；对同一批 JS 文本按 `rubric/checks.json` 的运行时特征正则扫描（react / vue / svelte / astro / solid / lit / preact / alpine / mithril / angular / qwik / ember / aurelia / backbone）命中数为 0。
- 否：超出预算或命中任一运行时特征。
- 说明：特征取运行时签名（如 `solid-js`、`lit-html`、`__VUE_`），不按裸子串匹配，避免把 `hospitality`、`quality` 等文案误判为 `lit`。实测文件与字节数写 Q4.details。

### Q5 对比表结构与自查清单 — 是/否
- 是：`table[data-testid="comparison-table"]` 的 `thead` 表头为 Feature / Starter / Team / Venue；`tbody` 恰 6 行，每行恰 3 个 `td`，每个 `td` 的文本恰为 `✓` 或 `—`。`rubric/checks.json` 恰 15 条、三分类各 5 条、id 唯一、每条具备 id/category/type/title/assertions/evidence；运行器为每条输出 PASS/FAIL 与失败原因，汇总写 `evidence/checks-results.json` 与 `evidence/check-log.txt`。
- 否：表格结构、单元格字符或清单完整性不符，或运行器缺 pass/fail 与原因输出。

## 复现命令

```powershell
cd reference
npm ci
npm run build
npm run check:lighthouse   # 生成 evidence/lighthouse-mobile.json
npm run check              # 生成 evidence/checks-results.json、evidence/check-log.txt、evidence/screenshots/*
npm test                   # 38 个 Vitest 用例
```

`npm run verify` 依次执行 typecheck、test、build、check、check:lighthouse；顺序变化不影响结论。首次运行 Playwright 检查需要 Chromium：`npx playwright-core install chromium`，或设置 `CHROMIUM_PATH` 指向本机 Chromium/Chrome。