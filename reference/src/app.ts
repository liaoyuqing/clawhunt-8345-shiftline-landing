import { app, h, text } from "hyperapp"
import type { Dispatch, Dispatchable, Subscription, VNode } from "hyperapp"
import {
  cases,
  casesDisclaimer,
  comparison,
  faqs,
  features,
  featuresIntro,
  featuresTitle,
  iconMap,
  logoUrl,
  plans,
} from "./data"
import { billingNote, formatGBP, priceFor } from "./pricing"
import { ROI, calculateRoi, clampToRange } from "./roi"
import {
  EMPTY_FORM,
  TEAM_SIZES,
  buildDemoRecord,
  firstErrorField,
  readDemoRecords,
  storeDemoRecord,
  validateDemo,
} from "./form"
import type { Billing, DemoErrors, DemoField, DemoForm, DemoRecord, Plan, PlanId } from "./types"

export interface State {
  billing: Billing
  staff: number
  wage: number
  calcPlan: PlanId
  openFaq: string | null
  menuOpen: boolean
  form: DemoForm
  errors: DemoErrors
  submittedId: string | null
  submittedName: string | null
  submitError: string | null
}

export const init: State = {
  billing: "monthly",
  staff: ROI.staff.initial,
  wage: ROI.wage.initial,
  calcPlan: ROI.defaultPlan,
  openFaq: null,
  menuOpen: false,
  form: { ...EMPTY_FORM },
  errors: {},
  submittedId: null,
  submittedName: null,
  submitError: null,
}

type H = (tag: string, props?: Record<string, unknown> | null, children?: unknown) => VNode<State>
const rawH = h as unknown as (tag: string, props: Record<string, unknown>, children?: unknown) => VNode<State>
// Hyperapp 2 only accepts VNodes as children: wrap raw strings/numbers with text() and flatten nested arrays.
const toChild = (child: unknown): unknown => {
  if (Array.isArray(child)) return child.flat(Infinity).map(toChild)
  if (typeof child === "string" || typeof child === "number") return text(String(child))
  return child
}
const H = ((tag: string, props?: Record<string, unknown> | null, children?: unknown) => {
  const list = children === undefined ? undefined : Array.isArray(children) ? children.flat(Infinity).map(toChild) : [toChild(children)]
  return rawH(tag, props ?? {}, list)
}) as H

const TEAM_SIZE_LABELS: Record<string, string> = {
  "1-10": "1–10 staff",
  "11-30": "11–30 staff",
  "31+": "31+ staff",
}

const ROTA_DAYS: ReadonlyArray<{ day: string; shifts: string[] }> = [
  { day: "Mon", shifts: ["Bar 12:00–20:00", "Kitchen 16:00–22:00"] },
  { day: "Tue", shifts: ["Bar 12:00–20:00", "Front desk 07:00–15:00"] },
  { day: "Wed", shifts: ["Kitchen 16:00–22:00"] },
  { day: "Thu", shifts: ["Bar 12:00–20:00", "Kitchen 16:00–22:00"] },
  { day: "Fri", shifts: ["Bar 12:00–22:00", "Kitchen 16:00–22:00", "Front desk 07:00–15:00"] },
  { day: "Sat", shifts: ["Bar 12:00–22:00", "Kitchen 12:00–22:00"] },
  { day: "Sun", shifts: ["Front desk 07:00–15:00"] },
]

/* ------------------------------------------------------------------ effects */

const focusElement = (_dispatch: Dispatch<State>, id: string) => {
  // Hyperapp renders on the next animation frame, so wait one frame before looking for the element.
  requestAnimationFrame(() => {
    const element = document.getElementById(id)
    if (element) element.focus()
  })
}

/** Save the request to localStorage, then report back through actions. */
const saveDemo = (dispatch: Dispatch<State>, form: DemoForm) => {
  try {
    const record = buildDemoRecord(form, readDemoRecords(window.localStorage), new Date())
    storeDemoRecord(window.localStorage, record)
    dispatch(actions.demoSaved(record))
  } catch {
    dispatch(actions.demoFailed(form))
  }
}

/** While the mobile menu is open: trap Tab inside toggle + links, Escape closes it. */
const menuKeys = (dispatch: Dispatch<State>, props: { open: boolean }) => {
  if (!props.open) return () => {}
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault()
      dispatch(actions.closeMenu)
      const toggle = document.getElementById("menu-toggle")
      if (toggle) toggle.focus()
      return
    }
    if (event.key !== "Tab") return
    const toggle = document.getElementById("menu-toggle")
    const panel = document.getElementById("primary-nav")
    if (!toggle || !panel) return
    const focusable = [toggle, ...Array.from(panel.querySelectorAll<HTMLElement>("a[href]"))].filter(
      (element) => element.offsetParent !== null,
    )
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement as HTMLElement | null
    const inside = active !== null && focusable.includes(active)
    if (event.shiftKey) {
      if (active === first || !inside) {
        event.preventDefault()
        last.focus()
      }
    } else if (active === last || !inside) {
      event.preventDefault()
      first.focus()
    }
  }
  document.addEventListener("keydown", onKeydown)
  return () => document.removeEventListener("keydown", onKeydown)
}

/* ------------------------------------------------------------------ actions */

export const actions = {
  setBilling: (billing: Billing) => (state: State): State => ({ ...state, billing }),
  setStaff: (value: number) => (state: State): State => ({
    ...state,
    staff: clampToRange(value, ROI.staff.min, ROI.staff.max, ROI.staff.step),
  }),
  setWage: (value: number) => (state: State): State => ({
    ...state,
    wage: clampToRange(value, ROI.wage.min, ROI.wage.max, ROI.wage.step),
  }),
  setCalcPlan: (planId: PlanId) => (state: State): State => ({ ...state, calcPlan: planId }),
  toggleFaq: (id: string) => (state: State): State => ({
    ...state,
    openFaq: state.openFaq === id ? null : id,
  }),
  toggleMenu: (state: State): State => ({ ...state, menuOpen: !state.menuOpen }),
  closeMenu: (state: State): State => (state.menuOpen ? { ...state, menuOpen: false } : state),
  setField: (field: DemoField, value: string) => (state: State): State => ({
    ...state,
    form: { ...state.form, [field]: value },
    errors: { ...state.errors, [field]: undefined },
    submitError: null,
  }),
  submitDemo: (state: State): Dispatchable<State> => {
    const errors = validateDemo(state.form)
    const first = firstErrorField(errors)
    if (first) {
      return [
        { ...state, errors, submittedId: null, submittedName: null, submitError: null },
        [focusElement, "demo-" + first],
      ]
    }
    return [
      { ...state, errors: {}, submittedId: null, submittedName: null, submitError: null, form: { ...EMPTY_FORM } },
      [saveDemo, { ...state.form }],
    ]
  },
  demoFailed: (form: DemoForm) => (state: State): State => ({
    ...state,
    form,
    submitError: "We could not save your request in this browser. Check that storage is available and try again.",
  }),
  demoSaved: (record: DemoRecord) => (state: State): Dispatchable<State> => [
    { ...state, submittedId: record.id, submittedName: record.name, submitError: null },
    [focusElement, "demo-success"],
  ],
  resetDemo: (state: State): Dispatchable<State> => [
    { ...state, submittedId: null, submittedName: null, errors: {}, submitError: null, form: { ...EMPTY_FORM } },
    [focusElement, "demo-name"],
  ],
}

/* ------------------------------------------------------------------- pieces */

const sectionHead = (kicker: string, title: string, lead: string) =>
  H("div", { class: "section-head" }, [
    H("p", { class: "section-kicker" }, kicker),
    H("h2", {}, title),
    H("p", { class: "section-lead" }, lead),
  ])

const siteHeader = (state: State) =>
  H("header", { class: "site-header" }, H("div", { class: "container header-inner" }, [
    H("a", { class: "brand", href: "#top", "aria-label": "Shiftline, back to top" }, [
      H("img", { src: logoUrl, width: 36, height: 36, alt: "" }),
      H("span", { class: "brand-name" }, "Shiftline"),
    ]),
    H("button", {
      type: "button",
      id: "menu-toggle",
      class: "menu-toggle",
      "data-testid": "menu-toggle",
      "aria-expanded": state.menuOpen ? "true" : "false",
      "aria-controls": "primary-nav",
      onclick: actions.toggleMenu,
    }, [
      H("span", { class: "menu-toggle-label" }, state.menuOpen ? "Close" : "Menu"),
      H("span", { class: "menu-icon", "aria-hidden": "true" }, [H("span", {}), H("span", {}), H("span", {})]),
    ]),
    H("nav", { class: state.menuOpen ? "primary-nav is-open" : "primary-nav", id: "primary-nav", "aria-label": "Primary" }, [
      H("ul", { class: "nav-list" }, [
        H("li", {}, H("a", { href: "#features", onclick: actions.closeMenu }, "Features")),
        H("li", {}, H("a", { href: "#pricing", onclick: actions.closeMenu }, "Pricing")),
        H("li", {}, H("a", { href: "#roi", onclick: actions.closeMenu }, "ROI calculator")),
        H("li", {}, H("a", { href: "#customers", onclick: actions.closeMenu }, "Customers")),
        H("li", {}, H("a", { href: "#faq", onclick: actions.closeMenu }, "FAQ")),
        H("li", {}, H("a", { class: "button button-primary nav-cta", href: "#demo", "data-testid": "nav-demo", onclick: actions.closeMenu }, "Book a demo")),
      ]),
    ]),
  ]))

const heroRotaCard = () =>
  H("figure", {
    class: "rota-card",
    role: "img",
    "aria-label": "Decorative illustration: a weekly rota card with labour cost on track and two swaps to review.",
  }, [
    H("div", { class: "rota-card-head", "aria-hidden": "true" }, [
      H("div", {}, [
        H("p", { class: "rota-card-eyebrow" }, "Week at a glance"),
        H("p", { class: "rota-card-title" }, "22–28 June"),
      ]),
      H("span", { class: "chip chip-good" }, "Labour cost on track"),
    ]),
    H("ul", { class: "rota-rows", "aria-hidden": "true" }, ROTA_DAYS.map((row) =>
      H("li", { key: row.day }, [
        H("span", { class: "rota-day" }, row.day),
        H("span", { class: "rota-shifts" }, row.shifts.map((shift) => H("span", { class: "rota-shift", key: shift }, shift))),
      ]),
    )),
    H("div", { class: "rota-card-foot", "aria-hidden": "true" }, [
      H("span", { class: "chip chip-warn" }, "2 swaps to review"),
      H("span", { class: "rota-card-note" }, "Bar · Kitchen · Front desk"),
    ]),
  ])

const heroSection = () =>
  H("section", { class: "hero", id: "top" }, H("div", { class: "container hero-grid" }, [
    H("div", { class: "hero-copy" }, [
      H("p", { class: "eyebrow" }, "ROTA PLANNING FOR INDEPENDENT HOSPITALITY"),
      H("h1", {}, "Fill every shift. Watch every hour of wage cost."),
      H("p", { class: "lead" }, "Shiftline gives small restaurants and hotels one place to plan the rota, approve shift swaps and see labour cost as it happens — before the month-end surprise."),
      H("div", { class: "hero-actions" }, [
        H("a", { class: "button button-accent", href: "#demo" }, "Book a demo"),
        H("a", { class: "button button-ghost", href: "#pricing" }, "See pricing"),
      ]),
      H("p", { class: "trust-line" }, "Built for teams of 5 to 100. No card needed to book a demo."),
    ]),
    heroRotaCard(),
  ]))

const featuresSection = () =>
  H("section", { class: "section features", id: "features" }, H("div", { class: "container" }, [
    sectionHead("Features", featuresTitle, featuresIntro),
    H("div", { class: "feature-grid" }, features.map((feature) =>
      H("article", { class: "feature-card", key: feature.id }, [
        H("span", { class: "feature-icon" }, H("img", { src: iconMap[feature.icon] || "", width: 28, height: 28, alt: "", "aria-hidden": "true" })),
        H("h3", {}, feature.title),
        H("p", {}, feature.text),
      ]),
    )),
  ]))

const billingRow = (state: State) =>
  H("div", { class: "billing-row" }, [
    H("div", { class: "billing-switch", role: "group", "aria-label": "Billing period" }, [
      H("button", {
        type: "button",
        class: state.billing === "monthly" ? "switch-btn is-active" : "switch-btn",
        "aria-pressed": state.billing === "monthly" ? "true" : "false",
        "data-testid": "billing-monthly",
        onclick: () => actions.setBilling("monthly"),
      }, "Monthly"),
      H("button", {
        type: "button",
        class: state.billing === "annual" ? "switch-btn is-active" : "switch-btn",
        "aria-pressed": state.billing === "annual" ? "true" : "false",
        "data-testid": "billing-annual",
        onclick: () => actions.setBilling("annual"),
      }, "Annual"),
    ]),
    H("span", { class: "billing-save" }, "Save two months with annual billing"),
  ])

const planCard = (plan: Plan, state: State) => {
  const featured = plan.featured === true
  return H("article", {
    class: featured ? "plan-card is-featured" : "plan-card",
    key: plan.id,
    "data-testid": "plan-card-" + plan.id,
  }, [
    featured ? H("p", { class: "plan-badge" }, "Most popular") : null,
    H("h3", { class: "plan-name" }, plan.name),
    H("p", { class: "plan-blurb" }, plan.blurb),
    H("p", { class: "plan-price-line" }, [
      H("span", { class: "plan-price", "data-testid": "plan-price-" + plan.id }, formatGBP(priceFor(plan, state.billing))),
      H("span", { class: "plan-period" }, "per month"),
    ]),
    H("p", { class: "plan-note", "data-testid": "plan-note-" + plan.id }, billingNote(plan, state.billing)),
    H("p", { class: "plan-staff" }, plan.staffRange),
    H("ul", { class: "plan-highlights" }, plan.highlights.map((item) => H("li", { key: item }, item))),
    H("a", { class: "button plan-cta", href: "#demo", "data-testid": "plan-cta-" + plan.id }, "Choose " + plan.name),
  ])
}

const compareMark = (included: boolean, planName: string) =>
  H("span", {
    class: included ? "mark mark-yes" : "mark mark-no",
    role: "img",
    "aria-label": included ? "Included in " + planName : "Not included in " + planName,
  }, included ? "✓" : "—")

const comparisonTable = () =>
  H("div", { class: "compare-wrap" }, [
    H("h3", { class: "compare-title", id: "compare-title" }, "Compare plans"),
    H("table", { class: "compare-table", "data-testid": "comparison-table", "aria-labelledby": "compare-title" }, [
      H("thead", {}, H("tr", {}, [
        H("th", { scope: "col" }, "Feature"),
        H("th", { scope: "col" }, "Starter"),
        H("th", { scope: "col" }, "Team"),
        H("th", { scope: "col" }, "Venue"),
      ])),
      H("tbody", {}, comparison.map((row) =>
        H("tr", { key: row.feature }, [
          H("th", { scope: "row" }, row.feature),
          H("td", { class: "compare-cell" }, compareMark(row.starter, "Starter")),
          H("td", { class: "compare-cell" }, compareMark(row.team, "Team")),
          H("td", { class: "compare-cell" }, compareMark(row.venue, "Venue")),
        ]),
      )),
    ]),
  ])

const pricingSection = (state: State) =>
  H("section", { class: "section pricing", id: "pricing" }, H("div", { class: "container" }, [
    sectionHead("Pricing", "Simple pricing that scales with your team", "Two months free when you pay annually. Prices in GBP, excluding VAT."),
    billingRow(state),
    H("div", { class: "plan-grid" }, plans.map((plan) => planCard(plan, state))),
    H("p", { class: "plans-footnote" }, "All plans include unlimited schedules, the shift-swap inbox, payroll CSV export and email support."),
    comparisonTable(),
  ]))

const resultTile = (label: string, testId: string, value: string) =>
  H("div", { class: "result-tile" }, [
    H("p", { class: "result-label" }, label),
    H("p", { class: "result-value", "data-testid": testId }, value),
  ])

const roiSection = (state: State) => {
  const roi = calculateRoi({ staff: state.staff, wage: state.wage, planId: state.calcPlan, billing: state.billing }, plans)
  return H("section", { class: "section roi", id: "roi" }, H("div", { class: "container roi-grid" }, [
    H("div", { class: "roi-copy" }, [
      H("p", { class: "section-kicker" }, "ROI calculator"),
      H("h2", {}, "See what better rota planning is worth"),
      H("p", { class: "section-lead" }, "Teams like yours tell us they win back around six hours of management time per employee every month. Move the sliders to see what that is worth in wages."),
      H("p", { class: "roi-formula" }, "Estimate: staff × 6 hours × hourly wage, minus the plan price for the billing period selected under Pricing. Net saving is shown monthly and over a year."),
    ]),
    H("form", {
      class: "roi-panel",
      "data-testid": "roi-panel",
      "aria-label": "ROI calculator",
      onsubmit: (state: State, event: Event) => {
        event.preventDefault()
        return state
      },
    }, [
      H("div", { class: "field" }, [
        H("div", { class: "range-head" }, [
          H("label", { for: "roi-staff" }, "Staff on the rota"),
          H("output", { class: "range-value", id: "roi-staff-value", for: "roi-staff", "data-testid": "roi-staff-value" }, String(state.staff)),
        ]),
        H("input", {
          id: "roi-staff",
          type: "range",
          min: ROI.staff.min,
          max: ROI.staff.max,
          step: ROI.staff.step,
          value: state.staff,
          "data-testid": "roi-staff",
          "aria-describedby": "roi-staff-help",
          oninput: (_state: State, event: Event) => actions.setStaff(Number((event.target as HTMLInputElement).value)),
        }),
        H("p", { class: "help", id: "roi-staff-help" }, "5 to 100, in steps of 5"),
      ]),
      H("div", { class: "field" }, [
        H("div", { class: "range-head" }, [
          H("label", { for: "roi-wage" }, "Average hourly wage"),
          H("output", { class: "range-value", id: "roi-wage-value", for: "roi-wage", "data-testid": "roi-wage-value" }, formatGBP(state.wage)),
        ]),
        H("input", {
          id: "roi-wage",
          type: "range",
          min: ROI.wage.min,
          max: ROI.wage.max,
          step: ROI.wage.step,
          value: state.wage,
          "data-testid": "roi-wage",
          "aria-describedby": "roi-wage-help",
          oninput: (_state: State, event: Event) => actions.setWage(Number((event.target as HTMLInputElement).value)),
        }),
        H("p", { class: "help", id: "roi-wage-help" }, "£12 to £24, in steps of £1"),
      ]),
      H("div", { class: "field" }, [
        H("label", { for: "roi-plan" }, "Compare with plan"),
        H("select", {
          id: "roi-plan",
          "data-testid": "roi-plan",
          onchange: (_state: State, event: Event) => actions.setCalcPlan((event.target as HTMLSelectElement).value as PlanId),
        }, plans.map((plan) => H("option", { value: plan.id, selected: plan.id === state.calcPlan, key: plan.id }, plan.name))),
      ]),
      H("div", { class: "roi-results", "data-testid": "roi-results" }, [
        resultTile("Monthly labour saved", "roi-monthly-saved", formatGBP(roi.monthlySaved)),
        resultTile("Monthly net saving", "roi-monthly-net", formatGBP(roi.monthlyNet)),
        resultTile("Annual net saving", "roi-annual-net", formatGBP(roi.annualNet)),
      ]),
    ]),
  ]))
}

const customersSection = () =>
  H("section", { class: "section customers", id: "customers" }, H("div", { class: "container" }, [
    sectionHead("Customers", "Built with teams like yours", "Three fictional pilot teams show how the product is meant to be used."),
    H("div", { class: "case-grid" }, cases.map((item) =>
      H("article", { class: "case-card", key: item.id }, [
        H("p", { class: "case-stat" }, item.stat),
        H("p", { class: "case-stat-label" }, item.statLabel),
        H("blockquote", {}, H("p", {}, "“" + item.quote + "”")),
        H("footer", {}, [
          H("p", { class: "case-author" }, item.author),
          H("p", { class: "case-role" }, item.role + ", " + item.name),
          H("p", { class: "case-place" }, item.kind + " · " + item.place),
        ]),
      ]),
    )),
    H("p", { class: "cases-disclaimer" }, casesDisclaimer),
  ]))

const faqSection = (state: State) =>
  H("section", { class: "section faq", id: "faq" }, H("div", { class: "container narrow" }, [
    sectionHead("FAQ", "Questions, answered", "Short answers to the things venue owners ask us first."),
    H("div", { class: "faq-list" }, faqs.map((item) => {
      const open = state.openFaq === item.id
      return H("div", { class: open ? "faq-item is-open" : "faq-item", key: item.id }, [
        H("h3", { class: "faq-heading" }, H("button", {
          type: "button",
          class: "faq-button",
          id: "faq-button-" + item.id,
          "aria-expanded": open ? "true" : "false",
          "aria-controls": "faq-panel-" + item.id,
          "data-testid": "faq-button-" + item.id,
          onclick: () => actions.toggleFaq(item.id),
        }, [
          H("span", {}, item.q),
          H("span", { class: "faq-chevron", "aria-hidden": "true" }),
        ])),
        H("div", {
          class: "faq-panel",
          id: "faq-panel-" + item.id,
          role: "region",
          "aria-labelledby": "faq-button-" + item.id,
          hidden: !open,
        }, [H("p", {}, item.a)]),
      ])
    })),
  ]))

const fieldError = (errors: DemoErrors, field: DemoField) =>
  errors[field]
    ? H("p", { class: "field-error", id: "demo-" + field + "-error", "data-testid": "error-" + field }, errors[field])
    : null

const demoForm = (state: State) =>
  H("form", {
    class: state.submittedId ? "demo-form is-hidden" : "demo-form",
    id: "demo-form",
    "data-testid": "demo-form",
    novalidate: true,
    onsubmit: (_state: State, event: Event) => {
      event.preventDefault()
      return actions.submitDemo
    },
  }, [
    H("div", { class: "field" }, [
      H("label", { for: "demo-name" }, "Your name"),
      H("input", {
        id: "demo-name",
        name: "name",
        type: "text",
        autocomplete: "name",
        "data-testid": "demo-name",
        value: state.form.name,
        "aria-invalid": state.errors.name ? "true" : undefined,
        "aria-describedby": state.errors.name ? "demo-name-error" : undefined,
        oninput: (_state: State, event: Event) => actions.setField("name", (event.target as HTMLInputElement).value),
      }),
      fieldError(state.errors, "name"),
    ]),
    H("div", { class: "field" }, [
      H("label", { for: "demo-email" }, "Work email"),
      H("input", {
        id: "demo-email",
        name: "email",
        type: "email",
        inputmode: "email",
        autocomplete: "email",
        "data-testid": "demo-email",
        value: state.form.email,
        "aria-invalid": state.errors.email ? "true" : undefined,
        "aria-describedby": state.errors.email ? "demo-email-error" : undefined,
        oninput: (_state: State, event: Event) => actions.setField("email", (event.target as HTMLInputElement).value),
      }),
      fieldError(state.errors, "email"),
    ]),
    H("div", { class: "field" }, [
      H("label", { for: "demo-team-size" }, "Team size"),
      H("select", {
        id: "demo-team-size",
        name: "teamSize",
        "data-testid": "demo-team-size",
        "aria-invalid": state.errors.teamSize ? "true" : undefined,
        "aria-describedby": state.errors.teamSize ? "demo-team-size-error" : undefined,
        onchange: (_state: State, event: Event) => actions.setField("teamSize", (event.target as HTMLSelectElement).value),
      }, [
        H("option", { value: "", selected: state.form.teamSize === "" }, "Choose team size"),
        ...TEAM_SIZES.map((value) => H("option", { value, selected: state.form.teamSize === value, key: value }, TEAM_SIZE_LABELS[value])),
      ]),
      fieldError(state.errors, "teamSize"),
    ]),
    H("button", { type: "submit", class: "button button-primary demo-submit", "data-testid": "demo-submit" }, "Request a demo"),
    H("p", { class: "demo-privacy" }, "We store this request in your browser only — nothing is sent to a server."),
  ])

const successPanel = (state: State) =>
  H("div", {
    class: "demo-success",
    id: "demo-success",
    "data-testid": "demo-success",
    role: "status",
    tabindex: -1,
  }, [
    H("p", { class: "demo-success-kicker" }, "Request received"),
    H("h3", {}, "Thanks, " + (state.submittedName || "there") + ". Your details are saved in this browser."),
    H("p", { class: "demo-success-ref" }, [
      "Your reference is ",
      H("strong", { "data-testid": "demo-success-id" }, state.submittedId || ""),
      ".",
    ]),
    H("p", { class: "demo-success-note" }, "This is a product demo: no email is sent and nothing leaves this device."),
    H("button", { type: "button", class: "button button-primary", "data-testid": "demo-reset", onclick: actions.resetDemo }, "Send another request"),
  ])

const demoSection = (state: State) =>
  H("section", { class: "section demo", id: "demo" }, H("div", { class: "container demo-grid" }, [
    H("div", { class: "demo-copy" }, [
      H("p", { class: "section-kicker" }, "Demo"),
      H("h2", {}, "Book a demo"),
      H("p", { class: "section-lead" }, "Tell us a little about your team and we will walk through Shiftline with your own rota. This page stores your request in this browser only — nothing is sent to a server."),
      H("ul", { class: "demo-points" }, [
        H("li", {}, "A 20-minute walkthrough built around your rota"),
        H("li", {}, "No card needed to book"),
        H("li", {}, "The form below stays in this browser"),
      ]),
    ]),
    H("div", { class: "demo-card" }, [
      state.submittedId ? successPanel(state) : null,
      state.submitError
        ? H("p", { class: "field-error", role: "alert", "data-testid": "submit-error" }, state.submitError)
        : null,
      demoForm(state),
    ]),
  ]))

const siteFooter = () =>
  H("footer", { class: "site-footer" }, H("div", { class: "container" }, [
    H("div", { class: "footer-grid" }, [
      H("div", {}, [
        H("a", { class: "footer-brand", href: "#top" }, [
          H("img", { src: logoUrl, width: 34, height: 34, alt: "" }),
          H("span", {}, "Shiftline"),
        ]),
        H("p", { class: "footer-tagline" }, "Calm rotas for independent restaurants, guesthouses and hotels."),
        H("p", { class: "footer-tagline" }, "This page is a self-contained demo: it sends no data to a server."),
      ]),
      H("div", { class: "footer-col" }, [
        H("h2", {}, "Product"),
        H("ul", {}, [
          H("li", {}, H("a", { href: "#features" }, "Features")),
          H("li", {}, H("a", { href: "#pricing" }, "Pricing")),
          H("li", {}, H("a", { href: "#roi" }, "ROI calculator")),
        ]),
      ]),
      H("div", { class: "footer-col" }, [
        H("h2", {}, "More"),
        H("ul", {}, [
          H("li", {}, H("a", { href: "#customers" }, "Customers")),
          H("li", {}, H("a", { href: "#faq" }, "FAQ")),
          H("li", {}, H("a", { href: "#demo" }, "Book a demo")),
        ]),
      ]),
    ]),
    H("div", { class: "footer-fine" }, [
      H("p", {}, "Shiftline is a fictional product built as a visual-coding exercise. Prices in GBP, excluding VAT. © 2026 Shiftline."),
    ]),
  ]))

const view = (state: State): VNode<State> =>
  H("div", { class: "page" }, [
    H("a", { class: "skip-link", href: "#main" }, "Skip to main content"),
    siteHeader(state),
    H("main", { id: "main" }, [
      heroSection(),
      featuresSection(),
      pricingSection(state),
      roiSection(state),
      customersSection(),
      faqSection(state),
      demoSection(state),
    ]),
    siteFooter(),
  ])

export const subscriptions = (state: State): readonly (boolean | Subscription<State>)[] => [
  [menuKeys, { open: state.menuOpen }],
]

export function mount(node: Node): void {
  app({ init, view, node, subscriptions })
}
