// Exports assets/reference-<W>.svg to assets/reference-<W>.png at their intrinsic size.
// Run: node checks/export-reference-pngs.mjs
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { chromium } from "playwright-core"
import { resolveChromiumPath } from "./chromium-path.mjs"

const REFERENCE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const ASSETS = path.resolve(REFERENCE, "..", "assets")
const browser = await chromium.launch({ executablePath: resolveChromiumPath(), headless: true, args: ["--no-sandbox"] })
try {
  for (const width of [1440, 820, 390]) {
    const svgPath = path.join(ASSETS, "reference-" + width + ".svg")
    const svg = fs.readFileSync(svgPath, "utf8")
    const height = Math.ceil(Number((svg.match(/height="([0-9.]+)"/) || [0, "1000"])[1]))
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
    const page = await context.newPage()
    await page.goto(pathToFileURL(svgPath).href)
    await page.screenshot({ path: path.join(ASSETS, "reference-" + width + ".png") })
    await context.close()
    const png = fs.statSync(path.join(ASSETS, "reference-" + width + ".png"))
    console.log("wrote reference-" + width + ".png  " + width + "x" + height + "  " + png.size + " bytes")
  }
} finally {
  await browser.close()
}
