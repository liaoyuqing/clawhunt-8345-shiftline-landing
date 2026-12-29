# 来源与授权说明（PROVENANCE）

- 题包：8345 · B1 Visual Coding 网站开发 · SaaS 落地页 · 专家 · Shiftline
- 制作：CedarWorks 交付代理（AI 编码代理），2026-12-29，为本题全新创作
- 适用：AI 模型训练、评测、改写加工、再分发（见下）

## 1. 原创范围

以下内容均为本次新造，未复制任何真实企业、真实产品或第三方的受版权保护作品：

| 内容 | 位置 | 说明 |
| --- | --- | --- |
| 品牌 Shiftline 与产品设定 | `brief/`、`assets/copy.md` | 虚构的英国小型餐饮/酒店排班与人力成本 SaaS |
| 三版需求文档 | `brief/requirement-v1..v3.md` | 按真实 SaaS 落地页项目流程编写的三轮需求演进 |
| 落地页英文文案 | `assets/copy.md` | 全新撰写 |
| 套餐与价格 | `assets/plans.json` | Starter £24/£20（£240/年）、Team £60/£50（£600/年）、Venue £120/£100（£1,200/年）；全部虚构 |
| 功能卡与 6 行对比表 | `assets/features.json` | 4 张功能卡 + 6 行 × 3 套餐布尔矩阵，全新编写 |
| 3 个客户案例 | `assets/cases.json` | 商家名、人名、引语、统计数字全部虚构；文件内 `disclaimer` 与页面均标注 fictional |
| 5 条 FAQ | `assets/faqs.json` | 全新撰写 |
| 设计令牌 | `assets/design-tokens.json` | 自定色板、字号、间距、圆角、阴影 |
| 参考图 1440 / 820 / 390 | `assets/reference-*.svg`、`.png` | 由 `assets/tools/draw-reference-mocks.mjs` 自绘（纯矢量矩形、线条、排印），PNG 由 `reference/checks/export-reference-pngs.mjs` 从 SVG 导出 |
| Logo 与 4 个图标 | `assets/logo.svg`、`assets/icons/*.svg` | 自绘 SVG |
| 参考成品代码 | `reference/` | 原创 Vite + Hyperapp 2 + TypeScript 实现 |
| 验收 rubric 与检查脚本 | `rubric/`、`reference/checks/` | 原创 15 条条件与可执行断言 |
| 截图与日志 | `evidence/` | 由参考成品实跑产生 |

## 2. 无第三方素材、无隐私数据

- 未使用任何图库照片、插画、图标包、付费模板或网络字体；字体为系统字体栈（Segoe UI、Georgia 等），不随题包分发字体文件。
- 页面运行时无任何外部请求、无第三方脚本、无统计与跟踪。
- 不含真实生产数据、真实客户名单、个人隐私、手机号/地址、有效凭证或密钥；示例邮箱使用保留的 `.example` 顶级域。
- 案例中出现的商家、姓名、职位、地点与统计数字均为虚构创作；页面与数据文件均明示 fictional/illustrative。
- 参考图、截图不含任何本机用户名、账号、令牌或内网地址。

## 3. 许可证

- **代码**（`reference/src/`、`reference/tests/`、`reference/checks/`、`assets/tools/draw-reference-mocks.mjs` 等脚本）：MIT License，见 `LICENSE`。
- **素材与文档**（`brief/`、`assets/` 下的数据/文案/参考图/图标、`rubric/`、`evidence/`、`README.md`、`PROVENANCE.md`、`VERIFY.md`）：CC0 1.0 Universal（公有领域奉献），见 `LICENSE-ASSETS`。
- 两者均允许：复制、修改、改写、翻译、再发布、商用，以及用于 AI 模型的训练、微调与评测，无需署名（CC0）；代码再发布请保留 MIT 版权与许可声明。

## 4. 第三方依赖（开发/构建工具）

| 依赖 | 版本 | 许可证 | 用途 |
| --- | --- | --- | --- |
| hyperapp | 2.0.22 | MIT | 参考成品的运行时（会进入构建产物） |
| vite | 6.4.6 | MIT | 开发服务器与构建 |
| typescript | 5.9.3 | Apache-2.0 | 类型检查与转译 |
| vitest | 3.2.7 | MIT | 单元测试 |
| playwright-core | 1.66.1 | Apache-2.0 | 自动检查（无头 Chromium） |
| lighthouse | 13.9.1 | Apache-2.0 | 移动端性能测量 |
| chrome-launcher | 随 lighthouse 安装 | Apache-2.0 | 启动本机 Chrome/Chromium |

这些依赖仅通过 `reference/package.json` 与 `package-lock.json` 声明，不修改其许可证；构建产物内仅包含 Hyperapp 运行时（MIT）。

## 5. 可追溯性与再生成

- 所有业务数值的单一来源是 `assets/plans.json`、`features.json`、`cases.json`、`faqs.json`；`reference/src/data.ts` 直接导入，不在源码另存副本。
- 参考图可重生成：在包根执行 `node assets/tools/draw-reference-mocks.mjs`（写出 SVG），再在 `reference/` 执行 `node checks/export-reference-pngs.mjs`（写出 PNG）。
- 验证记录、命令与实测值见 `VERIFY.md`；检查证据见 `evidence/`。
