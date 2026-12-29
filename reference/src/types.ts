export type Billing = "monthly" | "annual"

export type PlanId = "starter" | "team" | "venue"

export interface Plan {
  id: PlanId
  name: string
  monthly: number
  annualPerMonth: number
  annualTotal: number
  blurb: string
  staffRange: string
  highlights: string[]
  featured?: boolean
}

export interface Feature {
  id: string
  icon: string
  title: string
  text: string
}

export interface ComparisonRow {
  feature: string
  starter: boolean
  team: boolean
  venue: boolean
}

export interface CaseStudy {
  id: string
  name: string
  kind: string
  place: string
  quote: string
  author: string
  role: string
  stat: string
  statLabel: string
}

export interface Faq {
  id: string
  q: string
  a: string
}

export type DemoField = "name" | "email" | "teamSize"

export interface DemoForm {
  name: string
  email: string
  teamSize: string
}

export interface DemoErrors {
  name?: string
  email?: string
  teamSize?: string
}

export interface DemoRecord {
  id: string
  name: string
  email: string
  teamSize: string
  submittedAt: string
}
