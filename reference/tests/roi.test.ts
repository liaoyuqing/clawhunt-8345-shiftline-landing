import { describe, expect, it } from "vitest"
import { plans } from "../src/data"
import { ROI, calculateRoi, clampToRange } from "../src/roi"
import type { Billing, PlanId } from "../src/types"

const monthly = (staff: number, wage: number, planId: PlanId) =>
  calculateRoi({ staff, wage, planId, billing: "monthly" as Billing }, plans)

describe("ROI defaults and reference numbers", () => {
  it("defaults to 20 staff, £15 an hour, Team and monthly billing", () => {
    expect(ROI.staff).toMatchObject({ min: 5, max: 100, step: 5, initial: 20 })
    expect(ROI.wage).toMatchObject({ min: 12, max: 24, step: 1, initial: 15 })
    expect(ROI.defaultPlan).toBe("team")
    expect(ROI.hoursSavedPerStaff).toBe(6)
  })

  it("20 staff at £15 on Team: £1,800 saved, £1,740 net, £20,880 a year", () => {
    expect(monthly(20, 15, "team")).toEqual({ monthlySaved: 1800, monthlyNet: 1740, annualNet: 20880, planPrice: 60 })
  })

  it("5 staff at £12 on Starter: £360 saved, £336 net, £4,032 a year", () => {
    expect(monthly(5, 12, "starter")).toEqual({ monthlySaved: 360, monthlyNet: 336, annualNet: 4032, planPrice: 24 })
  })

  it("100 staff at £24 on Venue: £14,400 saved, £14,280 net, £171,360 a year", () => {
    expect(monthly(100, 24, "venue")).toEqual({ monthlySaved: 14400, monthlyNet: 14280, annualNet: 171360, planPrice: 120 })
  })
})

describe("ROI with annual billing", () => {
  it("uses the annual per-month plan price in the net saving", () => {
    expect(calculateRoi({ staff: 20, wage: 15, planId: "team", billing: "annual" }, plans)).toEqual({
      monthlySaved: 1800,
      monthlyNet: 1750,
      annualNet: 21000,
      planPrice: 50,
    })
    expect(calculateRoi({ staff: 5, wage: 12, planId: "starter", billing: "annual" }, plans)).toEqual({
      monthlySaved: 360,
      monthlyNet: 340,
      annualNet: 4080,
      planPrice: 20,
    })
  })

  it("is better than monthly billing by two months' price a year", () => {
    const gains: Array<[PlanId, number]> = [
      ["starter", 4],
      ["team", 10],
      ["venue", 20],
    ]
    for (const [planId, gain] of gains) {
      const a = monthly(40, 18, planId)
      const b = calculateRoi({ staff: 40, wage: 18, planId, billing: "annual" }, plans)
      expect(b.monthlyNet - a.monthlyNet).toBe(gain)
      expect(b.annualNet - a.annualNet).toBe(gain * 12)
    }
  })
})

describe("clampToRange", () => {
  it("clamps values into the range", () => {
    expect(clampToRange(20, 5, 100, 5)).toBe(20)
    expect(clampToRange(0, 5, 100, 5)).toBe(5)
    expect(clampToRange(130, 5, 100, 5)).toBe(100)
    expect(clampToRange(12, 12, 24, 1)).toBe(12)
  })

  it("snaps to the nearest step", () => {
    expect(clampToRange(23, 5, 100, 5)).toBe(25)
    expect(clampToRange(22, 5, 100, 5)).toBe(20)
    expect(clampToRange(14.6, 12, 24, 1)).toBe(15)
  })

  it("falls back to the minimum for a non-finite value", () => {
    expect(clampToRange(Number.NaN, 5, 100, 5)).toBe(5)
    expect(clampToRange(Number.POSITIVE_INFINITY, 5, 100, 5)).toBe(5)
  })
})
