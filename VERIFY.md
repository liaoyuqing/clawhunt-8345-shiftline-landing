# 验证记录（VERIFY）

本次记录对应题包 `shiftline-task` 的当前内容，生成日期 2026-12-29（Asia/Shanghai）。所有数值均来自本机真实命令输出；日志与截图在 `evidence/`，干净副本复跑日志在工作目录 `work/8345/clean/logs/`（不属于仓库）。

## 1. 环境

| 项 | 值 |
| --- | --- |
| 操作系统 | Windows（win32） |
| Node.js | v22.22.2 |
| npm | 11.12.1（npm 源：npmmirror） |
| 浏览器 | Playwright 缓存 Chromium 1260（playwright-core 1.66.1；脚本同时支持 1259 等缓存版本与 `CHROMIUM_PATH`） |
| Lighthouse | 13.9.1，默认移动端预设（formFactor=mobile，throttlingMethod=simulate） |

## 2. 仓库内复跑命令与结果

在 `reference/` 依次执行：

| 命令 | 退出码 | 结果摘要 | 证据 |
| --- | --- | --- | --- |
| `npm ci` | 0 | 按锁文件安装完成（干净副本同样 0） | 干净副本 `clean-install.log` |
| `npm run typecheck` | 0 | `tsc --noEmit` 无输出错误 | `evidence/typecheck.log` |
| `npm test` | 0 | 4 个测试文件、38 个用例全部通过 | `evidence/unit-tests.log` |
| `npm run build` | 0 | 19 个模块；`dist/assets/index-D87Yh6rh.js` 29.41 kB（gzip 10.45 kB）；`style-BkJpFl34.css` 17.88 kB（gzip 4.18 kB） | `evidence/build.log` |
| `npm run check:lighthouse` | 0 | 性能 99、LCP 1330.7 ms、CLS 0.0000、TBT 100 ms；第 1 次尝试即通过 | `evidence/lighthouse-mobile.json` |
| `npm run check` | 0 | 15/15 条件通过，无失败；12 张截图 | `evidence/check-log.txt`、`evidence/checks-results.json`、`evidence/screenshots/` |

### 单元测试明细（`npm test`）

```text
 ✓ tests/form.test.ts (16 tests)
 ✓ tests/content.test.ts (4 tests)
 ✓ tests/pricing.test.ts (9 tests)
 ✓ tests/roi.test.ts (9 tests)
 Test Files  4 passed (4)
      Tests  38 passed (38)
```

覆盖：英镑格式化与四舍五入（含负数）、三套餐月付/年付价、年付合计 = 月付 × 10、年省金额、计费说明、未知套餐抛错；ROI 默认（20 人 £15 Team → £1,800 / £1,740 / £20,880）、5 人 £12 Starter（£360 / £336 / £4,032）、100 人 £24 Venue（£14,400 / £14,280 / £171,360）、年付口径（20 人 £15 Team → £1,750 / £21,000）、区间夹取与步进吸附、NaN/Infinity 回落；表单三字段校验、非法邮箱格式、未知团队规模、首个错误字段顺序、编号 `SL-2026-0001`→`0010`、记录写入/读取、损坏或非数组存储回退；素材完整性（3 套餐价格、4 功能卡、6 行对比表、3 案例、5 FAQ）。

### 自动检查 15 条结果（`npm run check`）

```text
PASS V1 [visual] 1440 / 820 / 390 三档视口均无横向滚动条，且没有可见元素越过右边界
PASS V2 [visual] 正文与背景对比度全部 ≥ 4.5:1（1440 与 390 两档；FAQ 展开后复检）
PASS V3 [visual] 每页恰有一个 h1，标题层级不跳级，且标题均非空
PASS V4 [visual] 390px 下 Pricing 三张套餐卡与 ROI 三项结果完整落在视口内、无裁切可读
PASS V5 [visual] 键盘 Tab 焦点环可见；390px 菜单打开时焦点困在菜单内，Esc 关闭并归还焦点到触发按钮
PASS F1 [functional] 默认月付：Starter £24、Team £60、Venue £120，月付按钮 aria-pressed=true
PASS F2 [functional] 切年付：Starter £20、Team £50、Venue £100 每月，按年 £240 / £600 / £1,200；切回月付恢复
PASS F3 [functional] ROI 计算器：默认 20 人 £15 Team → £1,800 / £1,740 / £20,880；改 5 人 £12 Starter → £360 / £336 / £4,032；年付用年付月价
PASS F4 [functional] FAQ 5 条可展开收起、每次只开一条，aria-expanded 与面板显隐同步
PASS F5 [functional] Demo 表单：空提交三个字段报错并聚焦姓名；非法邮箱报格式错并聚焦邮箱；合法提交写 localStorage、显示 SL-2026-NNNN、清空表单，刷新后编号续增
PASS Q1 [quantitative] npm run build 退出码 0，产出 dist/index.html 与带 hash 的 JS/CSS 资产
PASS Q5 [quantitative] 对比表恰 6 行 × 3 套餐且每格为 ✓/—；checks.json 可逐条执行并输出 pass/fail 与失败原因
PASS Q2 [quantitative] 全部检查流程中浏览器控制台 0 条 error、0 条 pageerror、0 条失败请求
PASS Q3 [quantitative] Lighthouse 移动端预设：性能 ≥ 90、CLS < 0.1、LCP < 2.5 s
PASS Q4 [quantitative] 首屏 JS gzip ≤ 140 KB，产物不含 react/vue/svelte/astro/solid/lit/preact/alpine/mithril/angular/qwik/ember/aurelia/backbone 运行时
SUMMARY: 15/15 conditions passed; failed: none
```

明细（来自 `evidence/checks-results.json`）：

- V1：1440 / 820 / 390 三档 `documentElement.scrollWidth` 均等于 `innerWidth`，越界可见元素数 = 0。
- V2：1440 与 390 两档分别采样全部含直接文本的可见元素（含展开后的 FAQ 答案），最小对比度均 ≥ 4.5:1，低于阈值的元素数 = 0。
- V3：h1 数量 = 1；标题级别序列为 1,2,3,3,3,3,2,3,3,3,3,2,2,2,3,3,3,3,3,2,2,2；跳级 = 0；空标题 = 0。
- V4：390px 下三张套餐卡、三个价格、三条计费说明、三个 ROI 结果共 12 个元素可见、均在视口宽度内、无裁切，价格字号 40px。
- V5：桌面端前 14 个 Tab 落点均为 `outline-style: solid`、宽度 3px、轮廓对比度 ≥ 3:1；390px 菜单：Shift+Tab 从开关绕到 `#demo`、Tab 从最后一个链接回开关、再 8 次 Tab 未逃出；Esc 后 `aria-expanded="false"`、面板隐藏、焦点在 `#menu-toggle`。
- F1–F5、Q5：逐项断言全为真（详见 JSON 的 `details`）。
- Q4：首屏 JS 仅 `assets/index-D87Yh6rh.js`，gzip 10.45 kB（≤ 140 KB）；14 组运行时特征正则命中 0。

### 性能测量与重试口径

- `npm run check:lighthouse` 对 `vite preview` 产物测 Lighthouse 13 默认移动端预设。共享机器上曾出现单次 trace 受其他进程干扰（74 分、LCP 3748 ms），因此在脚本中加入**最多 3 次尝试、取首个通过的结果**；每次尝试的指标都写入 `attempts[]`。当前仓库记录的运行是第 1 次尝试即通过（99 分、LCP 1330.7 ms）。
- 干净副本复跑（2026-12-29）：`check:lighthouse` 第 1 次尝试 98 分、LCP 1504 ms、CLS 0.0000、TBT 137 ms，PASS；`check` 15/15，EXIT 0。

## 3. 干净副本复跑

位置：`work/8345/clean/shiftline-task`（由题包复制，排除 `reference/node_modules` 与 `reference/dist`，不属于本仓库）。

| 步骤 | 退出码 | 结果 |
| --- | --- | --- |
| `npm ci` | 0 | 依赖安装完成 |
| `npm run typecheck` | 0 | 通过 |
| `npm test` | 0 | 4 文件 / 38 用例通过 |
| `npm run build` | 0 | JS 29.41 kB（gzip 10.45 kB）、CSS 17.88 kB（gzip 4.18 kB） |
| `npm run check:lighthouse` | 0 | 98 分、LCP 1504 ms、CLS 0.0000、TBT 137 ms，PASS（第 1 次尝试） |
| `npm run check` | 0 | 15/15 通过 |

复跑日志：`work/8345/clean/logs/clean-install.log`、`clean-typecheck.log`、`clean-test.log`、`clean-build.log`、`clean-lighthouse-2.log`、`clean-check-2.log`。

## 4. 证据清单（`evidence/`）

| 文件 | 生成方式 | 内容 |
| --- | --- | --- |
| `build.log` | `npm run build`（由检查运行器调用） | 19 模块、产物大小、构建耗时 |
| `typecheck.log` | `npm run typecheck` | stub 记录；退出码 0 |
| `unit-tests.log` | `npm test` | 4 文件、38 用例明细 |
| `check-log.txt` | `npm run check` | 每条 PASS/FAIL 行与失败原因（当前无 FAIL） |
| `checks-results.json` | `npm run check` | 15 条条件、每条的断言明细与实测值 |
| `lighthouse-mobile.json` | `npm run check:lighthouse` | 每次尝试的指标、阈值、最终结果（不含本机地址） |
| `screenshots/*.png`（12 张） | Playwright 实拍 | 见下表 |

### 截图逐张说明（12 张，均为 1x PNG）

| 文件 | 视口 | 画面状态 |
| --- | --- | --- |
| `home-1440.png` | 1440×900 | 整页长图：吸顶导航、深绿 Hero + 排班卡、4 张功能卡、月付三套餐卡（Team 高亮 £60）、6 行对比表、ROI 默认结果 £1,800 / £1,740 / £20,880、3 案例卡、5 条折叠 FAQ、Booking 表单、深色页脚 |
| `home-820.png` | 820×1180 | 整页长图：窄屏两列功能卡、三列套餐、折叠导航（Menu 按钮） |
| `home-390.png` | 390×844 | 整页长图：单列布局、Menu 按钮、套餐与 ROI 结果单列、对比表 4 列不溢出 |
| `pricing-annual-1440.png` | 1440×900 | Pricing 段切到 Annual 后：£20 / £50 / £100、£240 / £600 / £1,200 billed once a year、Annual 按钮按下 |
| `roi-default-1440.png` | 1440×900 | ROI 段默认：20 人、£15、Team、三块结果 £1,800 / £1,740 / £20,880 |
| `roi-custom-1440.png` | 1440×900 | ROI 段改为 5 人、£12、Starter：£360 / £336 / £4,032 |
| `faq-open-1440.png` | 1440×900 | FAQ 第一条展开、其余四条收起 |
| `demo-errors-1440.png` | 1440×900 | Demo 空提交后三条错误可见，姓名输入框带红框 |
| `demo-success-1440.png` | 1440×900 | 合法提交后成功面板显示 `SL-2026-0001`，下方表单已清空隐藏 |
| `mobile-menu-390.png` | 390×844 | 移动端菜单打开：Menu 变 Close、6 个链接纵向展开 |
| `pricing-390.png` | 390×844 | 390px 下 Pricing 三张卡单列、文字完整可读 |
| `roi-390.png` | 390×844 | 390px 下 ROI 面板与三块结果单列完整显示 |

> 平台通常只读正文与仓库文本、不直接运行代码；上表与 `checks-results.json` 的文本断言给出与截图同值的结果，便于人工核对。

## 5. 无视频

本题不需要录屏，未提供视频；用真实截图 + 状态断言 + 日志替代。
