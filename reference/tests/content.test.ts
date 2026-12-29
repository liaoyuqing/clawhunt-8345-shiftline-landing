import { describe, expect, it } from "vitest"
import { cases, casesDisclaimer, comparison, faqs, features, featuresIntro, featuresTitle, plans } from "../src/data"

describe("task assets", () => {
  it("ships three plans with the agreed prices", () => {
    expect(plans.map((plan) => [plan.id, plan.monthly, plan.annualPerMonth, plan.annualTotal])).toEqual([
      ["starter", 24, 20, 240],
      ["team", 60, 50, 600],
      ["venue", 120, 100, 1200],
    ])
    expect(plans.filter((plan) => plan.featured === true).map((plan) => plan.id)).toEqual(["team"])
  })

  it("ships four feature cards with copy", () => {
    expect(features.map((feature) => feature.id)).toEqual(["rota", "swap", "cost", "export"])
    expect(featuresTitle.length).toBeGreaterThan(10)
    expect(featuresIntro.length).toBeGreaterThan(20)
    expect(features.every((feature) => feature.title.length > 0 && feature.text.length > 20)).toBe(true)
  })

  it("ships a six-row comparison table with three plan columns", () => {
    expect(comparison).toHaveLength(6)
    for (const row of comparison) {
      expect(typeof row.feature).toBe("string")
      expect(typeof row.starter).toBe("boolean")
      expect(typeof row.team).toBe("boolean")
      expect(typeof row.venue).toBe("boolean")
    }
    expect(comparison.filter((row) => row.team).length).toBeGreaterThan(0)
    expect(comparison.filter((row) => row.venue && !row.team).length).toBeGreaterThan(0)
    expect(comparison.filter((row) => !row.starter).length).toBeGreaterThan(0)
  })

  it("ships three fictional cases and five FAQs", () => {
    expect(cases).toHaveLength(3)
    expect(casesDisclaimer.toLowerCase()).toContain("fictional")
    expect(cases.every((item) => item.quote.length > 30 && item.name.length > 0)).toBe(true)
    expect(faqs).toHaveLength(5)
    expect(new Set(faqs.map((item) => item.id)).size).toBe(5)
    expect(faqs.every((item) => item.q.length > 0 && item.a.length > 30)).toBe(true)
  })
})
