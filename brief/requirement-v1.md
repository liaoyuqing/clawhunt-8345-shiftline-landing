# Shiftline 落地页 · 第 1 轮需求（v1）：页面结构与文案

> 委托方：Shiftline（虚构产品，面向独立餐厅、民宿与小酒店）
> 轮次：D1 · 结构与静态页面
> 配套素材：`assets/copy.md`、`assets/plans.json`、`assets/features.json`、`assets/cases.json`、`assets/faqs.json`、`assets/design-tokens.json`、`assets/reference-1440|820|390.png`、`assets/logo.svg`、`assets/icons/*.svg`

## 背景

我们用表格排班很多年了。现在要做一个真正的产品落地页，让一家小餐厅或小酒店的老板在 60 秒内明白 Shiftline 是做什么的、多少钱、能省多少，并留下预约演示的请求。

这是一道 Visual Coding（创意编程）任务：请用代码交付一个**可运行、可交互、可渲染**的网页作品，而不是静态设计稿。页面面向英国市场，语言为英语，货币为英镑（GBP）。

## 本轮范围

1. 单页，共七段，锚点 id 依次为：`top`（Hero）、`features`、`pricing`、`roi`、`customers`、`faq`、`demo`。
2. 顶部导航**吸顶（sticky）**，包含品牌标识、六个锚点链接（Features、Pricing、ROI calculator、Customers、FAQ、Book a demo），最右一个为按钮样式。移动端收起为 Menu 按钮。
3. 每段内容严格按 `assets/copy.md` 与各 JSON 文件：
   - **Hero**：eyebrow、H1 `Fill every shift. Watch every hour of wage cost.`、lead、主按钮 `Book a demo`（跳 `#demo`）、次按钮 `See pricing`（跳 `#pricing`）、信任行；右侧/下方一张“本周排班”示意卡（装饰性，内容自拟但需包含一周七天与 `Bar`、`Kitchen`、`Front desk` 三类班次）。
   - **Features**：`features.json` 的 4 张卡（拖拽排班、换班收件箱、实时人力成本、工资 CSV 导出），每张带图标（`assets/icons/`）。
   - **Pricing**：`plans.json` 的 3 个套餐卡（Starter、Team、Venue），Team 为高亮“Most popular”；此轮价格先按**月付**显示：£24 / £60 / £120，每张卡有 `per month` 字样、四条 highlights、按钮 `Choose <Plan>`；卡片下方有一行说明；再往下是标题为 `Compare plans` 的对比表，表头为 `Feature`、`Starter`、`Team`、`Venue`，6 行来自 `features.json.comparison`，包含的格显示 `✓`，不包含的格显示 `—`（em dash）。
   - **ROI calculator**：此轮先显示静态面板与默认数值（20 人、£15、Team → £1,800 / £1,740 / £20,880），交互留到 v2。
   - **Customers**：`cases.json` 的 3 张案例卡（统计数字、引语、姓名、职位、店名、类型、地点），末尾显示虚构声明。
   - **FAQ**：`faqs.json` 的 5 条，此轮可全部折叠展示。
   - **Demo**：表单外观（姓名、工作邮箱、团队规模、提交按钮），此轮不做校验与存储。
   - **Footer**：品牌、简介、两列链接、虚构声明与版权行（按 `copy.md`）。
4. 视觉方向以三张自绘参考图为准（1440 / 820 / 390）。不要求像素级一致，但需遵循：
   - 色板、字体、间距、圆角、阴影取自 `design-tokens.json`；
   - 暖白底（`#FAF7F2`）、深绿主色（`#0F4C44`）、墨色正文（`#10231F`）、琥珀强调色（`#E9A13B`）；
   - 标题用衬线字体（Georgia 字体栈），正文用系统无衬线字体栈；**不要加载任何网络字体**；
   - Hero 与 Demo 段为深绿底，Pricing/Customers 段为白底，Features/FAQ 为暖白底，ROI 为浅绿底；
   - 卡片圆角 14–22px，按钮胶囊形。
5. 三档视口（1440×900、820×1180、390×844）均不得出现横向滚动条，任何可见元素不得越过右边界。
6. 不使用真实客户、真实定价数据、个人信息或任何外部请求；页面所有数据来自 `assets/`。

## 技术约束

- 任意现代前端栈均可，但须能用 `npm ci`（或等价命令）安装、`npm run build` 产出静态站点、`npm run dev` 本地预览，并附构建说明。
- 不接后端、不接支付、不接第三方统计；页面运行后不得发起任何外部网络请求。
- 素材（JSON、文案、图标）以 `assets/` 为唯一来源，不要另抄一份改数值。
- 代码需可读、模块化；纯计算逻辑（定价、ROI、表单）与视图分离，便于单测。

## 本轮验收

- 七段内容与锚点齐全，导航与 CTA 可跳转；
- 文案、套餐价格、对比表 6 行、3 个案例、5 条 FAQ 与素材一致；
- 三档视口无横向溢出；
- `npm run build` 退出码 0。

> 下一轮会加入定价切换、ROI 计算器、FAQ 折叠与完整表单逻辑，请把交互状态设计好。
