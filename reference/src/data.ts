import plansJson from "../../assets/plans.json"
import featuresJson from "../../assets/features.json"
import casesJson from "../../assets/cases.json"
import faqsJson from "../../assets/faqs.json"
import logoUrl from "../../assets/logo.svg"
import iconCost from "../../assets/icons/cost.svg"
import iconExport from "../../assets/icons/export.svg"
import iconRota from "../../assets/icons/rota.svg"
import iconSwap from "../../assets/icons/swap.svg"
import type { CaseStudy, ComparisonRow, Faq, Feature, Plan } from "./types"

export const plans = plansJson.plans as unknown as Plan[]

export const featuresTitle: string = featuresJson.title
export const featuresIntro: string = featuresJson.intro
export const features = featuresJson.cards as unknown as Feature[]
export const comparison = featuresJson.comparison as unknown as ComparisonRow[]

export const cases = casesJson.cases as unknown as CaseStudy[]
export const casesDisclaimer: string = casesJson.disclaimer

export const faqs = faqsJson.items as unknown as Faq[]

export const iconMap: Record<string, string> = {
  rota: iconRota,
  swap: iconSwap,
  cost: iconCost,
  export: iconExport,
}

export { logoUrl }
