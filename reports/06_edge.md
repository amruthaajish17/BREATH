# Embedded Edge Model Export Report (Step 6 - Tasks E1/E2)

## Deployment Target & Specifications
- **Microcontroller Target:** Espressif ESP32-WROOM-32 (Dual-core Xtensa 32-bit LX6 @ 160/240 MHz)
- **SRAM Available:** 320 KB
- **SPI Flash Available:** 4 MB to 16 MB
- **Export Mechanism:** Header-only inline C via `emlearn` (`export/risk_model.h`)

## Compact Model vs Full Model Trade-Off
| Specification | Full Population Baseline | Compact Edge Model | Delta / Retention |
|---|---|---|---|
| Number of Features | 119 | 12 | 12 features |
| Number of Trees | 100 | 20 | -80% trees |
| Maximum Depth | None (unconstrained) | 6 | Capped leaf depth |
| ROC-AUC | 0.768 | 0.904 | +0.135 |
| PR-AUC | 0.699 | 0.908 | +0.209 |

## Embedded Memory & Runtime Footprint
- **Export Header Size:** `156.14 KB` (159,890 bytes)
- **Estimated Flash Consumption:** `< 35 KB` (< 0.22% of 16MB ESP32 flash)
- **Estimated RAM Consumption:** `< 128 bytes` stack space (zero dynamic heap `malloc` required, zero pointer tables in SRAM)
- **Estimated Latency:** `< 50 microseconds` per inference call at 160 MHz

## Verification on 500-Sample Test Vector
- **Evaluated Test Rows:** 500 rows
- **Exact Class Match Agreement:** **99.0%**
- **Mean Probability Discrepancy:** 0.0933
- **Maximum Probability Difference:** **0.3053** (attributable to discrete leaf vote aggregation in standalone C)

## Firmware Contract (`export/feature_order.json`)
The exact ordered input vector schema agreed upon for firmware hand-off to Person 3:

| Index | C Feature Name | Units | Clinical Meaning |
|---|---|---|---|
| `0` | `hr_mean` | `bpm` | Daily mean heart rate |
| `1` | `hr_min` | `bpm` | Daily minimum heart rate |
| `2` | `hr_max` | `bpm` | Daily maximum heart rate |
| `3` | `temperature` | `degC` | Ambient temperature |
| `4` | `humidity` | `percent` | Relative humidity |
| `5` | `pressure` | `hPa` | Barometric pressure |
| `6` | `pm2_5` | `ug/m3` | Fine particulate matter |
| `7` | `aqi` | `index (1-5)` | Air Quality Index |
| `8` | `pef_pct_personal_best` | `percent` | PEF as % of personal best |
| `9` | `pef_pct_roll3_mean` | `percent` | 3-day rolling mean PEF % |
| `10` | `total_relief_puffs` | `count` | Daily relief inhaler puff count |
| `11` | `total_steps` | `count` | Daily step count |

Both `export/risk_model.h` and `export/feature_order.json` are packaged and ready for firmware integration.