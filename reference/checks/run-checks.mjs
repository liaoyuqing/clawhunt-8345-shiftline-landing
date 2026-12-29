// Runs rubric/checks.json condition by condition in headless Chromium.
// reference/dist is served through request interception on a reserved origin, so no local server is needed.
// Usage: npm run check   (after npm run build; this script rebuilds first so Q1 is always measured fresh)
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import zlib from "node:zlib"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"
import { resolveChromiumPath } from "./chromium-path.mjs"

const REFERENCE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const PACKAGE_ROOT = path.resolve(REFERENCE, "..")
const DIST = path.join(REFERENCE, "dist")
const EVIDENCE = path.join(PACKAGE_ROOT, "evidence")
const SCREENSHOTS = path.join(EVIDENCE, "screenshots")
const SPEC_PATH = path.join(PACKAGE_ROOT, "rubric", "checks.json")
const ORIGIN = "http://shiftline.test"

const spec = JSON.parse(fs.readFileSync(SPEC_PATH, "utf8"))
const specById = new Map(spec.conditions.map((condition) => [condition.id, condition]))

fs.mkdirSync(EVIDENCE, { recursive: true })
fs.rmSync(SCREENSHOTS, { recursive: true, force: true })
fs.mkdirSync(SCREENSHOTS, { recursive: true })

const logLines = []
const log = (line) => {
  logLines.push(line)
  console.log(line)
}
const results = new Map()
const consoleProblems = []
let browser = null

async function runCheck(id, fn) {
  const meta = specById.get(id)
  const record = {
    id,
    category: meta ? meta.category : "unknown",
    title: meta ? meta.title.zh : id,
    titleEn: meta ? meta.title.en : id,
    status: "pass",
    reason: "",
    details: [],
  }
  const assert = (condition, label, info) => {
    const ok = Boolean(condition)
    record.details.push({ label, ok, info: info === undefined ? "" : String(info) })
    if (!ok && record.status === "pass") {
      record.status = "fail"
      record.reason = label + (info !== undefined && info !== "" ? " | " + info : "")
    }
  }
  try {
    await fn(assert, record)
  } catch (error) {
    record.status = "fail"
    record.reason = "exception: " + (error && error.message ? error.message : String(error))
  }
  results.set(id, record)
  log((record.status === "pass" ? "PASS " : "FAIL ") + id + " [" + record.category + "] " + record.title + (record.status === "fail" ? " :: " + record.reason : ""))
  return record
}

/* --------------------------------------------------------------- build */

function runBuild() {
  const build = spawnSync("npm run build", { cwd: REFERENCE, encoding: "utf8", shell: true })
  const output = (build.stdout || "") + (build.stderr || "")
  fs.writeFileSync(path.join(EVIDENCE, "build.log"), output.trimEnd() + "\n")
  return { status: build.status, output }
}

const buildInfo = runBuild()
log("build: exit=" + buildInfo.status + (fs.existsSync(path.join(DIST, "index.html")) ? ", dist/index.html present" : ", dist/index.html MISSING"))

const chromiumPath = resolveChromiumPath()
log("chromium: " + chromiumPath.split(path.sep).slice(-3).join("/"))
browser = await chromium.launch({
  executablePath: chromiumPath,
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
})

/* ------------------------------------------------- static file handler */

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".ico": "image/x-icon",
}

async function handleRoute(route) {
  let url
  try {
    url = new URL(route.request().url())
  } catch {
    return route.abort()
  }
  if (url.origin !== ORIGIN) return route.abort()
  let pathname = decodeURIComponent(url.pathname)
  if (pathname === "/" || pathname === "") pathname = "/index.html"
  const filePath = path.join(DIST, pathname)
  if (!filePath.startsWith(DIST)) return route.fulfill({ status: 403, body: "Forbidden" })
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return route.fulfill({ status: 404, body: "Not found" })
  return route.fulfill({
    status: 200,
    contentType: MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
    body: fs.readFileSync(filePath),
  })
}

async function openPage(width, height) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  })
  await context.route("**/*", handleRoute)
  const page = await context.newPage()
  const errors = []
  page.on("console", (message) => {
    if (message.type() === "error") errors.push("console.error: " + message.text())
  })
  page.on("pageerror", (error) => errors.push("pageerror: " + error.message))
  page.on("requestfailed", (request) => errors.push("requestfailed: " + request.url()))
  await page.goto(ORIGIN + "/", { waitUntil: "load" })
  await page.locator("h1").waitFor({ state: "visible", timeout: 10000 })
  return {
    context,
    page,
    close: async () => {
      consoleProblems.push(...errors)
      await context.close()
    },
  }
}

const shot = (page, name, options = {}) => page.screenshot({ path: path.join(SCREENSHOTS, name), ...options })

async function sectionShot(page, selector, name) {
  await page.locator(selector).first().scrollIntoViewIfNeeded()
  await page.waitForTimeout(120)
  await shot(page, name)
}

const textOf = async (page, testId) =>
  ((await page.locator('[data-testid="' + testId + '"]').first().textContent()) || "").trim()

const waitText = (page, testId, expected) =>
  page.waitForFunction(
    ({ id, exp }) => {
      const el = document.querySelector('[data-testid="' + id + '"]')
      return Boolean(el) && (el.textContent || "").trim() === exp
    },
    { id: testId, exp: expected },
    { timeout: 5000 },
  )

const waitAttr = (page, selector, attr, expected) =>
  page.waitForFunction(
    ({ selector, attr, expected }) => {
      const el = document.querySelector(selector)
      return Boolean(el) && el.getAttribute(attr) === expected
    },
    { selector, attr, expected },
    { timeout: 5000 },
  )

const setRange = (page, testId, value) =>
  page.locator('[data-testid="' + testId + '"]').evaluate((el, next) => {
    el.value = next
    el.dispatchEvent(new Event("input", { bubbles: true }))
    el.dispatchEvent(new Event("change", { bubbles: true }))
  }, value)

/* --------------------------------------------- in-page audit functions */

const contrastAudit = () => {
  const parse = (value) => {
    const match = /rgba?\(([^)]+)\)/.exec(value || "")
    if (!match) return null
    const parts = match[1].split(",").map((part) => parseFloat(part.trim()))
    if (parts.length < 3 || parts.some((v) => Number.isNaN(v))) return null
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 }
  }
  const channel = (v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  const lum = (c) => 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b)
  const blend = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  })
  const ratio = (a, b) => {
    const l1 = lum(a)
    const l2 = lum(b)
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
  }
  const bgOf = (el) => {
    const layers = []
    let node = el
    while (node && node.nodeType === 1) {
      const c = parse(getComputedStyle(node).backgroundColor)
      if (c && c.a > 0) {
        layers.push(c)
        if (c.a >= 0.999) break
      }
      node = node.parentElement
    }
    let base = { r: 255, g: 255, b: 255, a: 1 }
    const last = layers[layers.length - 1]
    if (!last || last.a < 0.999) {
      const bodyBg = parse(getComputedStyle(document.body).backgroundColor)
      base = bodyBg && bodyBg.a > 0.999 ? bodyBg : { r: 255, g: 255, b: 255, a: 1 }
    } else {
      base = layers.pop()
    }
    while (layers.length) base = blend(layers.pop(), base)
    return base
  }
  const entries = []
  for (const el of document.querySelectorAll("body *")) {
    const hasText = Array.from(el.childNodes).some((node) => node.nodeType === 3 && node.textContent.trim().length > 0)
    if (!hasText) continue
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) continue
    const style = getComputedStyle(el)
    if (style.visibility === "hidden" || style.display === "none" || parseFloat(style.opacity) === 0) continue
    const fg = parse(style.color)
    if (!fg) continue
    const bg = bgOf(el)
    const blended = blend(fg, bg)
    const fontSize = parseFloat(style.fontSize)
    const weight = parseInt(style.fontWeight, 10) || 400
    entries.push({
      ratio: Number(ratio(blended, bg).toFixed(2)),
      fontSize,
      weight,
      largeText: fontSize >= 24 || (fontSize >= 18.66 && weight >= 700),
      text: (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 48),
      element: el.tagName.toLowerCase() + (typeof el.className === "string" && el.className ? "." + el.className.split(" ").join(".") : ""),
    })
  }
  entries.sort((a, b) => a.ratio - b.ratio)
  const failures = entries.filter((entry) => entry.ratio < 4.5)
  return {
    count: entries.length,
    minRatio: entries.length ? entries[0].ratio : 0,
    below45: failures.length,
    failures: failures.slice(0, 8),
    lowest: entries.slice(0, 5),
  }
}

const headingAudit = () => {
  const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).map((el) => ({
    level: Number(el.tagName[1]),
    text: (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60),
  }))
  const skips = []
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level > headings[i - 1].level + 1) skips.push({ from: headings[i - 1], to: headings[i] })
  }
  return {
    headings,
    skips,
    h1Count: headings.filter((heading) => heading.level === 1).length,
    emptyHeadings: headings.filter((heading) => !heading.text).length,
  }
}

const focusAudit = () => {
  const el = document.activeElement
  if (!el || el === document.body) return null
  const parse = (value) => {
    const match = /rgba?\(([^)]+)\)/.exec(value || "")
    if (!match) return null
    const parts = match[1].split(",").map((part) => parseFloat(part.trim()))
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 }
  }
  const channel = (v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  const lum = (c) => 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b)
  const ratio = (a, b) => {
    const l1 = lum(a)
    const l2 = lum(b)
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
  }
  const opaqueBg = (start) => {
    let node = start
    while (node && node.nodeType === 1) {
      const c = parse(getComputedStyle(node).backgroundColor)
      if (c && c.a >= 0.999) return c
      node = node.parentElement
    }
    const bodyBg = parse(getComputedStyle(document.body).backgroundColor)
    return bodyBg && bodyBg.a >= 0.999 ? bodyBg : { r: 255, g: 255, b: 255, a: 1 }
  }
  const style = getComputedStyle(el)
  const outline = parse(style.outlineColor)
  const outerBg = opaqueBg(el.parentElement)
  return {
    tag: el.tagName.toLowerCase(),
    id: el.id,
    text: (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 32),
    outlineStyle: style.outlineStyle,
    outlineWidth: style.outlineWidth,
    outlineColor: style.outlineColor,
    contrast: outline ? Number(ratio(outline, outerBg).toFixed(2)) : 0,
  }
}

/* -------------------------------------------------------- visual checks */

await runCheck("V1", async (assert) => {
  for (const width of specById.get("V1").assertions[0].viewports) {
    const height = width === 390 ? 844 : width === 820 ? 1180 : 900
    const { page, close } = await openPage(width, height)
    try {
      await shot(page, "home-" + width + ".png", { fullPage: true })
      const info = await page.evaluate(() => {
        const vw = window.innerWidth
        const offenders = []
        for (const el of document.querySelectorAll("body *")) {
          const rect = el.getBoundingClientRect()
          if (rect.width <= 0 || rect.height <= 0) continue
          const style = getComputedStyle(el)
          if (style.visibility === "hidden" || style.display === "none") continue
          if (rect.right > vw + 1) {
            offenders.push({
              tag: el.tagName.toLowerCase(),
              cls: typeof el.className === "string" ? el.className : "",
              right: Math.round(rect.right),
              width: Math.round(rect.width),
            })
          }
        }
        return {
          vw,
          docScroll: document.documentElement.scrollWidth,
          bodyScroll: document.body.scrollWidth,
          offenders: offenders.slice(0, 8),
          offenderCount: offenders.length,
        }
      })
      assert(info.docScroll <= info.vw, "document scrollWidth " + info.docScroll + " <= innerWidth " + info.vw + " at " + width + "px")
      assert(info.bodyScroll <= info.vw, "body scrollWidth " + info.bodyScroll + " <= innerWidth " + info.vw + " at " + width + "px")
      assert(info.offenderCount === 0, "no visible element extends past the right edge at " + width + "px", info.offenderCount ? JSON.stringify(info.offenders) : "")
    } finally {
      await close()
    }
  }
})

await runCheck("V2", async (assert) => {
  for (const width of specById.get("V2").assertions[0].viewports) {
    const { page, close } = await openPage(width, width === 390 ? 844 : 900)
    try {
      await page.locator('[data-testid="faq-button-device"]').click()
      await waitAttr(page, '[data-testid="faq-button-device"]', "aria-expanded", "true")
      const info = await page.evaluate(contrastAudit)
      assert(info.count > 25, "contrast audit sampled a meaningful number of text elements at " + width + "px", "sampled " + info.count)
      assert(info.minRatio >= 4.5, "lowest text contrast at " + width + "px is >= 4.5:1 (min " + info.minRatio + ")", info.lowest ? JSON.stringify(info.lowest) : "")
      assert(info.below45 === 0, "no text element below 4.5:1 at " + width + "px", info.failures ? JSON.stringify(info.failures) : "")
      specById.get("V2").details = info
    } finally {
      await close()
    }
  }
})

await runCheck("V3", async (assert) => {
  const { page, close } = await openPage(1440, 900)
  try {
    const info = await page.evaluate(headingAudit)
    assert(info.h1Count === 1, "exactly one h1 on the page", "h1 count " + info.h1Count)
    assert(info.skips.length === 0, "heading levels never skip downward", JSON.stringify(info.skips))
    assert(info.emptyHeadings === 0, "no empty headings", String(info.emptyHeadings))
    assert(info.headings.length >= 12, "page uses a real heading outline", "headings " + info.headings.length)
    assert(info.headings.map((heading) => heading.level).join(",") === "1,2,3,3,3,3,2,3,3,3,3,2,2,2,3,3,3,3,3,2,2,2", "heading outline matches the reference", info.headings.map((heading) => heading.level).join(","))
  } finally {
    await close()
  }
})

await runCheck("V4", async (assert) => {
  const config = specById.get("V4").assertions[0]
  const { page, close } = await openPage(config.viewport, 844)
  try {
    const info = await page.evaluate(({ selectors, minFont }) => {
      const vw = window.innerWidth
      const problems = []
      let visibleCount = 0
      for (const selector of selectors) {
        const nodes = Array.from(document.querySelectorAll(selector))
        if (nodes.length === 0) problems.push(selector + ": no elements")
        for (const el of nodes) {
          const rect = el.getBoundingClientRect()
          const style = getComputedStyle(el)
          if (rect.width === 0 || rect.height === 0 || style.visibility === "hidden") {
            problems.push(selector + ": not visible")
            continue
          }
          visibleCount += 1
          if (rect.left < -1 || rect.right > vw + 1) {
            problems.push(selector + ": outside viewport (" + Math.round(rect.left) + ".." + Math.round(rect.right) + ")")
          }
          if (el.scrollWidth > el.clientWidth + 1) {
            problems.push(selector + ": clipped (" + el.scrollWidth + " > " + el.clientWidth + ")")
          }
          const min = minFont[selector] || 0
          if (min && parseFloat(style.fontSize) < min) {
            problems.push(selector + ": font-size " + style.fontSize + " < " + min + "px")
          }
        }
      }
      return { problems, visibleCount, vw }
    }, { selectors: config.selectors, minFont: config.minFontPx })
    assert(info.problems.length === 0, "pricing cards and ROI results fit 390px with no clipping", JSON.stringify(info.problems))
    assert(info.visibleCount >= 11, "all expected pricing and ROI elements were measured", "visible " + info.visibleCount)
    await sectionShot(page, "#pricing", "pricing-390.png")
    await sectionShot(page, "#roi", "roi-390.png")
  } finally {
    await close()
  }
})

await runCheck("V5", async (assert) => {
  const desktop = await openPage(1440, 900)
  try {
    const stops = []
    for (let i = 0; i < 14; i++) {
      await desktop.page.keyboard.press("Tab")
      const info = await desktop.page.evaluate(focusAudit)
      if (!info) {
        stops.push({ tag: "none", ok: false })
        continue
      }
      const ok = info.outlineStyle === "solid" && parseFloat(info.outlineWidth) >= 2 && info.contrast >= 3
      stops.push({ ...info, ok })
      assert(ok, "Tab stop " + (i + 1) + " has a visible focus ring", JSON.stringify(info))
    }
    assert(stops.filter((stop) => stop.ok).length === 14, "all 14 desktop Tab stops show a visible ring", String(stops.filter((stop) => stop.ok).length))
  } finally {
    await desktop.close()
  }

  const mobile = await openPage(390, 844)
  try {
    const { page } = mobile
    await page.locator('[data-testid="menu-toggle"]').click()
    await waitAttr(page, '[data-testid="menu-toggle"]', "aria-expanded", "true")
    assert(await page.locator("#primary-nav").isVisible(), "mobile menu panel is visible after opening")
    await shot(page, "mobile-menu-390.png")
    await page.locator('[data-testid="menu-toggle"]').focus()
    await page.keyboard.press("Shift+Tab")
    const wrappedBack = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute("href"))
    assert(wrappedBack === "#demo", "Shift+Tab on the toggle wraps to the last menu link", String(wrappedBack))
    await page.keyboard.press("Tab")
    const wrappedForward = await page.evaluate(() => document.activeElement && document.activeElement.id)
    assert(wrappedForward === "menu-toggle", "Tab on the last menu link wraps back to the toggle", String(wrappedForward))
    let inside = true
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab")
      const isInside = await page.evaluate(() => {
        const el = document.activeElement
        if (!el) return false
        if (el.id === "menu-toggle") return true
        const nav = document.getElementById("primary-nav")
        return Boolean(nav && nav.contains(el))
      })
      if (!isInside) inside = false
    }
    assert(inside, "8 further Tab presses stay inside the open menu")
    await page.keyboard.press("Escape")
    await waitAttr(page, '[data-testid="menu-toggle"]', "aria-expanded", "false")
    const afterEsc = await page.evaluate(() => ({
      id: document.activeElement ? document.activeElement.id : "",
      expanded: document.getElementById("menu-toggle").getAttribute("aria-expanded"),
      navVisible: document.getElementById("primary-nav").offsetParent !== null,
    }))
    assert(afterEsc.id === "menu-toggle", "Escape returns focus to the menu toggle", JSON.stringify(afterEsc))
    assert(afterEsc.expanded === "false" && afterEsc.navVisible === false, "Escape closes the menu and hides the panel", JSON.stringify(afterEsc))
  } finally {
    await mobile.close()
  }
})

/* ---------------------------------------------------- functional checks */

await runCheck("F1", async (assert) => {
  const { page, close } = await openPage(1440, 900)
  try {
    assert((await page.locator('[data-testid="billing-monthly"]').getAttribute("aria-pressed")) === "true", "Monthly is aria-pressed=true by default")
    assert((await page.locator('[data-testid="billing-annual"]').getAttribute("aria-pressed")) === "false", "Annual is aria-pressed=false by default")
    for (const [plan, expected] of Object.entries({ starter: "£24", team: "£60", venue: "£120" })) {
      assert((await textOf(page, "plan-price-" + plan)) === expected, "monthly price for " + plan + " is " + expected, await textOf(page, "plan-price-" + plan))
      assert((await textOf(page, "plan-note-" + plan)) === "Billed monthly", "monthly billing note for " + plan, await textOf(page, "plan-note-" + plan))
    }
    assert((await page.locator('[data-testid^="plan-card-"]').count()) === 3, "exactly three plan cards")
    assert((await page.locator('[data-testid="plan-card-team"]').getAttribute("class")).includes("is-featured"), "Team is the highlighted plan")
  } finally {
    await close()
  }
})

await runCheck("F2", async (assert) => {
  const { page, close } = await openPage(1440, 900)
  try {
    await page.locator('[data-testid="billing-annual"]').click()
    await waitText(page, "plan-price-starter", "£20")
    for (const [plan, expected] of Object.entries({ starter: "£20", team: "£50", venue: "£100" })) {
      assert((await textOf(page, "plan-price-" + plan)) === expected, "annual price per month for " + plan + " is " + expected, await textOf(page, "plan-price-" + plan))
    }
    for (const [plan, expected] of Object.entries({
      starter: "£240 billed once a year",
      team: "£600 billed once a year",
      venue: "£1,200 billed once a year",
    })) {
      assert((await textOf(page, "plan-note-" + plan)) === expected, "annual note for " + plan + " is " + expected, await textOf(page, "plan-note-" + plan))
    }
    assert((await page.locator('[data-testid="billing-annual"]').getAttribute("aria-pressed")) === "true", "Annual is aria-pressed=true after switching")
    assert((await page.locator('[data-testid="billing-monthly"]').getAttribute("aria-pressed")) === "false", "Monthly is aria-pressed=false after switching")
    await sectionShot(page, "#pricing", "pricing-annual-1440.png")
    await page.locator('[data-testid="billing-monthly"]').click()
    await waitText(page, "plan-price-starter", "£24")
    assert((await textOf(page, "plan-price-team")) === "£60" && (await textOf(page, "plan-price-venue")) === "£120", "switching back restores monthly prices")
    assert((await textOf(page, "plan-note-starter")) === "Billed monthly", "switching back restores the monthly note")
  } finally {
    await close()
  }
})

await runCheck("F3", async (assert) => {
  const { page, close } = await openPage(1440, 900)
  try {
    assert((await page.locator('[data-testid="roi-staff"]').inputValue()) === "20", "staff slider starts at 20")
    assert((await page.locator('[data-testid="roi-wage"]').inputValue()) === "15", "wage slider starts at 15")
    assert((await page.locator('[data-testid="roi-plan"]').inputValue()) === "team", "plan select starts at Team")
    assert((await textOf(page, "roi-staff-value")) === "20" && (await textOf(page, "roi-wage-value")) === "£15", "slider readouts match the initial values")
    for (const [id, expected] of Object.entries({ "roi-monthly-saved": "£1,800", "roi-monthly-net": "£1,740", "roi-annual-net": "£20,880" })) {
      assert((await textOf(page, id)) === expected, "default ROI " + id + " is " + expected, await textOf(page, id))
    }
    await sectionShot(page, "#roi", "roi-default-1440.png")

    await setRange(page, "roi-staff", "5")
    await setRange(page, "roi-wage", "12")
    await page.locator('[data-testid="roi-plan"]').selectOption("starter")
    await waitText(page, "roi-monthly-saved", "£360")
    assert((await textOf(page, "roi-staff-value")) === "5" && (await textOf(page, "roi-wage-value")) === "£12", "slider readouts follow the new values")
    for (const [id, expected] of Object.entries({ "roi-monthly-saved": "£360", "roi-monthly-net": "£336", "roi-annual-net": "£4,032" })) {
      assert((await textOf(page, id)) === expected, "5 staff £12 Starter " + id + " is " + expected, await textOf(page, id))
    }
    await sectionShot(page, "#roi", "roi-custom-1440.png")

    await setRange(page, "roi-staff", "20")
    await setRange(page, "roi-wage", "15")
    await page.locator('[data-testid="roi-plan"]').selectOption("team")
    await page.locator('[data-testid="billing-annual"]').click()
    await waitText(page, "roi-monthly-net", "£1,750")
    assert((await textOf(page, "roi-monthly-saved")) === "£1,800" && (await textOf(page, "roi-annual-net")) === "£21,000", "annual billing uses the annual monthly price (£50) in the net saving")
    await page.locator('[data-testid="billing-monthly"]').click()
    await waitText(page, "roi-monthly-net", "£1,740")
    assert((await textOf(page, "roi-annual-net")) === "£20,880", "monthly billing restores the £20,880 annual net")
  } finally {
    await close()
  }
})

await runCheck("F4", async (assert) => {
  const { page, close } = await openPage(1440, 900)
  try {
    const buttons = page.locator('[data-testid^="faq-button-"]')
    assert((await buttons.count()) === 5, "there are exactly five FAQ buttons", String(await buttons.count()))
    const ids = await buttons.evaluateAll((elements) => elements.map((el) => el.id.replace("faq-button-", "")))
    for (const id of ids) {
      const button = page.locator('[data-testid="faq-button-' + id + '"]')
      assert((await button.getAttribute("aria-expanded")) === "false", "FAQ " + id + " starts closed")
      assert((await page.locator("#faq-panel-" + id).isVisible()) === false, "FAQ " + id + " panel starts hidden")
      assert((await button.getAttribute("aria-controls")) === "faq-panel-" + id, "FAQ " + id + " aria-controls points to its panel")
    }
    await page.locator('[data-testid="faq-button-' + ids[0] + '"]').click()
    await waitAttr(page, '[data-testid="faq-button-' + ids[0] + '"]', "aria-expanded", "true")
    assert(await page.locator("#faq-panel-" + ids[0]).isVisible(), "first FAQ answer becomes visible")
    assert(((await page.locator("#faq-panel-" + ids[0]).textContent()) || "").length > 40, "first FAQ answer has content")
    for (const id of ids.slice(1)) {
      assert((await page.locator('[data-testid="faq-button-' + id + '"]').getAttribute("aria-expanded")) === "false", "FAQ " + id + " stays closed while the first is open")
    }
    await sectionShot(page, "#faq", "faq-open-1440.png")
    await page.locator('[data-testid="faq-button-' + ids[1] + '"]').click()
    await waitAttr(page, '[data-testid="faq-button-' + ids[1] + '"]', "aria-expanded", "true")
    assert((await page.locator('[data-testid="faq-button-' + ids[0] + '"]').getAttribute("aria-expanded")) === "false", "opening the second FAQ closes the first")
    assert((await page.locator("#faq-panel-" + ids[0]).isVisible()) === false, "first FAQ panel hides when the second opens")
    assert(await page.locator("#faq-panel-" + ids[1]).isVisible(), "second FAQ panel is visible")
    await page.locator('[data-testid="faq-button-' + ids[1] + '"]').click()
    await waitAttr(page, '[data-testid="faq-button-' + ids[1] + '"]', "aria-expanded", "false")
    assert((await page.locator("#faq-panel-" + ids[1]).isVisible()) === false, "clicking an open FAQ closes it")
  } finally {
    await close()
  }
})

await runCheck("F5", async (assert) => {
  const { page, close } = await openPage(1440, 900)
  try {
    const submit = page.locator('[data-testid="demo-submit"]')
    await submit.click()
    await page.locator('[data-testid="error-name"]').waitFor({ state: "visible", timeout: 5000 })
    assert((await textOf(page, "error-name")) === "Enter your name.", "empty name error is shown", await textOf(page, "error-name"))
    assert((await textOf(page, "error-email")) === "Enter your work email.", "empty email error is shown", await textOf(page, "error-email"))
    assert((await textOf(page, "error-teamSize")) === "Choose your team size.", "missing team-size error is shown", await textOf(page, "error-teamSize"))
    const fieldTestIds = { name: "demo-name", email: "demo-email", teamSize: "demo-team-size" }
    for (const [field, testId] of Object.entries(fieldTestIds)) {
      assert((await page.locator('[data-testid="' + testId + '"]').getAttribute("aria-invalid")) === "true", field + " is aria-invalid=true after an empty submit")
    }
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "demo-name", null, { timeout: 4000 }).catch(() => {})
    assert((await page.evaluate(() => (document.activeElement ? document.activeElement.id : ""))) === "demo-name", "empty submit moves focus to the name field")
    await shot(page, "demo-errors-1440.png")

    await page.locator('[data-testid="demo-name"]').fill("Maya Patel")
    await page.locator('[data-testid="demo-email"]').fill("not-an-email")
    await page.locator('[data-testid="demo-team-size"]').selectOption("11-30")
    await submit.click()
    await waitText(page, "error-email", "Enter an email like sam@yourvenue.co.uk.")
    assert((await page.locator('[data-testid="error-name"]').count()) === 0, "name error disappears once the name is valid")
    assert((await page.locator('[data-testid="error-teamSize"]').count()) === 0, "team-size error disappears once a size is chosen")
    assert((await page.locator('[data-testid="demo-email"]').getAttribute("aria-invalid")) === "true", "email is aria-invalid=true for a malformed address")
    assert((await page.locator('[data-testid="demo-email"]').getAttribute("aria-describedby")) === "demo-email-error", "email is described by its error message")
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "demo-email", null, { timeout: 4000 }).catch(() => {})
    assert((await page.evaluate(() => (document.activeElement ? document.activeElement.id : ""))) === "demo-email", "malformed email moves focus to the email field")
    assert((await page.locator('[data-testid="demo-success"]').count()) === 0, "no success panel while the email is invalid")

    await page.locator('[data-testid="demo-email"]').fill("maya@copperkettle.example")
    await submit.click()
    await page.locator('[data-testid="demo-success"]').waitFor({ state: "visible", timeout: 5000 })
    assert((await textOf(page, "demo-success-id")) === "SL-2026-0001", "first reference is SL-2026-0001", await textOf(page, "demo-success-id"))
    assert((await textOf(page, "demo-success-id")).match(new RegExp(specById.get("F5").assertions[0].idPattern)) !== null, "reference matches SL-2026-NNNN")
    const stored = await page.evaluate(() => localStorage.getItem("shiftline-demo"))
    const parsed = stored ? JSON.parse(stored) : null
    assert(Array.isArray(parsed) && parsed.length === 1, "localStorage shiftline-demo holds one record", stored || "null")
    assert(
      parsed && parsed[0] && parsed[0].id === "SL-2026-0001" && parsed[0].name === "Maya Patel" && parsed[0].email === "maya@copperkettle.example" && parsed[0].teamSize === "11-30" && typeof parsed[0].submittedAt === "string",
      "stored record has id, trimmed name, email, teamSize and submittedAt",
      JSON.stringify(parsed),
    )
    const cleared =
      (await page.locator('[data-testid="demo-name"]').inputValue()) === "" &&
      (await page.locator('[data-testid="demo-email"]').inputValue()) === "" &&
      (await page.locator('[data-testid="demo-team-size"]').inputValue()) === ""
    assert(cleared, "form fields are cleared after a valid submit")
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "demo-success", null, { timeout: 4000 }).catch(() => {})
    assert((await page.evaluate(() => (document.activeElement ? document.activeElement.id : ""))) === "demo-success", "focus lands on the success panel")
    await shot(page, "demo-success-1440.png")

    await page.locator('[data-testid="demo-reset"]').click()
    await page.locator('[data-testid="demo-success"]').waitFor({ state: "hidden", timeout: 4000 })
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "demo-name", null, { timeout: 4000 }).catch(() => {})
    assert((await page.evaluate(() => (document.activeElement ? document.activeElement.id : ""))) === "demo-name", "Send another request focuses the name field")

    await page.locator('[data-testid="demo-name"]').fill("Sam Okafor")
    await page.locator('[data-testid="demo-email"]').fill("sam@rowanrye.example")
    await page.locator('[data-testid="demo-team-size"]').selectOption("31+")
    await submit.click()
    await page.locator('[data-testid="demo-success"]').waitFor({ state: "visible", timeout: 5000 })
    assert((await textOf(page, "demo-success-id")) === "SL-2026-0002", "second reference is SL-2026-0002", await textOf(page, "demo-success-id"))

    await page.reload({ waitUntil: "load" })
    await page.locator("h1").waitFor({ state: "visible", timeout: 10000 })
    assert((await page.locator('[data-testid="demo-success"]').count()) === 0, "the success panel is gone after a reload")
    await page.locator('[data-testid="demo-name"]').fill("Elin Morgan")
    await page.locator('[data-testid="demo-email"]').fill("elin@harbourhouse.example")
    await page.locator('[data-testid="demo-team-size"]').selectOption("1-10")
    await page.locator('[data-testid="demo-submit"]').click()
    await page.locator('[data-testid="demo-success"]').waitFor({ state: "visible", timeout: 5000 })
    assert((await textOf(page, "demo-success-id")) === "SL-2026-0003", "after a reload the reference continues at SL-2026-0003", await textOf(page, "demo-success-id"))
    const storedAgain = await page.evaluate(() => localStorage.getItem("shiftline-demo"))
    const parsedAgain = storedAgain ? JSON.parse(storedAgain) : null
    assert(Array.isArray(parsedAgain) && parsedAgain.length === 3, "localStorage holds three records after the reload", storedAgain || "null")
  } finally {
    await close()
  }
})

/* -------------------------------------------------- quantitative checks */

await runCheck("Q1", async (assert) => {
  assert(buildInfo.status === 0, "npm run build exit code is 0", "exit " + buildInfo.status + " :: " + buildInfo.output.slice(-300))
  assert(buildInfo.output.includes("tsc --noEmit"), "build ran tsc --noEmit")
  assert(buildInfo.output.includes("vite build"), "build ran vite build")
  assert(/built in [0-9.]+m?s/.test(buildInfo.output), "vite reported a finished build")
  assert(fs.existsSync(path.join(DIST, "index.html")), "dist/index.html exists")
  const assets = fs.existsSync(path.join(DIST, "assets")) ? fs.readdirSync(path.join(DIST, "assets")) : []
  assert(assets.some((file) => file.endsWith(".js")), "at least one dist/assets/*.js exists", assets.join(", "))
  assert(assets.some((file) => file.endsWith(".css")), "at least one dist/assets/*.css exists", assets.join(", "))
})

await runCheck("Q5", async (assert) => {
  const { page, close } = await openPage(1440, 900)
  try {
    const table = await page.evaluate(() => {
      const table = document.querySelector('table[data-testid="comparison-table"]')
      if (!table) return null
      return {
        headers: Array.from(table.querySelectorAll("thead th")).map((cell) => (cell.textContent || "").trim()),
        rows: Array.from(table.querySelectorAll("tbody tr")).map((row) => Array.from(row.querySelectorAll("td")).map((cell) => (cell.textContent || "").trim())),
        tbodyRowCount: table.querySelectorAll("tbody tr").length,
      }
    })
    assert(table !== null, "comparison table exists")
    assert(table && JSON.stringify(table.headers) === JSON.stringify(["Feature", "Starter", "Team", "Venue"]), "table headers are Feature / Starter / Team / Venue", table ? JSON.stringify(table.headers) : "")
    assert(table && table.tbodyRowCount === 6, "comparison table has exactly 6 body rows", table ? String(table.tbodyRowCount) : "")
    assert(table && table.rows.length === 6 && table.rows.every((row) => row.length === 3), "each of the 6 rows has exactly 3 plan cells", table ? JSON.stringify(table.rows) : "")
    const cells = table ? table.rows.flat() : []
    assert(cells.length === 18 && cells.every((cell) => cell === "✓" || cell === "—"), "every plan cell is exactly ✓ or —", JSON.stringify(cells))
    assert(cells.includes("✓") && cells.includes("—"), "table shows both included and excluded marks")
  } finally {
    await close()
  }
  const conditions = spec.conditions
  assert(conditions.length === 15, "checks.json defines exactly 15 conditions", String(conditions.length))
  const counts = conditions.reduce((acc, condition) => {
    acc[condition.category] = (acc[condition.category] || 0) + 1
    return acc
  }, {})
  assert(counts.visual === 5 && counts.functional === 5 && counts.quantitative === 5, "checks.json has 5 visual, 5 functional and 5 quantitative conditions", JSON.stringify(counts))
  assert(new Set(conditions.map((condition) => condition.id)).size === 15, "condition ids are unique")
  const required = ["id", "category", "type", "title", "assertions", "evidence"]
  const incomplete = conditions.filter((condition) => required.some((field) => !condition[field]) || condition.type !== "yes_no")
  assert(incomplete.length === 0, "every condition has id/category/type/title/assertions/evidence and type yes_no", incomplete.map((condition) => condition.id).join(", "))
  assert(spec.scoring && spec.scoring.total === 15, "checks.json declares a 15-point yes/no scoring rule")
})

await runCheck("Q2", async (assert) => {
  assert(consoleProblems.length === 0, "zero console errors, page errors and failed requests across all flows", consoleProblems.slice(0, 6).join(" || "))
  assert(consoleProblems.filter((item) => item.startsWith("console.error")).length === 0, "zero console.error messages")
  assert(consoleProblems.filter((item) => item.startsWith("pageerror")).length === 0, "zero uncaught page errors")
  assert(consoleProblems.filter((item) => item.startsWith("requestfailed")).length === 0, "zero failed requests")
})

await runCheck("Q3", async (assert) => {
  const reportPath = path.join(PACKAGE_ROOT, "evidence", "lighthouse-mobile.json")
  assert(fs.existsSync(reportPath), "evidence/lighthouse-mobile.json exists (run npm run check:lighthouse)")
  if (!fs.existsSync(reportPath)) return
  const report = JSON.parse(fs.readFileSync(reportPath, "utf8"))
  const config = specById.get("Q3").assertions[0]
  assert(report.tool === "lighthouse", "report was produced by Lighthouse")
  assert(report.formFactor === "mobile", "report used the mobile form factor", String(report.formFactor))
  assert(Array.isArray(report.attempts) && report.attempts.length >= 1 && report.attempts.length <= 3, "attempts[] records between one and three Lighthouse runs", String(report.attempts && report.attempts.length))
  assert(report.chosenAttempt >= 1 && report.chosenAttempt <= report.attempts.length, "chosenAttempt points at a recorded attempt", String(report.chosenAttempt))
  assert(report.metrics.performanceScore >= config.minPerformanceScore, "performance score >= " + config.minPerformanceScore, String(report.metrics.performanceScore))
  assert(report.metrics.cumulativeLayoutShift < config.maxCls, "CLS < " + config.maxCls, String(report.metrics.cumulativeLayoutShift))
  assert(report.metrics.largestContentfulPaintMs < config.maxLcpMs, "LCP < " + config.maxLcpMs + " ms", String(report.metrics.largestContentfulPaintMs))
  assert(report.results && report.results.pass === true, "recorded results.pass is true")
})

await runCheck("Q4", async (assert) => {
  const config = specById.get("Q4").assertions[0]
  const html = fs.readFileSync(path.join(DIST, "index.html"), "utf8")
  const refs = []
  for (const match of html.matchAll(/<script[^>]*type="module"[^>]*src="([^"]+)"/g)) refs.push(match[1])
  for (const match of html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g)) refs.push(match[1])
  const scripts = Array.from(new Set(refs)).filter((ref) => ref.endsWith(".js"))
  assert(scripts.length >= 1, "dist/index.html references at least one module script", html.slice(0, 400))
  let totalGzip = 0
  const files = []
  const contents = []
  for (const ref of scripts) {
    const relative = ref.replace(/^\.?\//, "")
    const file = path.join(DIST, relative)
    assert(fs.existsSync(file), "referenced JS exists: " + relative)
    if (!fs.existsSync(file)) continue
    const raw = fs.readFileSync(file)
    const gzipBytes = zlib.gzipSync(raw).length
    totalGzip += gzipBytes
    files.push({ file: relative, rawBytes: raw.length, gzipBytes })
    contents.push(raw.toString("utf8"))
  }
  assert(totalGzip > 0 && totalGzip <= config.maxGzipBytes, "first-screen JS gzip " + totalGzip + " bytes <= " + config.maxGzipBytes, JSON.stringify(files))
  const bundle = contents.join("\n")
  const hits = []
  for (const [runtime, pattern] of Object.entries(config.forbiddenPatterns)) {
    if (new RegExp(pattern, "i").test(bundle)) hits.push(runtime)
  }
  assert(hits.length === 0, "no forbidden UI runtime signature in the first-screen JS", hits.join(", "))
  assert(config.forbiddenRuntimes.length === 14, "checks.json lists all 14 forbidden runtimes")
})

/* -------------------------------------------------------------- summary */

const ordered = spec.conditions.map((condition) => results.get(condition.id)).filter(Boolean)
const failed = ordered.filter((record) => record.status === "fail")
log("")
log("SUMMARY: " + (ordered.length - failed.length) + "/" + ordered.length + " conditions passed; failed: " + (failed.map((record) => record.id).join(", ") || "none"))
const payload = {
  task: spec.task,
  schemaVersion: spec.schemaVersion,
  generatedAt: new Date().toISOString(),
  node: process.version,
  browser: path.basename(chromiumPath),
  summary: {
    total: ordered.length,
    passed: ordered.length - failed.length,
    failed: failed.length,
    failedIds: failed.map((record) => record.id),
  },
  checks: ordered,
}
fs.writeFileSync(path.join(EVIDENCE, "checks-results.json"), JSON.stringify(payload, null, 2) + "\n")
fs.writeFileSync(path.join(EVIDENCE, "check-log.txt"), logLines.join("\n") + "\n")

if (browser) await browser.close()
process.exitCode = failed.length > 0 ? 1 : 0
