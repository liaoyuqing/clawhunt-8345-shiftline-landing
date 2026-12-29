# Shiftline reference implementation

Vite 6 + Hyperapp 2 + TypeScript 5. See the package-level `../README.md` for the full task description, commands and expected outputs.

```powershell
npm ci
npm run typecheck
npm test
npm run build
npm run check:lighthouse
npm run check
```

| Script | What it does |
| --- | --- |
| `dev` | Vite dev server; open the local address it prints |
| `build` | `tsc --noEmit && vite build` into `dist/` |
| `preview` | Serve the production build locally |
| `typecheck` | `tsc --noEmit` |
| `test` | Vitest, 38 tests in 4 files |
| `check` | Rebuilds, then runs the 15 conditions in `../rubric/checks.json` with headless Chromium; writes `../evidence/` |
| `check:lighthouse` | Rebuild must exist; measures the preview build with Lighthouse's mobile preset and writes `../evidence/lighthouse-mobile.json` |
| `verify` | typecheck → test → build → check:lighthouse → check |
| `test:log` | Verbose Vitest output |

Notes:

- `src/data.ts` imports `../../assets/*.json` and SVG icons; the shared data lives only in `../assets`.
- Hyperapp 2 requires VNodes as children; `H()` in `src/app.ts` wraps strings with `text()` and flattens nested arrays.
- Effects: `saveDemo` persists to `localStorage` and reports back through actions; `focusElement` waits one animation frame; `menuKeys` is a subscription that traps Tab and handles Escape while the mobile menu is open.
- Checks serve `dist/` through Playwright request interception on a reserved origin, so `npm run check` needs no local server. The Lighthouse script starts `vite preview`, reads the address it prints and stops it afterwards.
