# Shiftline 落地页 · 第 2 轮需求（v2）：转化型交互

> 轮次：D2 · 定价切换、ROI 计算器、FAQ、Demo 表单、移动端菜单
> 本轮的数值与文案口径为最终口径，v3 不再改动。

## 1. 月付 / 年付切换（Pricing）

- 在 Pricing 段标题下方放一组两段式切换按钮：`Monthly` 与 `Annual`，用 `aria-pressed` 表示当前状态（`true` / `false`），并把两者包在 `role="group"` 的容器里，label 为 `Billing period`。旁边显示提示 `Save two months with annual billing`。
- 默认状态为 **Monthly**：三张套餐卡显示 `£24`、`£60`、`£120`，卡片上的计费说明为 `Billed monthly`。
- 点为 **Annual** 后：价格实时变为 `£20`、`£50`、`£100`（仍是每月口径，价格旁保留 `per month`），计费说明变为 `£240 billed once a year`、`£600 billed once a year`、`£1,200 billed once a year`（来自 `plans.json` 的 `annualTotal`）。切回 Monthly 必须恢复月付数字与说明。
- 年付价 = 月付价 × 10；`annualPerMonth × 12 = annualTotal`。Team 高亮样式、强调色按钮保持不变。

## 2. ROI 计算器（ROI calculator）

- 左侧为文案与公式说明；右侧为白色面板，包含：
  1. **Staff on the rota**：`<input type="range">`，`min=5`、`max=100`、`step=5`、默认 `20`；读数随滑块实时显示（只显示数字，如 `20`）；辅助文字 `5 to 100, in steps of 5`。
  2. **Average hourly wage**：`<input type="range">`，`min=12`、`max=24`、`step=1`、默认 `15`；读数显示为英镑整数（如 `£15`）；辅助文字 `£12 to £24, in steps of £1`。
  3. **Compare with plan**：`<select>`，选项 Starter / Team / Venue，默认 **Team**。
- 计算口径（每次 `input` / `change` 立即更新，不能需要点提交，表单提交不得刷新页面）：
  - `monthlySaved = staff × 6 × wage`（月省，单位英镑）；
  - `planPrice = 当前计费方式下的套餐月价`（月付用 `monthly`，年付用 `annualPerMonth`；计费方式与 Pricing 段的切换联动）；
  - `monthlyNet = monthlySaved − planPrice`；`annualNet = monthlyNet × 12`。
- 结果显示三块：`Monthly labour saved`、`Monthly net saving`、`Annual net saving`，值为带千分位的整数英镑（如 `£1,800`、`£20,880`）。必须覆盖的数值：
  - 默认（20 人、£15、Team、月付）：`£1,800` / `£1,740` / `£20,880`；
  - 5 人、£12、Starter、月付：`£360` / `£336` / `£4,032`；
  - 100 人、£24、Venue、月付：`£14,400` / `£14,280` / `£171,360`；
  - 20 人、£15、Team、年付：`£1,800` / `£1,750` / `£21,000`。
- 数值由纯 TS 函数计算并配单元测试；非有限输入回落到范围下限，越界值夹取到区间并吸附到步进。

## 3. FAQ 折叠（FAQ）

- 5 个问题各是一个 `<button>`（放在 `h3` 内），`aria-expanded` 与答案面板显隐同步，`aria-controls` 指向对应面板 id，面板 `role="region"` 且以按钮 id 作为 `aria-labelledby`。
- 初始全部关闭；点开一条只打开这一条，点另一条时前一条自动关闭；再点已打开的一条则关闭。同一时间最多展开一条。
- 答案面板在关闭时必须真正隐藏（`hidden` 属性或等价方式），键盘可操作，焦点样式可见。

## 4. Demo 表单（Demo）

- 字段：`Your name`（文本）、`Work email`（`type="email"`，但表单加 `novalidate`，校验由代码完成）、`Team size`（下拉，首项 `Choose team size`，值为空；选项 `1–10 staff` / `11–30 staff` / `31+ staff`，值分别为 `1-10`、`11-30`、`31+`）；提交按钮 `Request a demo`。
- 校验与错误信息（逐字段，写在字段下方，并由输入框的 `aria-describedby` 指向、`aria-invalid="true"` 标记；修正该字段时错误消失）：
  - 姓名 trim 后为空 → `Enter your name.`；
  - 邮箱 trim 后为空 → `Enter your work email.`；
  - 邮箱非空但格式错误（不满足“非空@非空.至少两位后缀”）→ `Enter an email like sam@yourvenue.co.uk.`；
  - 未选团队规模 → `Choose your team size.`。
- 提交时若有错误：显示对应错误，**聚焦第一个错误字段**，顺序为姓名 → 邮箱 → 团队规模；此时不显示成功面板、不写存储。
- 提交校验通过时：
  1. 从 `localStorage` 的键 `shiftline-demo` 读取已有记录（JSON 数组；缺失、损坏或非数组一律当作空数组）；
  2. 生成编号 `SL-2026-` + `(已有记录数 + 1)` 左补零到四位（第一条为 `SL-2026-0001`，第二条 `SL-2026-0002`……）；编号前缀固定为 `SL-2026-`；
  3. 记录字段：`{ id, name, email, teamSize, submittedAt }`，其中 name/email 需 trim，`submittedAt` 为 ISO 时间字符串；把新记录追加到数组并写回；
  4. 显示成功面板（`role="status"`）：标题行 `Request received`、`Thanks, {name}. Your details are saved in this browser.`、`Your reference is {SL-2026-NNNN}.`、说明 `This is a product demo: no email is sent and nothing leaves this device.`，以及按钮 `Send another request`；焦点移到成功面板（`tabindex="-1"`）；
  5. **清空三个表单字段**（值变为空字符串），保留成功面板；点击 `Send another request` 后隐藏成功面板、恢复空表单并把焦点放回姓名字段；
  6. 刷新页面后已有记录仍在，下一次提交的编号在已有记录数基础上继续（如第三条 `SL-2026-0003`）；
  7. 若写入存储抛错，显示可见错误提示并保留用户已填内容，不假报成功。
- 表单不发送任何网络请求；数据只存本机浏览器。

## 5. 移动端菜单

- 视口宽度 < 900px 时导航收起，显示 `Menu` 按钮（打开后文案变为 `Close`），带 `aria-expanded` 与 `aria-controls="primary-nav"`。
- 打开后导航面板可见；焦点困在“菜单开关 + 面板内链接”之间：在开关上按 Shift+Tab 绕到最后一个链接（`#demo`），在最后一个链接按 Tab 回到开关，继续 Tab 不逃出。
- 按 Esc：菜单关闭（`aria-expanded="false"`、面板隐藏），焦点回到菜单开关。
- 点击任一导航链接后菜单关闭。桌面端（≥900px）不显示 Menu 按钮，导航平铺。

## 本轮验收

功能类条件 F1–F5 全部成立（见 `rubric/rubric.md`）：默认月付价、年付价与往返、ROI 数值、FAQ 单开折叠、Demo 校验与存储编号。v3 再补无障碍、性能与工程化要求。
