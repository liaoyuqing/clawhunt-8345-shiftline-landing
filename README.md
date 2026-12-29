# Shiftline 落地页 · Visual Coding 题包（SaaS 落地页 · 专家）

**一句话**：为虚构的英国小型餐饮/酒店排班 SaaS **Shiftline** 交付一道可视化编程（Visual Coding）专家题——三版演进需求、自绘输入素材、可运行可交互的参考成品（Vite + Hyperapp 2 + TypeScript），以及 15 条可机器执行的视觉/功能/定量 yes-no rubric。

- 题型：SaaS 落地页（单页七段：Hero / Features / Pricing / ROI 计算器 / Customers / FAQ / Demo）
- 难度：专家（交互状态联动、无障碍键盘管理、Lighthouse 性能预算、严格类型 + 单测 + 自动检查）
- 交付形态：一个目录（本目录），含四部分 + 来源授权 + 验证记录

## 四部分对照

| 部分 | 位置 | 内容 |
| --- | --- | --- |
| 原始需求 | `brief/requirement-v1.md`、`v2.md`、`v3.md` | 像真实委托的三轮演进：v1 结构与文案；v2 定价切换、ROI、FAQ、Demo 表单、移动菜单；v3 无障碍、390px 可读、性能预算与工程化 |
| 输入素材 | `assets/` | 三档自绘参考图（SVG + PNG）、设计令牌、套餐/功能/案例/FAQ JSON、完整英文文案、Logo 与 4 个图标、参考图绘制脚本 |
| 参考成品 | `reference/` | Vite + Hyperapp 2（`h` / `app` / actions / effects / subscriptions）+ TypeScript；含 38 个 Vitest 用例、Playwright 检查运行器、Lighthouse 脚本 |
| 验收 rubric | `rubric/rubric.md` + `rubric/checks.json` | 视觉 V1–V5、功能 F1–F5、定量 Q1–Q5，各 five 条是/否条件；每条配断言、期望与证据路径 |

另有：`PROVENANCE.md`（来源与授权）、`VERIFY.md`（一次真实实跑记录）、`evidence/`（真实日志、结果 JSON、12 张截图）。

## 快速开始

环境：Node.js 20 及以上（实测 Node 22.22.2、npm 11.12.1）；能访问 npm 源，或使用已有 npm 缓存。首次运行自动检查还需 Chromium。

```powershell
cd reference
npm ci                          # 按 package-lock.json 安装
npm run typecheck               # tsc --noEmit，预期退出 0
npm test                        # 预期 4 个文件 / 38 个用例全部通过
npm run build                   # tsc --noEmit + vite build，预期退出 0
npm run check:lighthouse        # 生成 evidence/lighthouse-mobile.json，预期 result: PASS
npm run check                   # 生成 evidence/checks-results.json、check-log.txt、screenshots，预期 15/15 passed
```

- `npm run dev`：启动 Vite 开发服务器；打开终端输出的本地地址（默认端口 5173，仅本机可访问）。页面不依赖任何外部接口。
- `npm run preview`：预览 `dist/` 构建产物。
- `npm run verify`：依次执行 typecheck → test → build → check:lighthouse → check。
- 自动检查使用的浏览器：优先 `playwright-core` 自带路径（执行 `npx playwright-core install chromium` 即可）；也读取环境变量 `CHROMIUM_PATH`；若本机 Playwright 缓存里已有任意一版 `chromium-<revision>`，脚本会自动选用（见 `reference/checks/chromium-path.mjs`）。
- 离线提示：本机若无外网，请先在有网环境执行一次 `npm ci` 并保留 npm 缓存（或把 `reference/node_modules` 一并带入），其余步骤无需网络。

实测输出（2026-12-29）：JS 约 29.41 KB（gzip 约 10.45 KB），CSS 约 17.88 KB（gzip 约 4.18 KB）；Lighthouse 性能 99、LCP 1331 ms、CLS 0.0000（干净副本另测得 98 分 / 1504 ms / 0.0000，详见 VERIFY.md）。

## 目录结构

```text
shiftline-task/
├── README.md
├── PROVENANCE.md                 来源、授权、训练与改写许可
├── VERIFY.md                     实跑记录（命令、输出、数值）
├── LICENSE                       MIT（代码）
├── LICENSE-ASSETS                CC0 1.0（文案、数据、参考图、文档）
├── brief/
│   ├── requirement-v1.md
│   ├── requirement-v2.md
│   └── requirement-v3.md
├── assets/
│   ├── reference-1440.svg / .png
│   ├── reference-820.svg / .png
│   ├── reference-390.svg / .png
│   ├── design-tokens.json
│   ├── plans.json  features.json  cases.json  faqs.json
│   ├── copy.md
│   ├── logo.svg
│   ├── icons/ (rota, swap, cost, export)
│   └── tools/draw-reference-mocks.mjs
├── reference/
│   ├── src/ (app.ts, data.ts, pricing.ts, roi.ts, form.ts, styles.css, types.ts, main.ts)
│   ├── tests/ (pricing, roi, form, content)
│   ├── checks/ (run-checks.mjs, run-lighthouse.mjs, chromium-path.mjs, export-reference-pngs.mjs)
│   ├── public/favicon.svg
│   ├── index.html
│   ├── package.json / package-lock.json
│   ├── tsconfig.json / vite.config.ts
├── rubric/
│   ├── rubric.md
│   └── checks.json
└── evidence/
    ├── build.log  check-log.txt  checks-results.json
    ├── lighthouse-mobile.json
    └── screenshots/ (12 张真实交互截图)
```

## 参考成品怎么实现

- **状态与动作**：`src/app.ts` 定义 `State`、`init`、`actions`、`view`、`subscriptions` 与 `mount`。Hyperapp 2 不支持 JSX；`h` 的裸字符串子节点不会被自动转换，因此用一层 `H()` 包装：把字符串/数字子节点包成 `text()`、把嵌套子数组展平，事件处理器返回动作。
- **effects**：`saveDemo` 读取/写入 `localStorage` 后派发 `demoSaved` / `demoFailed`；`focusElement` 用 `requestAnimationFrame` 等一帧后聚焦（Hyperapp 渲染在下一帧）；`menuKeys` 订阅在菜单打开时接管 Tab 循环与 Esc 关闭。
- **纯逻辑**：`pricing.ts`（英镑格式化、月付/年付价、计费说明、年省）、`roi.ts`（区间夹取 + 步进吸附 + ROI 公式）、`form.ts`（三字段校验、错误优先级、存储容错、编号递增、记录构建）。
- **数据单一来源**：`src/data.ts` 直接 import `../assets/*.json` 与图标 SVG，不复制数据；Vite 配了 `server.fs.allow: [".."]`。
- **页面**：七段锚点 + 吸顶导航 + 390px 移动菜单；Hero 排班卡为 `role="img"` 装饰插图；Pricing 月/年切换（`aria-pressed`）、3 张套餐卡、6×3 对比表；ROI 双滑块 + 套餐下拉 + 三块结果；Customers 3 卡；FAQ 单开折叠（`aria-expanded` / `hidden`）；Demo 表单（`aria-invalid` / `aria-describedby` / 错误聚焦 / 成功面板 `role="status"` / 本地存储编号）；Footer。
- **样式**：`src/styles.css` 用 CSS 变量对应 `assets/design-tokens.json`；系统字体栈，无网络字体；`:focus-visible` 3px 实线环（深色段用亮色 `#F4BE62`，浅色段用 `#0F4C44`）；`prefers-reduced-motion` 关闭过渡。

## 自动检查与证据

`npm run check`（`reference/checks/run-checks.mjs`）先用 `npm run build` 重建，再在无头 Chromium 里通过请求拦截把 `dist/` 挂在保留域名上（不启动本地服务器），逐条执行 `rubric/checks.json` 的 15 条条件：

- 输出：标准输出与 `evidence/check-log.txt` 每条一行 `PASS/FAIL <id> [category] <title>`，失败附原因；`evidence/checks-results.json` 含每条断言明细；`evidence/screenshots/` 共 12 张 PNG。
- 截图清单与画面状态见 `VERIFY.md` 的“证据清单”。
- `npm run check:lighthouse` 用 Lighthouse 13 默认移动端预设测量 `vite preview` 的产物，只把指标与阈值写入 `evidence/lighthouse-mobile.json`，不写本地地址。

复现 rubric 前，请先阅读 `rubric/rubric.md`；机器条件与人工评审一致时以机器断言为准，出现差异时记录原因。

## 素材与授权（摘要）

- 品牌 Shiftline、全部文案、三套餐价格、ROI 口径、功能卡、6 行对比表、3 个虚构案例、5 条 FAQ、参考图、Logo 与图标均为本题**新造**；没有真实客户、真实定价数据、个人信息或有效凭证；案例中的商家、人名、数字均为虚构，并在页面上标注“fictional”。
- 代码（`reference/`）MIT；需求文档、素材数据、参考图、rubric、证据与文档 CC0 1.0。两者均允许用于 AI 模型训练与评测，并允许改写加工与再分发。
- 第三方依赖仅作开发与构建工具（Hyperapp 2 MIT、Vite MIT、TypeScript Apache-2.0、Vitest MIT、Playwright Apache-2.0、Lighthouse Apache-2.0）；构建产物内包含 MIT 许可的 Hyperapp 运行时；不包含任何网络字体或第三方图片。
- 详见 `PROVENANCE.md`。

## 不包含范围

后端接口、真实预约/邮件发送、支付、真实客户数据、部署到客户域名、账号系统。页面只在本机浏览器运行与存储。

## 与同批题目的区别

本题是全新的虚构 SaaS 品牌与转化型单页，数据、文案、视觉与技术栈（Hyperapp 2）均为独立创作，与同批企业官网类题目（不同品牌、不同行业、不同框架）不重复。