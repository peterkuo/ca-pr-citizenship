# LAW-SPEC: Canada IRCC PR Residency (730 Days) & Citizenship (1,095 Days) (`ca-pr-citizenship`)

## 1. Metadata & Effective Window
- **App Slug**: `ca-pr-citizenship`
- **Jurisdiction**: Canada (CA — Immigration, Refugees and Citizenship Canada / IRCC)
- **Statute / Scheme**: Citizenship Act Sec. 5(1) (1,095 Days in 5 Years, Pre-PR 0.5x Credit Capped at 365 Days, Min 730 PR Days) & IRPA Sec. 28 (PR Residency Obligation 730 Days in 5 Years)
- **Active Law Window**: `2017-10-11` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: Exact calendar days (0.5-day pre-PR credit).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Immigration, Refugees and Citizenship Canada (IRCC) | Physical Presence Calculator — Citizenship Eligibility (1,095 Days in 5 Years, Max 365 Pre-PR Half-Day Credit) | https://eservices.cic.gc.ca/rescalc/resCalcStartNew.do |
| S2 | Immigration, Refugees and Citizenship Canada (IRCC) | Understand Permanent Resident Status — 730-Day Residency Obligation in Every 5-Year Period | https://www.canada.ca/en/immigration-refugees-citizenship/services/permanent-residents/status.html |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `prPhysicalDaysIn5y` | integer | `0..1826` | `730` | Days physically present in Canada as a Permanent Resident within the 5-year eligibility window. |
| `prePrTempDaysIn5y` | integer | `0..1826` | `730` | Days physically present in Canada as an authorized temporary resident/protected person within the 5-year window before landing as PR. |

### 3.2 Core Statutory Constants (IRCC, S1, S2)
1. **Pre-PR Credit**: Each authorized temporary-resident day counts as **`0.5` day**, strictly capped at **`365` days** (`prePrCredit = min(365, prePrTempDaysIn5y * 0.5)`).
2. **Citizenship Eligibility**: `totalCitizenshipDays = prPhysicalDaysIn5y + prePrCredit`; requires **`totalCitizenshipDays >= 1095`** AND `prPhysicalDaysIn5y >= 730`.
3. **PR Residency Obligation (IRPA Sec. 28, S2)**: Requires **`prPhysicalDaysIn5y >= 730`** in every rolling 5-year period (pre-PR days do NOT count toward PR renewal).

### 3.3 Exact Calculation Algorithm
```text
prePrCredit = min(365, prePrTempDaysIn5y * 0.5)
totalCitizenshipDays = prPhysicalDaysIn5y + prePrCredit
citizenshipEligible = (totalCitizenshipDays >= 1095) and (prPhysicalDaysIn5y >= 730)
prObligationMet = (prPhysicalDaysIn5y >= 730)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (1,095 PR days, 0 pre-PR -> Total 1,095 -> Citizenship & PR eligible)**: `prPhysicalDaysIn5y=1095, prePrTempDaysIn5y=0, totalCitizenshipDays=1095, citizenshipEligible=true, prObligationMet=true` (S1).
2. **Case 2 (730 PR days + 730 pre-PR -> 365 credit -> Total 1,095 -> Eligible)**: `prPhysicalDaysIn5y=730, prePrTempDaysIn5y=730, prePrCredit=365, totalCitizenshipDays=1095, citizenshipEligible=true` (S1).
3. **Case 3 (730 PR days + 1,000 pre-PR -> pre-PR capped at 365 -> Total 1,095 -> Eligible)**: `prPhysicalDaysIn5y=730, prePrTempDaysIn5y=1000, prePrCredit=365, totalCitizenshipDays=1095, citizenshipEligible=true` (S1).
4. **Case 4 (700 PR days + 800 pre-PR -> 700 + 365 = 1,065 < 1,095 -> Ineligible for both)**: `prPhysicalDaysIn5y=700, prePrTempDaysIn5y=800, totalCitizenshipDays=1065, citizenshipEligible=false, prObligationMet=false` (S1, S2).
5. **Case 5 (730 PR days, 0 pre-PR -> PR obligation met, Citizenship ineligible by 365 days)**: `prPhysicalDaysIn5y=730, prePrTempDaysIn5y=0, citizenshipEligible=false, prObligationMet=true` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Canada IRCC 1,095-day citizenship rule (max 365 pre-PR half-day credit) and 730-day PR residency obligation across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | R0 read-only runtime audit confirmed MATCH across all 5 spot checks (calc.js implements IRPA s.28 730-day PR rule and Citizenship Act s.5(1)(c) 1,095-day/365-credit rule); upgraded to R0-VERIFIED. | S1, S2 |
