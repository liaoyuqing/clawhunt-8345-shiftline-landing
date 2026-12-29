import type { Billing, Plan, PlanId } from "./types"

/** Format a whole-pound amount with a pound sign and thousands separators. */
export function formatGBP(amount: number): string {
  const rounded = Math.round(amount)
  const sign = rounded < 0 ? "-" : ""
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return sign + "£" + digits
}

/** The price shown on the plan card for the selected billing period. */
export function priceFor(plan: Plan, billing: Billing): number {
  return billing === "annual" ? plan.annualPerMonth : plan.monthly
}

/** The note under the big price on each plan card. */
export function billingNote(plan: Plan, billing: Billing): string {
  return billing === "annual" ? formatGBP(plan.annualTotal) + " billed once a year" : "Billed monthly"
}

/** What a customer keeps by paying annually instead of monthly. */
export function annualSaving(plan: Plan): number {
  return plan.monthly * 12 - plan.annualTotal
}

export function findPlan(plans: Plan[], id: PlanId): Plan {
  const plan = plans.find((item) => item.id === id)
  if (!plan) throw new Error("Unknown plan: " + id)
  return plan
}
