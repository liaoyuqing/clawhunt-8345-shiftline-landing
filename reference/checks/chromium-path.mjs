import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { chromium } from "playwright-core"

function cacheRoots() {
  const roots = []
  const fromEnv = process.env.PLAYWRIGHT_BROWSERS_PATH
  if (fromEnv && fromEnv !== "0") roots.push(fromEnv)
  if (process.platform === "win32") {
    if (process.env.LOCALAPPDATA) roots.push(path.join(process.env.LOCALAPPDATA, "ms-playwright"))
  } else if (process.platform === "darwin") {
    roots.push(path.join(os.homedir(), "Library", "Caches", "ms-playwright"))
  } else {
    roots.push(path.join(os.homedir(), ".cache", "ms-playwright"))
  }
  return roots
}

function candidates(dir) {
  const relative =
    process.platform === "win32"
      ? ["chrome-win64/chrome.exe", "chrome-win/chrome.exe"]
      : process.platform === "darwin"
        ? [
            "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
            "chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium",
          ]
        : ["chrome-linux64/chrome", "chrome-linux/chrome"]
  return relative.map((rel) => path.join(dir, rel))
}

/**
 * Find a Chromium executable:
 * 1. CHROMIUM_PATH when set;
 * 2. the build playwright-core itself expects (after `npx playwright-core install chromium`);
 * 3. any newer/older cached chromium-<revision> build in the Playwright browser cache.
 */
export function resolveChromiumPath() {
  const fromEnv = process.env.CHROMIUM_PATH
  if (fromEnv && fs.existsSync(fromEnv)) return fromEnv
  try {
    const bundled = chromium.executablePath()
    if (bundled && fs.existsSync(bundled)) return bundled
  } catch {
    /* fall through to cached builds */
  }
  for (const root of cacheRoots()) {
    if (!root || !fs.existsSync(root)) continue
    const versions = fs
      .readdirSync(root)
      .filter((name) => /^chromium-\d+$/.test(name))
      .sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]))
    for (const version of versions) {
      for (const exe of candidates(path.join(root, version))) {
        if (fs.existsSync(exe)) return exe
      }
    }
  }
  return chromium.executablePath()
}
