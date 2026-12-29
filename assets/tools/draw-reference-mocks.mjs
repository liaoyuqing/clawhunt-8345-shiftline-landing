// Draws the three self-authored design reference boards (desktop 1440, tablet 820, mobile 390).
// These are hand-built SVG design references, not screenshots of the reference implementation.
// Run from the package root: node assets/tools/draw-reference-mocks.mjs
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ASSETS = path.resolve(HERE, "..")

const plans = JSON.parse(fs.readFileSync(path.join(ASSETS, "plans.json"), "utf8")).plans
const features = JSON.parse(fs.readFileSync(path.join(ASSETS, "features.json"), "utf8"))
const cases = JSON.parse(fs.readFileSync(path.join(ASSETS, "cases.json"), "utf8"))
const faqs = JSON.parse(fs.readFileSync(path.join(ASSETS, "faqs.json"), "utf8")).items

const C = {
  ink: "#10231F", muted: "#3F514C", bg: "#FAF7F2", surface: "#FFFFFF", tint: "#EEF5F2",
  primary: "#0F4C44", accent: "#E9A13B", onAccent: "#10231F", border: "#DAD3C6", borderStrong: "#7E8C86",
  eyebrow: "#F4D39A", onPrimaryMuted: "#D8E8E3", chipGood: "#E1F0E7", chipGoodInk: "#14532D",
  chipWarn: "#FDF0DC", chipWarnInk: "#7A4E0A", success: "#17603F", onDark: "#F6F2EA", onDarkMuted: "#C7D2CD",
}
const BODY = "'Segoe UI', Arial, sans-serif"
const DISPLAY = "Georgia, 'Times New Roman', serif"

const n = (v) => Math.round(v * 10) / 10
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const text = (x, y, s, o = {}) => {
  const { size = 15, fill = C.ink, weight = 400, family = BODY, anchor = "start", ls = 0, style = "" } = o
  return '<text x="' + n(x) + '" y="' + n(y) + '" font-family="' + family + '" font-size="' + size + '" font-weight="' + weight + '" fill="' + fill + '" text-anchor="' + anchor + '" letter-spacing="' + ls + '"' + (style ? ' font-style="' + style + '"' : "") + ">" + esc(s) + "</text>"
}
const rect = (x, y, w, h, o = {}) => {
  const { fill = "none", rx = 0, stroke = "none", sw = 1, opacity = 1 } = o
  return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" rx="' + rx + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"' + (opacity < 1 ? ' opacity="' + opacity + '"' : "") + "/>"
}
const line = (x1, y1, x2, y2, color = C.border, sw = 1) => '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '" stroke="' + color + '" stroke-width="' + sw + '"/>'
const approxW = (s, size, weight = 400) => String(s).length * size * (weight >= 700 ? 0.56 : 0.53)
const chevronPath = (x, y, color = C.ink) => '<path d="M ' + n(x) + " " + n(y) + " l 5 5 l 5 -5" + '" fill="none" stroke="' + color + '" stroke-width="1.6" stroke-linecap="round"/>'

const wrap = (s, maxWidth, size, factor = 0.53) => {
  const maxChars = Math.max(6, Math.floor(maxWidth / (size * factor)))
  const words = String(s).split(/\s+/)
  const lines = []
  let current = ""
  for (const word of words) {
    if (!current) current = word
    else if ((current + " " + word).length <= maxChars) current += " " + word
    else { lines.push(current); current = word }
  }
  if (current) lines.push(current)
  return lines
}
const para = (x, y, s, o = {}) => {
  const { size = 15, fill = C.muted, maxWidth = 500, lh = 1.5, family = BODY, weight = 400 } = o
  const lines = wrap(s, maxWidth, size, family === DISPLAY ? 0.5 : 0.53)
  return {
    svg: lines.map((l, i) => text(x, y + i * size * lh, l, { size, fill, family, weight })).join(""),
    h: lines.length * size * lh,
    count: lines.length,
  }
}
const pill = (x, y, label, o = {}) => {
  const { w = 140, h = 44, bg = C.primary, color = "#FFFFFF", border = "none", size = 14 } = o
  return {
    svg: rect(x, y, w, h, { rx: h / 2, fill: bg, stroke: border, sw: 1.2 }) + text(x + w / 2, y + h / 2 + size * 0.35, label, { size, weight: 700, fill: color, anchor: "middle" }),
    w, h,
  }
}
const chip = (x, y, label, bg, color, size = 11) => {
  const w = approxW(label, size, 700) + 20
  return { svg: rect(x, y, w, size + 12, { rx: (size + 12) / 2, fill: bg }) + text(x + w / 2, y + size + 4, label, { size, weight: 700, fill: color, anchor: "middle" }), w }
}
const logo = (x, y, size = 34, dark = false) => {
  const mark = rect(x, y, size, size, { rx: size * 0.28, fill: C.primary }) +
    '<circle cx="' + n(x + size * 0.72) + '" cy="' + n(y + size * 0.28) + '" r="' + n(size * 0.14) + '" fill="' + C.accent + '"/>' +
    '<path d="M ' + n(x + size * 0.27) + " " + n(y + size * 0.28) + " v " + n(size * 0.42) + " a " + n(size * 0.14) + " " + n(size * 0.14) + " 0 0 0 " + n(size * 0.14) + " " + n(size * 0.14) + " h " + n(size * 0.32) + '" fill="none" stroke="#FAF7F2" stroke-width="' + n(size * 0.085) + '" stroke-linecap="round"/>'
  return mark + text(x + size + 10, y + size * 0.72, "Shiftline", { size: size * 0.62, weight: 700, family: DISPLAY, fill: dark ? C.onDark : C.ink })
}

const ROTA = [
  ["Mon", ["Bar 12:00–20:00", "Kitchen 16:00–22:00"]],
  ["Tue", ["Bar 12:00–20:00", "Front desk 07:00–15:00"]],
  ["Wed", ["Kitchen 16:00–22:00"]],
  ["Thu", ["Bar 12:00–20:00", "Kitchen 16:00–22:00"]],
  ["Fri", ["Bar 12:00–22:00", "Front desk 07:00–15:00"]],
  ["Sat", ["Kitchen 12:00–22:00", "Bar 12:00–22:00"]],
  ["Sun", ["Front desk 07:00–15:00"]],
]
const rotaCard = (x, y, w) => {
  const pad = 22
  const inner = w - pad * 2
  const h = 26 + 58 + 7 * 30 + 44 + 16
  const svg = []
  svg.push(rect(x + 2, y + 12, w, h, { rx: 22, fill: "#0B3A34", opacity: 0.3 }))
  svg.push(rect(x, y, w, h, { rx: 22, fill: C.surface }))
  svg.push(text(x + pad, y + 30, "WEEK AT A GLANCE", { size: 11, weight: 700, fill: C.muted, ls: 1.2 }))
  svg.push(text(x + pad, y + 58, "22–28 June", { size: 22, weight: 700, family: DISPLAY }))
  const good = chip(0, 0, "Labour cost on track", C.chipGood, C.chipGoodInk)
  svg.push(rect(x + w - pad - good.w, y + 18, good.w, 23, { rx: 12, fill: C.chipGood }))
  svg.push(text(x + w - pad - good.w / 2, y + 34, "Labour cost on track", { size: 11, weight: 700, fill: C.chipGoodInk, anchor: "middle" }))
  let ry = y + 76
  for (const [day, shifts] of ROTA) {
    svg.push(text(x + pad, ry + 19, day, { size: 12.5, weight: 700 }))
    let sx = x + pad + 42
    for (const shift of shifts) {
      const sw = approxW(shift, 11.5) + 14
      if (sx + sw > x + w - pad + 1) break
      svg.push(rect(sx, ry + 5, sw, 21, { rx: 6, fill: C.tint }))
      svg.push(text(sx + 7, ry + 20, shift, { size: 11.5 }))
      sx += sw + 6
    }
    svg.push(line(x + pad, ry + 30, x + w - pad, ry + 30, C.border, 1))
    ry += 30
  }
  const warn = chip(x + pad, ry + 10, "2 swaps to review", C.chipWarn, C.chipWarnInk)
  svg.push(rect(x + pad, ry + 10, warn.w, 23, { rx: 12, fill: C.chipWarn }))
  svg.push(text(x + pad + warn.w / 2, ry + 26, "2 swaps to review", { size: 11, weight: 700, fill: C.chipWarnInk, anchor: "middle" }))
  svg.push(text(x + w - pad, ry + 26, "Bar · Kitchen · Front desk", { size: 11.5, fill: C.muted, anchor: "end" }))
  return { svg: svg.join(""), h }
}

const iconGlyph = (name, x, y, color = C.primary) => {
  const s = 'stroke="' + color + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"'
  if (name === "rota") return '<g transform="translate(' + x + " " + y + ')"><rect x="4" y="5" width="18" height="16" rx="3" ' + s + '/><path d="M4 10h18M9 3v4M17 3v4M9 14h2M15 14h2" ' + s + "/></g>"
  if (name === "swap") return '<g transform="translate(' + x + " " + y + ')"><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" ' + s + "/></g>"
  if (name === "cost") return '<g transform="translate(' + x + " " + y + ')"><path d="M4 18a8 8 0 1 1 16 0M12 18l4.2-6.2" ' + s + '/><circle cx="12" cy="18" r="1.4" fill="' + color + '"/><path d="M5 18h2M17 18h2" ' + s + "/></g>"
  return '<g transform="translate(' + x + " " + y + ')"><path d="M12 3v12M8 11l4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" ' + s + "/></g>"
}

const featureCard = (feature, w, mode) => {
  const pad = mode === "mobile" ? 20 : 18
  const iconSize = 44
  const titleLines = wrap(feature.title, w - pad * 2, 17, 0.5)
  const body = para(0, 0, feature.text, { size: 13, maxWidth: w - pad * 2, lh: 1.5 })
  const h = pad + iconSize + 14 + titleLines.length * 23 + 8 + body.h + pad
  const render = (x, y, hh) => [
    rect(x, y, w, hh, { rx: 14, fill: C.surface, stroke: C.border }),
    rect(x + pad, y + pad, iconSize, iconSize, { rx: 12, fill: C.tint }),
    iconGlyph(feature.icon, x + pad + 8, y + pad + 8),
    ...titleLines.map((l, i) => text(x + pad, y + pad + iconSize + 14 + 14 + i * 23, l, { size: 17, weight: 700, family: DISPLAY })),
    text(x + pad, y + pad + iconSize + 14 + titleLines.length * 23 + 8, "", { size: 1 }),
    '<g transform="translate(' + n(x + pad) + " " + n(y + pad + iconSize + 14 + titleLines.length * 23 + 28) + ')">' + body.svg + "</g>",
  ].join("")
  return { h, render }
}

const planCard = (plan, w, mode, annual) => {
  const pad = mode === "mobile" ? 22 : 20
  const featured = plan.featured === true
  const fg = featured ? "#FFFFFF" : C.ink
  const muted = featured ? C.onPrimaryMuted : C.muted
  const price = annual ? plan.annualPerMonth : plan.monthly
  const note = annual ? "£" + plan.annualTotal + " billed once a year" : "Billed monthly"
  const blurb = para(0, 0, plan.blurb, { size: 13, maxWidth: w - pad * 2, lh: 1.45, fill: muted })
  let h = pad + (featured ? 24 : 0) + 34 + blurb.h + 10 + 44 + 20 + 22 + 12 + plan.highlights.length * 22 + 26 + 46 + pad - 6
  const render = (x, y, hh) => {
    const parts = [rect(x, y, w, hh, { rx: 22, fill: featured ? C.primary : C.bg, stroke: featured ? C.primary : C.border })]
    let cy = y + pad
    if (featured) {
      parts.push(rect(x + pad, cy, 96, 22, { rx: 11, fill: C.accent }))
      parts.push(text(x + pad + 48, cy + 15, "MOST POPULAR", { size: 9.5, weight: 700, fill: C.onAccent, anchor: "middle", ls: 0.6 }))
      cy += 32
    }
    parts.push(text(x + pad, cy + 24, plan.name, { size: 22, weight: 700, family: DISPLAY, fill: fg }))
    cy += 34
    parts.push('<g transform="translate(' + n(x + pad) + " " + n(cy + 13) + ')">' + blurb.svg.replace(/fill="[^"]*"/g, 'fill="' + muted + '"') + "</g>")
    cy += blurb.h + 12
    parts.push(text(x + pad, cy + 34, "£" + price, { size: 40, weight: 700, family: DISPLAY, fill: fg }))
    parts.push(text(x + pad + approxW("£" + price, 40, 700) + 16, cy + 34, "per month", { size: 13, fill: muted }))
    cy += 50
    parts.push(text(x + pad, cy + 10, note, { size: 11.5, fill: muted }))
    cy += 26
    parts.push(text(x + pad, cy + 12, plan.staffRange, { size: 13, weight: 700, fill: fg }))
    cy += 28
    const label = "Choose " + plan.name
    for (const item of plan.highlights) {
      parts.push(text(x + pad, cy + 12, "✓", { size: 13, weight: 700, fill: featured ? C.eyebrow : C.primary }))
      parts.push(text(x + pad + 18, cy + 12, item, { size: 13, fill: fg }))
      cy += 22
    }
    const btn = pill(x + pad, y + hh - pad - 42, label, { w: w - pad * 2, h: 42, bg: featured ? C.accent : C.primary, color: featured ? C.onAccent : "#FFFFFF", size: 13.5 })
    parts.push(btn.svg)
    return parts.join("")
  }
  return { h, render }
}

const caseCard = (item, w, mode) => {
  const pad = mode === "mobile" ? 20 : 18
  const quote = para(0, 0, "“" + item.quote + "”", { size: 13.5, maxWidth: w - pad * 2, lh: 1.5 })
  const h = pad + 34 + 18 + quote.h + 14 + 60 + pad
  const render = (x, y, hh) => {
    const parts = [rect(x, y, w, hh, { rx: 22, fill: C.bg, stroke: C.border })]
    parts.push(text(x + pad, y + pad + 26, item.stat, { size: 32, weight: 700, family: DISPLAY, fill: C.primary }))
    parts.push(text(x + pad, y + pad + 44, item.statLabel, { size: 12, fill: C.muted }))
    parts.push('<g transform="translate(' + n(x + pad) + " " + n(y + pad + 64) + ')">' + quote.svg + "</g>")
    let ay = y + pad + 64 + quote.h + 18
    parts.push(text(x + pad, ay + 12, item.author, { size: 13.5, weight: 700 }))
    parts.push(text(x + pad, ay + 29, item.role + ", " + item.name, { size: 11.5, fill: C.muted }))
    parts.push(text(x + pad, ay + 45, item.kind + " · " + item.place, { size: 11.5, fill: C.muted }))
    return parts.join("")
  }
  return { h, render }
}

function build(W) {
  const pad = W >= 1200 ? 96 : W >= 700 ? 48 : 20
  const cw = W - 2 * pad
  const mode = W >= 1200 ? "desktop" : W >= 700 ? "tablet" : "mobile"
  const parts = []
  let y = 0

  // ---- header
  parts.push(rect(0, 0, W, 68, { fill: C.bg }), line(0, 68, W, 68, C.border))
  parts.push(logo(pad, 17, 34))
  if (mode === "desktop") {
    parts.push(pill(W - pad - 150, 14, "Book a demo", { w: 150, h: 40, size: 13.5 }).svg)
    let cursor = W - pad - 150 - 26
    for (const label of ["FAQ", "Customers", "ROI calculator", "Pricing", "Features"]) {
      parts.push(text(cursor, 42, label, { size: 14.5, weight: 600, anchor: "end" }))
      cursor -= approxW(label, 14.5, 600) + 24
    }
  } else {
    parts.push(pill(W - pad - 88, 14, "Menu", { w: 88, h: 40, bg: C.surface, color: C.ink, border: C.borderStrong, size: 13.5 }).svg)
  }
  y = 68

  // ---- hero
  const heroParts = []
  let top = y + (mode === "desktop" ? 84 : 46)
  heroParts.push(text(pad, top, "ROTA PLANNING FOR INDEPENDENT HOSPITALITY", { size: mode === "mobile" ? 10 : 12, weight: 700, fill: C.eyebrow, ls: 1.3 }))
  top += 36
  const h1Size = mode === "desktop" ? 58 : mode === "tablet" ? 50 : 34
  const h1Max = mode === "desktop" ? cw * 0.5 : cw
  let h1y = top + h1Size * 0.92
  for (const l of wrap("Fill every shift. Watch every hour of wage cost.", h1Max, h1Size, 0.5)) {
    heroParts.push(text(pad, h1y, l, { size: h1Size, weight: 700, family: DISPLAY, fill: "#FFFFFF" }))
    h1y += h1Size * 1.14
  }
  top = h1y - h1Size * 0.2 + 10
  const lead = para(pad, top, "Shiftline gives small restaurants and hotels one place to plan the rota, approve shift swaps and see labour cost as it happens — before the month-end surprise.", { size: mode === "mobile" ? 15 : 18, fill: C.onPrimaryMuted, maxWidth: mode === "desktop" ? cw * 0.5 : cw, lh: 1.55 })
  heroParts.push(lead.svg)
  top += lead.h + 22
  heroParts.push(pill(pad, top, "Book a demo", { w: 138, h: 48, bg: C.accent, color: C.onAccent, size: 14.5 }).svg)
  heroParts.push(pill(pad + 150, top, "See pricing", { w: 128, h: 48, bg: "none", color: "#FFFFFF", border: "rgba(255,255,255,0.62)", size: 14.5 }).svg)
  top += 48 + 20
  heroParts.push(text(pad, top + 6, "Built for teams of 5 to 100. No card needed to book a demo.", { size: mode === "mobile" ? 11.5 : 14, fill: C.onPrimaryMuted }))
  top += 18
  let cardX, cardY, cardW
  if (mode === "desktop") { cardW = 470; cardX = W - pad - cardW; cardY = y + 78 }
  else { cardW = Math.min(470, cw); cardX = Math.round((W - cardW) / 2); cardY = top + 34 }
  const card = rotaCard(cardX, cardY, cardW)
  const heroH = mode === "desktop" ? Math.max(top, cardY + card.h) - y + 80 : cardY + card.h + 48 - y
  parts.push(rect(0, y, W, heroH, { fill: C.primary }), ...heroParts, card.svg)
  y += heroH

  // ---- features
  {
    const sec = []
    let cy = y + 62
    sec.push(text(pad, cy, "FEATURES", { size: 11, weight: 700, fill: C.primary, ls: 1.3 }))
    cy += 20
    const title = para(pad, cy + 28, features.title, { size: mode === "mobile" ? 26 : 34, family: DISPLAY, weight: 700, fill: C.ink, maxWidth: mode === "desktop" ? cw * 0.62 : cw, lh: 1.18 })
    sec.push(title.svg)
    cy += title.h + 18
    const intro = para(pad, cy + 12, features.intro, { size: mode === "mobile" ? 14.5 : 16, maxWidth: mode === "desktop" ? cw * 0.62 : cw, lh: 1.55 })
    sec.push(intro.svg)
    cy += intro.h + 26
    const cols = mode === "desktop" ? 4 : mode === "tablet" ? 2 : 1
    const gap = 18
    const cardW = Math.floor((cw - gap * (cols - 1)) / cols)
    const cards = features.cards.map((f) => featureCard(f, cardW, mode))
    for (let i = 0; i < cards.length; i += cols) {
      const row = cards.slice(i, i + cols)
      const rowH = Math.max(...row.map((c) => c.h))
      row.forEach((c, j) => sec.push(c.render(pad + j * (cardW + gap), cy, rowH)))
      cy += rowH + gap
    }
    cy += 46
    parts.push(...sec)
    y = cy
  }

  // ---- pricing
  {
    const sec = []
    let cy = y + 62
    sec.push(text(pad, cy, "PRICING", { size: 11, weight: 700, fill: C.primary, ls: 1.3 }))
    cy += 20
    const title = para(pad, cy + 28, "Simple pricing that scales with your team", { size: mode === "mobile" ? 26 : 34, family: DISPLAY, weight: 700, fill: C.ink, maxWidth: mode === "desktop" ? cw * 0.62 : cw, lh: 1.18 })
    sec.push(title.svg)
    cy += title.h + 18
    const intro = para(pad, cy + 12, "Two months free when you pay annually. Prices in GBP, excluding VAT.", { size: mode === "mobile" ? 14.5 : 16, maxWidth: mode === "desktop" ? cw * 0.62 : cw, lh: 1.55 })
    sec.push(intro.svg)
    cy += intro.h + 26
    sec.push(rect(pad, cy, 178, 44, { rx: 22, fill: C.tint, stroke: C.border }))
    sec.push(rect(pad + 4, cy + 4, 84, 36, { rx: 18, fill: C.primary }))
    sec.push(text(pad + 46, cy + 27, "Monthly", { size: 13.5, weight: 700, fill: "#FFFFFF", anchor: "middle" }))
    sec.push(text(pad + 134, cy + 27, "Annual", { size: 13.5, weight: 700, anchor: "middle" }))
    sec.push(text(pad + 196, cy + 27, "Save two months with annual billing", { size: 12.5, fill: C.muted }))
    cy += 46 + 22
    const cols = mode === "mobile" ? 1 : 3
    const gap = 18
    const cardW = Math.floor((cw - gap * (cols - 1)) / cols)
    const cards = plans.map((p) => planCard(p, cardW, mode, false))
    if (cols === 1) {
      for (const c of cards) { sec.push(c.render(pad, cy, c.h)); cy += c.h + gap }
    } else {
      const rowH = Math.max(...cards.map((c) => c.h))
      cards.forEach((c, j) => sec.push(c.render(pad + j * (cardW + gap), cy, rowH)))
      cy += rowH + 20
    }
    const foot = para(pad, cy + 12, "All plans include unlimited schedules, the shift-swap inbox, payroll CSV export and email support.", { size: 12.5, maxWidth: cw, lh: 1.5 })
    sec.push(foot.svg)
    cy += foot.h + 30
    sec.push(text(pad, cy + 20, "Compare plans", { size: 20, weight: 700, family: DISPLAY }))
    cy += 40
    const tableW = Math.min(cw, 780)
    const cols4 = [Math.round(tableW * 0.52), Math.round(tableW * 0.16), Math.round(tableW * 0.16), Math.round(tableW * 0.16)]
    const heads = ["Feature", "Starter", "Team", "Venue"]
    let hx = pad
    heads.forEach((h, i) => { sec.push(text(i === 0 ? hx : hx + cols4[i] / 2, cy + 16, h.toUpperCase(), { size: 10.5, weight: 700, fill: C.muted, ls: 0.8, anchor: i === 0 ? "start" : "middle" })); hx += cols4[i] })
    cy += 26
    sec.push(line(pad, cy, pad + tableW, cy, C.border))
    for (const row of features.comparison) {
      let x = pad
      sec.push(text(x, cy + 21, row.feature, { size: 12.5, weight: 600 }))
      x += cols4[0]
      for (const [key, i] of [["starter", 1], ["team", 2], ["venue", 3]]) {
        const inc = row[key]
        sec.push(text(x + cols4[i] / 2, cy + 22, inc ? "✓" : "—", { size: 14, weight: 700, fill: inc ? C.success : C.muted, anchor: "middle" }))
        x += cols4[i]
      }
      cy += 30
      sec.push(line(pad, cy, pad + tableW, cy, C.border))
    }
    cy += 52
    parts.push(rect(0, y, W, cy - y, { fill: C.surface }), ...sec)
    y = cy
  }

  // ---- ROI
  {
    const sec = []
    let cy = y + 62
    sec.push(text(pad, cy, "ROI CALCULATOR", { size: 11, weight: 700, fill: C.primary, ls: 1.3 }))
    cy += 20
    const colW = mode === "desktop" ? Math.floor(cw * 0.4) : cw
    const title = para(pad, cy + 28, "See what better rota planning is worth", { size: mode === "mobile" ? 26 : 34, family: DISPLAY, weight: 700, fill: C.ink, maxWidth: colW, lh: 1.18 })
    sec.push(title.svg)
    cy += title.h + 18
    const lead = para(pad, cy + 12, "Teams like yours tell us they win back around six hours of management time per employee every month. Move the sliders to see what that is worth in wages.", { size: mode === "mobile" ? 14.5 : 16, maxWidth: colW, lh: 1.55 })
    sec.push(lead.svg)
    cy += lead.h + 16
    const formula = para(pad, cy + 10, "Estimate: staff × 6 hours × hourly wage, minus the plan price for the billing period selected under Pricing. Net saving is shown monthly and over a year.", { size: 12.5, maxWidth: colW, lh: 1.5 })
    sec.push(formula.svg)
    const copyBottom = cy + formula.h
    const pw = mode === "desktop" ? Math.floor(cw * 0.54) : cw
    const px = mode === "desktop" ? W - pad - pw : pad
    const py = mode === "desktop" ? y + 54 : copyBottom + 30
    const panel = []
    const ip = 24
    let iy = py + 30
    const slider = (label, value, frac, help) => {
      const out = []
      out.push(text(px + ip, iy + 16, label, { size: 14.5, weight: 700 }))
      out.push(rect(px + pw - ip - 68, iy - 4, 68, 34, { rx: 8, fill: C.tint }))
      out.push(text(px + pw - ip - 34, iy + 20, value, { size: 19, weight: 700, family: DISPLAY, anchor: "middle" }))
      const tx = px + ip
      const tw = pw - ip * 2
      out.push(rect(tx, iy + 52, tw, 6, { rx: 3, fill: C.border }))
      out.push(rect(tx, iy + 52, tw * frac, 6, { rx: 3, fill: C.primary }))
      out.push('<circle cx="' + n(tx + tw * frac) + '" cy="' + (iy + 55) + '" r="9" fill="#FFFFFF" stroke="' + C.primary + '" stroke-width="2.5"/>')
      out.push(text(tx, iy + 82, help, { size: 11.5, fill: C.muted }))
      return out.join("")
    }
    panel.push(slider("Staff on the rota", "20", 0.158, "5 to 100, in steps of 5"))
    iy += 96
    panel.push(slider("Average hourly wage", "£15", 0.25, "£12 to £24, in steps of £1"))
    iy += 96
    panel.push(text(px + ip, iy + 16, "Compare with plan", { size: 14.5, weight: 700 }))
    panel.push(rect(px + ip, iy + 26, pw - ip * 2, 42, { rx: 10, fill: C.surface, stroke: C.borderStrong }))
    panel.push(text(px + ip + 14, iy + 53, "Team", { size: 14 }))
    panel.push(chevronPath(px + pw - ip - 30, iy + 44))
    iy += 86
    const tiles = [["Monthly labour saved", "£1,800"], ["Monthly net saving", "£1,740"], ["Annual net saving", "£20,880"]]
    if (mode === "mobile") {
      for (const [label, value] of tiles) {
        panel.push(rect(px + ip, iy, pw - ip * 2, 68, { rx: 14, fill: C.primary }))
        panel.push(text(px + ip + 16, iy + 24, label, { size: 11.5, weight: 600, fill: C.onPrimaryMuted }))
        panel.push(text(px + ip + 16, iy + 52, value, { size: 26, weight: 700, family: DISPLAY, fill: "#FFFFFF" }))
        iy += 78
      }
      iy += 8
    } else {
      const tw3 = (pw - ip * 2 - 20) / 3
      tiles.forEach(([label, value], i) => {
        const tx = px + ip + i * (tw3 + 10)
        panel.push(rect(tx, iy, tw3, 68, { rx: 14, fill: C.primary }))
        panel.push(text(tx + 14, iy + 24, label, { size: pw > 430 ? 11.5 : 10.5, weight: 600, fill: C.onPrimaryMuted }))
        panel.push(text(tx + 14, iy + 52, value, { size: tw3 > 120 ? 26 : 22, weight: 700, family: DISPLAY, fill: "#FFFFFF" }))
      })
      iy += 68
    }
    const panelH = iy + ip - py
    sec.push(rect(px + 2, py + 10, pw, panelH, { rx: 22, fill: "#0B3A34", opacity: 0.08 }))
    sec.push(rect(px, py, pw, panelH, { rx: 22, fill: C.surface, stroke: C.border }), ...panel)
    const bottom = Math.max(px === pad ? copyBottom : 0, py + panelH)
    cy = bottom + 62
    parts.push(rect(0, y, W, cy - y, { fill: C.tint }), ...sec)
    y = cy
  }

  // ---- customers
  {
    const sec = []
    let cy = y + 62
    sec.push(text(pad, cy, "CUSTOMERS", { size: 11, weight: 700, fill: C.primary, ls: 1.3 }))
    cy += 20
    const title = para(pad, cy + 28, "Built with teams like yours", { size: mode === "mobile" ? 26 : 34, family: DISPLAY, weight: 700, fill: C.ink, maxWidth: cw, lh: 1.18 })
    sec.push(title.svg)
    cy += title.h + 18
    const intro = para(pad, cy + 12, "Three fictional pilot teams show how the product is meant to be used.", { size: mode === "mobile" ? 14.5 : 16, maxWidth: cw, lh: 1.55 })
    sec.push(intro.svg)
    cy += intro.h + 26
    const cols = mode === "mobile" ? 1 : 3
    const gap = 18
    const cardW = Math.floor((cw - gap * (cols - 1)) / cols)
    const cards = cases.cases.map((c) => caseCard(c, cardW, mode))
    if (cols === 1) {
      for (const c of cards) { sec.push(c.render(pad, cy, c.h)); cy += c.h + gap }
    } else {
      const rowH = Math.max(...cards.map((c) => c.h))
      cards.forEach((c, j) => sec.push(c.render(pad + j * (cardW + gap), cy, rowH)))
      cy += rowH + 16
    }
    sec.push(text(pad, cy + 12, cases.disclaimer, { size: 12, fill: C.muted, style: "italic" }))
    cy += 44
    parts.push(rect(0, y, W, cy - y, { fill: C.surface }), ...sec)
    y = cy
  }

  // ---- FAQ
  {
    const sec = []
    const nw = Math.min(cw, 820)
    const nx = Math.round((W - nw) / 2)
    let cy = y + 62
    sec.push(text(nx, cy, "FAQ", { size: 11, weight: 700, fill: C.primary, ls: 1.3 }))
    cy += 20
    const title = para(nx, cy + 28, "Questions, answered", { size: mode === "mobile" ? 26 : 34, family: DISPLAY, weight: 700, fill: C.ink, maxWidth: nw, lh: 1.18 })
    sec.push(title.svg)
    cy += title.h + 18
    const intro = para(nx, cy + 12, "Short answers to the things venue owners ask us first.", { size: mode === "mobile" ? 14.5 : 16, maxWidth: nw, lh: 1.55 })
    sec.push(intro.svg)
    cy += intro.h + 24
    sec.push(line(nx, cy, nx + nw, cy, C.border))
    for (const item of faqs) {
      sec.push(text(nx, cy + 35, item.q, { size: mode === "mobile" ? 14 : 15, weight: 700 }))
      sec.push(chevronPath(nx + nw - 20, cy + 24))
      cy += 58
      sec.push(line(nx, cy, nx + nw, cy, C.border))
    }
    cy += 50
    parts.push(rect(0, y, W, cy - y, { fill: C.bg }), ...sec)
    y = cy
  }

  // ---- demo
  {
    const sec = []
    let cy = y + 62
    sec.push(text(pad, cy, "DEMO", { size: 11, weight: 700, fill: C.eyebrow, ls: 1.3 }))
    cy += 22
    const colW = mode === "desktop" ? Math.floor(cw * 0.4) : cw
    const title = para(pad, cy + 30, "Book a demo", { size: mode === "mobile" ? 26 : 34, family: DISPLAY, weight: 700, fill: "#FFFFFF", maxWidth: colW, lh: 1.18 })
    sec.push(title.svg)
    cy += title.h + 18
    const lead = para(pad, cy + 12, "Tell us a little about your team and we will walk through Shiftline with your own rota. This page stores your request in this browser only — nothing is sent to a server.", { size: mode === "mobile" ? 14.5 : 16, fill: C.onPrimaryMuted, maxWidth: colW, lh: 1.55 })
    sec.push(lead.svg)
    cy += lead.h + 20
    for (const b of ["A 20-minute walkthrough built around your rota", "No card needed to book", "The form below stays in this browser"]) {
      sec.push(text(pad, cy + 12, "✓", { size: 13, weight: 700, fill: C.eyebrow }))
      sec.push(text(pad + 18, cy + 12, b, { size: 13.5, fill: C.onPrimaryMuted }))
      cy += 24
    }
    const copyBottom = cy
    const fw = mode === "desktop" ? Math.min(560, Math.floor(cw * 0.5)) : cw
    const fx = mode === "desktop" ? W - pad - fw : pad
    const fy = mode === "desktop" ? y + 54 : copyBottom + 30
    const fp = 24
    const form = []
    let iy = fy + 28
    const field = (label, value, fieldText, select = false) => {
      form.push(text(fx + fp, iy + 16, label, { size: 13.5, weight: 700 }))
      form.push(rect(fx + fp, iy + 26, fw - fp * 2, 42, { rx: 10, fill: C.surface, stroke: C.borderStrong }))
      form.push(text(fx + fp + 14, iy + 53, fieldText, { size: 13, fill: value ? C.ink : C.muted }))
      if (select) form.push(chevronPath(fx + fw - fp - 30, iy + 44))
      iy += 86
    }
    field("Your name", false, "Your name")
    field("Work email", false, "Work email")
    field("Team size", false, "Choose team size", true)
    form.push(pill(fx + fp, iy + 2, "Request a demo", { w: fw - fp * 2, h: 46, bg: C.primary, color: "#FFFFFF", size: 14 }).svg)
    iy += 62
    form.push(text(fx + fp, iy, "We store this request in your browser only — nothing is sent to a server.", { size: 11.5, fill: C.muted }))
    const formH = iy + 14 - fy
    sec.push(rect(fx + 2, fy + 12, fw, formH, { rx: 22, fill: "#0B3A34", opacity: 0.35 }))
    sec.push(rect(fx, fy, fw, formH, { rx: 22, fill: C.surface }), ...form)
    cy = Math.max(fy + formH, copyBottom) + 62
    parts.push(rect(0, y, W, cy - y, { fill: C.primary }), ...sec)
    y = cy
  }

  // ---- footer
  {
    const sec = []
    let cy = y + 50
    sec.push(logo(pad, cy, 32, true))
    const tag = para(pad, cy + 62, "Calm rotas for independent restaurants, guesthouses and hotels.", { size: 13, maxWidth: mode === "desktop" ? cw * 0.4 : cw, lh: 1.5, fill: C.onDarkMuted })
    sec.push(tag.svg)
    const colX1 = mode === "desktop" ? pad + Math.floor(cw * 0.55) : pad
    const colX2 = mode === "desktop" ? pad + Math.floor(cw * 0.78) : pad + Math.floor(cw * 0.5)
    if (mode === "mobile") cy += tag.h + 18
    else cy = y + 50
    sec.push(text(colX1, cy, "PRODUCT", { size: 10.5, weight: 700, fill: "#FFFFFF", ls: 1 }))
    ;["Features", "Pricing", "ROI calculator"].forEach((l, i) => sec.push(text(colX1, cy + 26 + i * 22, l, { size: 13, fill: C.onDarkMuted })))
    sec.push(text(colX2, cy, "MORE", { size: 10.5, weight: 700, fill: "#FFFFFF", ls: 1 }))
    ;["Customers", "FAQ", "Book a demo"].forEach((l, i) => sec.push(text(colX2, cy + 26 + i * 22, l, { size: 13, fill: C.onDarkMuted })))
    const fineY = Math.max(y + 50 + tag.h + 24, cy + 26 + 3 * 22 + 26)
    sec.push(line(pad, fineY, W - pad, fineY, "rgba(255,255,255,0.18)"))
    const fine = para(pad, fineY + 24, "Shiftline is a fictional product built as a visual-coding exercise. Prices in GBP, excluding VAT. © 2026 Shiftline.", { size: 11.5, fill: C.onDarkMuted, maxWidth: cw, lh: 1.5 })
    sec.push(fine.svg)
    cy = fineY + 24 + fine.h + 26
    parts.push(rect(0, y, W, cy - y, { fill: C.ink }), ...sec)
    y = cy
  }

  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + n(y) + '" viewBox="0 0 ' + W + " " + n(y) + '">' + rect(0, 0, W, y, { fill: C.bg }) + parts.join("") + "</svg>\n"
  return { svg, W, H: n(y) }
}

for (const W of [1440, 820, 390]) {
  const out = build(W)
  const file = path.join(ASSETS, "reference-" + W + ".svg")
  fs.writeFileSync(file, out.svg)
  console.log("wrote " + path.relative(ASSETS, file) + "  " + out.W + "x" + out.H + "  " + out.svg.length + " chars")
}