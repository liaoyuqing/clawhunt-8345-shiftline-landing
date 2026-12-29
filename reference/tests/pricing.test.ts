import { describe, expect, it } from "vitest"
import { plans } from "../src/data"
import { annualSaving, billingNote, findPlan, formatGBP, priceFor } from "../src/pricing"

describe("formatGBP", () => {
  it("formats whole pounds with thousands separators", () => {
    expect(formatGBP(0)).toBe("£0")
    expect(formatGBP(24)).toBe("£24")
    expect(formatGBP(1800)).toBe("£1,800")
    expect(formatGBP(20880)).toBe("£20,880")
    expect(formatGBP(171360)).toBe("£171,360")
  })

  it("rounds to whole pounds and handles negatives", () => {
    expect(formatGBP(12.4)).toBe("£12")
    expect(formatGBP(12.5)).toBe("£13")
    expect(formatGBP(-1740)).toBe("-£1,740")
  })
})

describe("plan pricing", () => {
  it("lists the three plans in order", () => {
    expect(plans.map((plan) => plan.id)).toEqual(["starter", "team", "venue"])
  })

  it("shows the monthly price", () => {
    expect(priceFor(findPlan(plans, "starter"), "monthly")).toBe(24)
    expect(priceFor(findPlan(plans, "team"), "monthly")).toBe(60)
    expect(priceFor(findPlan(plans, "venue"), "monthly")).toBe(120)
  })

  it("shows the annual per-month price", () => {
    expect(priceFor(findPlan(plans, "starter"), "annual")).toBe(20)
    expect(priceFor(findPlan(plans, "team"), "annual")).toBe(50)
    expect(priceFor(findPlan(plans, "venue"), "annual")).toBe(100)
  })

  it("charges ten months for annual billing", () => {
    for (const plan of plans) {
      expect(plan.annualTotal).toBe(plan.monthly * 10)
      expect(plan.annualPerMonth * 12).toBe(plan.annualTotal)
    }
    expect(findPlan(plans, "starter").annualTotal).toBe(240)
    expect(findPlan(plans, "team").annualTotal).toBe(600)
    expect(findPlan(plans, "venue").annualTotal).toBe(1200)
  })

  it("calculates the annual saving", () => {
    expect(annualSaving(findPlan(plans, "starter"))).toBe(48)
    expect(annualSaving(findPlan(plans, "team"))).toBe(120)
    expect(annualSaving(findPlan(plans, "venue"))).toBe(240)
  })

  it("describes the billing note", () => {
    expect(billingNote(findPlan(plans, "starter"), "monthly")).toBe("Billed monthly")
    expect(billingNote(findPlan(plans, "starter"), "annual")).toBe("£240 billed once a year")
    expect(billingNote(findPlan(plans, "venue"), "annual")).toBe("£1,200 billed once a year")
  })

  it("throws for an unknown plan", () => {
    expect(() => findPlan(plans, "gold" as never)).toThrow(/Unknown plan/)
  })
})
