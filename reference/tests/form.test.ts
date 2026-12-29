import { describe, expect, it } from "vitest"
import {
  DEMO_ID_PREFIX,
  EMPTY_FORM,
  STORAGE_KEY,
  buildDemoRecord,
  firstErrorField,
  nextDemoId,
  readDemoRecords,
  storeDemoRecord,
  validateDemo,
  type StorageLike,
} from "../src/form"

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial }
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value
    },
  }
}

const valid = { name: "Maya Patel", email: "maya@copperkettle.example", teamSize: "11-30" }

describe("validateDemo", () => {
  it("starts from an empty form", () => {
    expect(EMPTY_FORM).toEqual({ name: "", email: "", teamSize: "" })
  })

  it("requires name, email and team size", () => {
    const errors = validateDemo({ name: "", email: "", teamSize: "" })
    expect(errors).toEqual({
      name: "Enter your name.",
      email: "Enter your work email.",
      teamSize: "Choose your team size.",
    })
    expect(firstErrorField(errors)).toBe("name")
  })

  it("rejects a malformed email with a format message", () => {
    const errors = validateDemo({ ...valid, email: "not-an-email" })
    expect(errors.email).toBe("Enter an email like sam@yourvenue.co.uk.")
    expect(errors.name).toBeUndefined()
    expect(errors.teamSize).toBeUndefined()
    expect(firstErrorField(errors)).toBe("email")
  })

  it.each([
    "maya@copperkettle",
    "maya@",
    "@example.com",
    "maya patel@example.com",
    "maya@example.c",
    "maya@@example.com",
  ])("treats %s as malformed", (email) => {
    expect(validateDemo({ ...valid, email }).email).toBeDefined()
  })

  it("accepts a valid form with surrounding whitespace", () => {
    expect(validateDemo({ name: "  Maya Patel  ", email: "  maya@copperkettle.example ", teamSize: "31+" })).toEqual({})
  })

  it("rejects an unknown team size", () => {
    expect(validateDemo({ ...valid, teamSize: "101+" }).teamSize).toBe("Choose your team size.")
    expect(firstErrorField({ teamSize: "Choose your team size." })).toBe("teamSize")
  })

  it("returns null when there is nothing to fix", () => {
    expect(firstErrorField({})).toBeNull()
  })
})

describe("demo references", () => {
  it("starts at SL-2026-0001 and increments by the number of existing records", () => {
    expect(DEMO_ID_PREFIX).toBe("SL-2026-")
    expect(nextDemoId([])).toBe("SL-2026-0001")
    expect(nextDemoId([{ id: "SL-2026-0001" } as never])).toBe("SL-2026-0002")
    expect(nextDemoId(Array.from({ length: 9 }, (_, index) => ({ id: "SL-2026-000" + (index + 1) }) as never))).toBe("SL-2026-0010")
  })

  it("builds a trimmed record with a timestamp and stores it as JSON", () => {
    const storage = memoryStorage()
    const now = new Date("2026-12-29T10:00:00.000Z")
    const record = buildDemoRecord(
      { name: "  Maya Patel ", email: " maya@copperkettle.example ", teamSize: "11-30" },
      [],
      now,
    )
    expect(record).toEqual({
      id: "SL-2026-0001",
      name: "Maya Patel",
      email: "maya@copperkettle.example",
      teamSize: "11-30",
      submittedAt: "2026-12-29T10:00:00.000Z",
    })

    storeDemoRecord(storage, record)
    expect(JSON.parse(storage.data[STORAGE_KEY])).toEqual([record])
    expect(readDemoRecords(storage)).toEqual([record])

    const second = buildDemoRecord(valid, readDemoRecords(storage), now)
    expect(second.id).toBe("SL-2026-0002")
    storeDemoRecord(storage, second)
    expect(readDemoRecords(storage)).toHaveLength(2)
    expect(readDemoRecords(storage)[1].id).toBe("SL-2026-0002")
  })

  it("treats missing, malformed and non-array storage as empty", () => {
    expect(readDemoRecords(memoryStorage())).toEqual([])
    expect(readDemoRecords(memoryStorage({ [STORAGE_KEY]: "{broken" }))).toEqual([])
    expect(readDemoRecords(memoryStorage({ [STORAGE_KEY]: '{"id":"SL-2026-0001"}' }))).toEqual([])
    expect(readDemoRecords(memoryStorage({ [STORAGE_KEY]: "null" }))).toEqual([])
  })

  it("keeps only entries that look like records", () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify([{ id: "SL-2026-0007" }, { nope: true }, null, "text"]),
    })
    expect(readDemoRecords(storage)).toEqual([{ id: "SL-2026-0007" }])
  })
})
