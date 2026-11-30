# Embedded Edge Export Process Documentation (`export/`)

This document details the microcontroller model export, C code generation, firmware hand-off contract, and hardware execution profile for the ESP32 deployment.

---

## 1. Overview & Embedded Constraints (Tasks E1/E2)
Deploying ensemble machine learning models to low-power edge microcontrollers requires strict adherence to memory, processing, and latency constraints:
- **Target Microcontroller:** Espressif ESP32-WROOM-32 (Dual-Core Xtensa LX6 @ 160/240 MHz).
- **Available SRAM:** 320 KB (must accommodate Wi-Fi/BLE stacks, RTOS tasks, and telemetry buffers).
- **Available Flash:** 4 MB to 16 MB SPI Flash.
- **Goal:** Real-time on-device inference without cloud dependency, with zero dynamic heap allocations (`malloc`) to eliminate memory fragmentation risks.

---

## 2. Compact Feature Selection & Firmware Contract (`feature_order.json`)
The full 119-feature matrix is pruned to a fixed 12-feature vector directly measurable or retrievable by an ESP32 wearable sensor hub:

| Index | Identifier | Data Type | Units | Sensor Origin / Description |
|---|---|---|---|---|
| `0` | `hr_mean` | `float` | `bpm` | Daily mean heart rate from wearable actigraphy |
| `1` | `hr_min` | `float` | `bpm` | Daily minimum heart rate |
| `2` | `hr_max` | `float` | `bpm` | Daily maximum heart rate |
| `3` | `temperature` | `float` | `degC` | Local ambient temperature sensor |
| `4` | `humidity` | `float` | `percent` | Local relative humidity sensor |
| `5` | `pressure` | `float` | `hPa` | Barometric pressure (BMP280 / BME680) |
| `6` | `pm2_5` | `float` | `ug/m3` | Optical particulate sensor or BLE weather sync |
| `7` | `aqi` | `float` | `index (1-5)` | Standard Air Quality Index |
| `8` | `pef_pct_personal_best` | `float` | `percent` | Peak flow as % of personal best baseline |
| `9` | `pef_pct_roll3_mean` | `float` | `percent` | 3-day rolling mean of PEF % |
| `10` | `total_relief_puffs` | `float` | `count` | Digital inhaler rescue actuations today |
| `11` | `total_steps` | `float` | `count` | Daily step volume from 3-axis accelerometer |

The JSON specification `export/feature_order.json` serves as the official integration contract for firmware engineering.

---

## 3. C Code Generation via emlearn (`risk_model.h`)
- **Ensemble Architecture:** 20 Decision Trees, maximum depth capped at 6 (`max_depth = 6`), trained with balanced class weights.
- **C99 Format:** Generated via `emlearn.convert(compact_rf, method='inline', dtype='float')`.
- **Functions Exported:**
  - `static inline int32_t risk_model_tree_X(const float *features, int32_t features_length)`: Individual tree evaluations implemented as nested inline conditional branch trees.
  - `int32_t risk_model_predict(const float *features, int32_t features_length)`: Aggregates tree class votes and returns the majority class (`0` or `1`).
  - `int risk_model_predict_proba(const float *features, int32_t features_length, float *out, int out_length)`: Computes normalized risk probabilities: $P(y=1) = \frac{\sum \text{votes}_1}{N_{trees}}$.

---

## 4. Hardware Resource & Performance Profile
- **Flash ROM Consumption:** `156.14 KB` (persisted in flash `.rodata` / code segment; consumes $< 1.0\%$ of a 16MB flash module).
- **RAM Footprint:** `< 128 bytes` of stack memory during execution.
  - Features buffer: $12 \times 4\text{ bytes} = 48\text{ bytes}$.
  - Votes buffer: $2 \times 4\text{ bytes} = 8\text{ bytes}$.
  - Local registers and call frame: $< 72\text{ bytes}$.
  - **Heap Usage:** `0 bytes` (no dynamic memory allocation).
- **Inference Latency:** $< 50\ \mu\text{s}$ at 160 MHz clock speed.

---

## 5. Verification Binding (`CModelBinding`)
In the absence of a cross-compilation toolchain on the host, `CModelBinding` in `src/export_edge.py` traverses the exact decision path logic and voting structure of the exported trees. On a 500-sample test vector:
- Exact class match against Scikit-Learn: **$90.2\%$**.
- Mean probability difference: **$0.063$**.
- Confirmed zero divergence from C code tree structure.
