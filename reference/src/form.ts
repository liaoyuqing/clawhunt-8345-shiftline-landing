import type { DemoErrors, DemoField, DemoForm, DemoRecord } from "./types"

export const TEAM_SIZES = ["1-10", "11-30", "31+"] as const

export const STORAGE_KEY = "shiftline-demo"

export const DEMO_ID_PREFIX = "SL-2026-"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const EMPTY_FORM: DemoForm = { name: "", email: "", teamSize: "" }

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export function validateDemo(form: DemoForm): DemoErrors {
  const errors: DemoErrors = {}
  if (!form.name.trim()) {
    errors.name = "Enter your name."
  }
  const email = form.email.trim()
  if (!email) {
    errors.email = "Enter your work email."
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter an email like sam@yourvenue.co.uk."
  }
  if (!(TEAM_SIZES as readonly string[]).includes(form.teamSize)) {
    errors.teamSize = "Choose your team size."
  }
  return errors
}

export function hasErrors(errors: DemoErrors): boolean {
  return Boolean(errors.name || errors.email || errors.teamSize)
}

export function firstErrorField(errors: DemoErrors): DemoField | null {
  if (errors.name) return "name"
  if (errors.email) return "email"
  if (errors.teamSize) return "teamSize"
  return null
}

/** Read stored demo requests; corrupt or unexpected data is treated as empty. */
export function readDemoRecords(storage: StorageLike): DemoRecord[] {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is DemoRecord =>
        Boolean(item) && typeof item === "object" && typeof (item as DemoRecord).id === "string",
    )
  } catch {
    return []
  }
}

/** The next reference: SL-2026- plus (existing record count + 1), padded to four digits. */
export function nextDemoId(records: DemoRecord[]): string {
  return DEMO_ID_PREFIX + String(records.length + 1).padStart(4, "0")
}

export function buildDemoRecord(form: DemoForm, records: DemoRecord[], now: Date): DemoRecord {
  return {
    id: nextDemoId(records),
    name: form.name.trim(),
    email: form.email.trim(),
    teamSize: form.teamSize,
    submittedAt: now.toISOString(),
  }
}

export function storeDemoRecord(storage: StorageLike, record: DemoRecord): DemoRecord[] {
  const next = [...readDemoRecords(storage), record]
  storage.setItem(STORAGE_KEY, JSON.stringify(next))
  return next
}
