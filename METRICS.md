# Metrics (Draft)

## North Star

**Weekly Completed Savings Reports (WCSR)** — number of unique report calculations that reach the results screen with a non-empty workload (proxy for delivered value).

## Supporting metrics

| Metric | Definition | Why |
|---|---|---|
| DAU / WAU | Unique visitors/calculators per day/week | Top-of-funnel reach |
| Calculator completion rate | % sessions that run a calculation | Activation |
| AI intake success rate | % intake requests returning valid Zod-passed JSON | AI quality/robustness |
| Manual fallback rate | % intake requests falling back to manual form | Reliability / cost-cap health |
| Report save rate | % completed reports saved | Intent |
| Share rate | % saved reports with share link opened | Virality |
| Email capture rate | % results views that submit email after results | Lead capture |
| >$1000/mo CTA CTR | Clicks on Meterline CTA / >$1000 results views | Monetization signal |
| <$50/mo signup rate | Price-drop signups / <$50 results views | Retention |
| P95 calc latency | Time to compute/display results | UX |
| LLM spend/day | Server-side intake spend | Cost safety |

## Instrumentation plan (MVP)

- Client events: `calculator_started`, `intake_submitted`, `intake_fallback`, `calculation_completed`, `report_saved`, `share_opened`, `email_captured`, `meterline_cta_clicked`.
- Server logs: intake validation failures, rate-limit hits, spend-cap hits, report creation.
- Privacy: no secrets/PII in analytics events; emails stored only for saved reports.

## Initial targets (first 2 weeks)

- 100 completed reports
- >60% calculator completion rate
- <10% intake fallback rate (excluding cap/rate-limit)
- >20% report save rate
- >5% Meterline CTA CTR on >$1000/mo reports
