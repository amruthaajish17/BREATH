# Clinical Asthma Attack Labels Report (Step 2 - Tasks B3/B5)

## Objective & Clinical Rationale
Since the AAMOS-00 dataset contains no explicit ground-truth 'attack' column, exacerbations are identified via a composite clinical definition combining physiological drops, rescue medication surge, and acute care escalations.

## Rule Definitions & Constants
- **PEF Drop Rule (`PEF_DROP_THRESHOLD = 0.8`):** The day's lowest `pef_max` drops below 80% of personal best `pef_best`. Fallback: If `pef_best` is missing, 80% of `max_pef_expected` is used.
- **Rescue Inhaler Surge Rule (`DAILY_RELIEF_BAND_THRESHOLD = 5`, `SMART_INHALER_PUFF_THRESHOLD = 5`):** Self-reported daily relief band is 5+ (indicative of 5-6+ puffs) OR smart inhaler logs >= 5 rescue puffs.
- **Weekly Escalation Rule (`WEEKLY_LOOKBACK_DAYS = 7`, `ORAL_STEROID_ESCALATION_VALUE = 3`):** Weekly questionnaire reports an ER visit, hospital admission, or oral corticosteroids 'more than usual'; retroactively attributed to the preceding 7 days.

## Cohort-Wide Label Distribution
- **Total Evaluated Patient-Days:** 1,850
- **Positive Attack Days:** 863 (46.65%)
- **Non-Attack Days:** 987 (53.35%)

### Individual Rule Trigger Counts
- PEF Rule Fired: 463 days
- Relief Rule Fired: 348 days
- Weekly Escalation Rule Fired: 226 days

### Rule Overlap Matrix
| Category | Day Count | % of All Attacks |
|---|---|---|
| PEF Only | 392 | 45.4% |
| Relief Only | 212 | 24.6% |
| Weekly Only | 99 | 11.5% |
| PEF + Relief | 33 | 3.8% |
| PEF + Weekly | 24 | 2.8% |
| Relief + Weekly | 89 | 10.3% |
| All Three Rules Fired | 14 | 1.6% |
| **Total Attack Days** | **863** | **100.0%** |

## Patient-Level Attack Rates
| Patient (`user_key`) | Total Days | Attack Days | Attack Rate (%) |
|---|---|---|---|
| 113 | 173 | 78 | 45.1% |
| 190 | 163 | 153 | 93.9% |
| 217 | 2 | 0 | 0.0% |
| 278 | 13 | 4 | 30.8% |
| 294 | 185 | 144 | 77.8% |
| 328 | 22 | 2 | 9.1% |
| 343 | 176 | 81 | 46.0% |
| 398 | 26 | 0 | 0.0% |
| 447 | 99 | 71 | 71.7% |
| 454 | 10 | 0 | 0.0% |
| 473 | 153 | 27 | 17.6% |
| 514 | 124 | 35 | 28.2% |
| 562 | 26 | 4 | 15.4% |
| 625 | 68 | 9 | 13.2% |
| 701 | 138 | 67 | 48.6% |
| 702 | 149 | 4 | 2.7% |
| 748 | 5 | 2 | 40.0% |
| 764 | 30 | 0 | 0.0% |
| 808 | 54 | 19 | 35.2% |
| 867 | 54 | 40 | 74.1% |
| 917 | 21 | 2 | 9.5% |
| 939 | 159 | 121 | 76.1% |

### Patients with Zero Attack Days
Patients without any triggered attack days: `[217, 398, 454, 764]`.
Note: Patients 217 and 454 had very brief study durations (2 and 10 days respectively). Patients 398 and 764 exhibited mild, well-controlled asthma throughout their observation periods.

## Clinical Judgment & Class Imbalance Note
The 46.6% overall attack rate reflects ambulatory capture of mild-to-moderate exacerbations (e.g. episodic PEF drops and relief puffs) rather than solely acute emergency hospitalizations. Thresholds are strictly preserved without synthetic tuning to maintain clinical veracity.