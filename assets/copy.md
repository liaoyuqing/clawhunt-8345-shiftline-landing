# Shiftline landing page — approved copy

All strings below are final copy for the page. Replace only where `brief/requirement-v3.md` asks for an accessibility improvement.

## Meta
- Title: `Shiftline — Rota and labour cost software for small hospitality teams`
- Description: `Plan the rota, approve shift swaps and see labour cost as you go. Shiftline is built for restaurants, guesthouses and hotels with 5 to 100 staff.`

## Header
- Logo mark + wordmark: `Shiftline`
- Links (six anchors, in order): `Features` → #features, `Pricing` → #pricing, `ROI calculator` → #roi, `Customers` → #customers, `FAQ` → #faq, `Book a demo` → #demo (styled as the primary button).
- Mobile menu button text: `Menu` when closed, `Close` when open.
- Skip link (visually hidden until focused): `Skip to main content`.

## Hero
- Eyebrow: `ROTA PLANNING FOR INDEPENDENT HOSPITALITY`
- H1: `Fill every shift. Watch every hour of wage cost.`
- Lead: `Shiftline gives small restaurants and hotels one place to plan the rota, approve shift swaps and see labour cost as it happens — before the month-end surprise.`
- Primary button: `Book a demo` (goes to #demo). Secondary button: `See pricing` (goes to #pricing).
- Trust line: `Built for teams of 5 to 100. No card needed to book a demo.`
- Hero illustration (decorative): a weekly rota card titled `Week at a glance`, with rows `Mon` `Tue` `Wed` `Thu` `Fri` `Sat` `Sun`, sample shifts such as `Bar 12:00–20:00`, `Kitchen 16:00–22:00`, `Front desk 07:00–15:00`, plus two chips: `Labour cost on track` and `2 swaps to review`.

## Features
- H2: `Everything a small rota needs, without the spreadsheet`
- Intro: `Shiftline replaces the Sunday-evening spreadsheet with one calm weekly view. Plan the rota, approve swaps and see wage cost while you do it.`
- Four cards come from `features.json` (icon file name = attribute `icon`).

## Pricing
- H2: `Simple pricing that scales with your team`
- Intro: `Two months free when you pay annually. Prices in GBP, excluding VAT.`
- Billing switch labels: `Monthly` and `Annual`; helper text: `Save two months with annual billing`.
- Each plan card shows: plan name, blurb, price for the selected billing period, `per month` suffix, a billing note (`Billed monthly` or `£240 billed once a year`), staff range, up to four highlights from `plans.json`, and a button labelled `Choose Starter` / `Choose Team` / `Choose Venue` (links to #demo).
- Prices: Starter £24 monthly / £20 annual per month (£240 a year); Team £60 / £50 (£600); Venue £120 / £100 (£1,200).
- Small print under the cards: `All plans include unlimited schedules, the shift-swap inbox, payroll CSV export and email support.`
- Comparison block: H3 `Compare plans`, then the 3-plan × 6-row table from `features.json`; table headers `Feature`, `Starter`, `Team`, `Venue`; included cells show `✓`, excluded cells show `—`.

## ROI calculator
- H2: `See what better rota planning is worth`
- Intro: `Teams like yours tell us they win back around six hours of management time per employee every month. Move the sliders to see what that is worth in wages.`
- Staff slider label: `Staff on the rota`; helper: `5 to 100, in steps of 5`; output shows the number only (`20`).
- Wage slider label: `Average hourly wage`; helper: `£12 to £24, in steps of £1`; output shows the currency value (`£15`).
- Plan select label: `Compare with plan`; options `Starter`, `Team`, `Venue`; default `Team`.
- Result labels: `Monthly labour saved`, `Monthly net saving`, `Annual net saving`; values are whole pounds with thousands separators (`£1,800`, `£1,740`, `£20,880` at the default 20 staff, £15, Team, monthly billing).
- Formula note: `Estimate: staff × 6 hours × hourly wage, minus the plan price for the billing period selected under Pricing. Net saving is shown monthly and over a year.`

## Customers
- H2: `Built with teams like yours`
- Intro: `Three fictional pilot teams show how the product is meant to be used.`
- Cards come from `cases.json`; each shows stat, stat label, quote, author, role, business name, kind and place.
- Disclaimer: `Illustrative stories: the businesses, people and figures below are fictional.` (from `cases.json`).

## FAQ
- H2: `Questions, answered`
- Five accordion items from `faqs.json`. Each question is a button; the answer is hidden until opened.

## Demo
- H2: `Book a demo`
- Intro: `Tell us a little about your team and we will walk through Shiftline with your own rota. This page stores your request in this browser only — nothing is sent to a server.`
- Field labels: `Your name`, `Work email`, `Team size`; team-size options `1–10 staff`, `11–30 staff`, `31+ staff` with a first option `Choose team size`.
- Submit button: `Request a demo`.
- Validation messages: empty name → `Enter your name.`; empty email → `Enter your work email.`; malformed email → `Enter an email like sam@yourvenue.co.uk.`; missing team size → `Choose your team size.`
- Success panel: heading `Request received`, text `Thanks, {name}. Your details are saved in this browser.`, reference line `Your reference is {SL-2026-NNNN}.`, note `This is a product demo: no email is sent and nothing leaves this device.`, button `Send another request` (resets the panel and focuses the name field).

## Footer
- Wordmark `Shiftline`, line `Calm rotas for independent restaurants, guesthouses and hotels.`
- Columns: `Product` (Features, Pricing, ROI calculator), `More` (Customers, FAQ, Book a demo).
- Fine print: `Shiftline is a fictional product built as a visual-coding exercise. Prices in GBP, excluding VAT. © 2026 Shiftline.`
