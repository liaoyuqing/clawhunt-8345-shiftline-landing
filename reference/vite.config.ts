import { defineConfig } from "vitest/config"

export default defineConfig({
  server: {
    fs: {
      // The page reads its data and icons from ../assets, one level above this project.
      allow: [".."],
    },
  },
  build: {
    target: "es2020",
    cssCodeSplit: false,
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
})
