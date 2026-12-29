import { findPlan, priceFor } from "./pricing"
import type { Billing, Plan, PlanId } from "./types"

export const ROI = {
  staff: { min: 5, max: 100, step: 5, initial: 20 },
  wage: { min: 12, max: 24, step: 1, initial: 15 },
  hoursSavedPerStaff: 6,
  defaultPlan: "team" as PlanId,
} as const

export interface RoiInput {
  staff: number
  wage: number
  planId: PlanId
  billing: Billing
}

export interface RoiResult {
  monthlySaved: number
  monthlyNet: number
  annualNet: number
  planPrice: number
}

/** Clamp a value into a range and snap it to the nearest step. */
export function clampToRange(value: number, min: number, max: number, step: number): number {
  if (!Number.isFinite(value)) return min
  const clamped = Math.min(max, Math.max(min, value))
  return Math.round((clamped - min) / step) * step + min
}

/**
 * monthlySaved = staff x 6 x hourly wage
 * monthlyNet   = monthlySaved - the plan's price for the current billing period
 * annualNet    = monthlyNet x 12
 */
export function calculateRoi(input: RoiInput, plans: Plan[]): RoiResult {
  const plan = findPlan(plans, input.planId)
  const planPrice = priceFor(plan, input.billing)
  const monthlySaved = input.staff * ROI.hoursSavedPerStaff * input.wage
  const monthlyNet = monthlySaved - planPrice
  return { monthlySaved, monthlyNet, annualNet: monthlyNet * 12, planPrice }
}
