# BREATH Frontend Application

**BREATH — Biometric Real-time Early Asthma Threat Handler**

This directory contains the React + TypeScript + Vite frontend for the BREATH respiratory monitoring platform, connecting the patient portal, caregiver portal, smartwatch simulator, and clinical reporting workflows.

## Tech Stack

- **Framework:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS v4 + CSS custom properties (`src/index.css`)
- **State Management:** Zustand (`src/store/useBreathStore.ts`)
- **Data Fetching:** TanStack React Query
- **Routing:** React Router v7 (`src/App.tsx`)
- **PDF Generation:** `@react-pdf/renderer`
- **Icons:** `lucide-react`

## Implemented Features

### 1. Personalised Theme System (`src/theme/`)
- Five distinct visual themes with light and dark mode tokens, gradients, and lightweight non-interactive SVG illustrations:
  - **Ocean Calm** (`ocean`)
  - **Forest Green** (`forest`)
  - **Sunset Glow** (`sunset`)
  - **Rose Pink** (`rose`)
  - **Midnight Purple** (`purple`)
- Independent semantic safety tokens (`--status-ok`, `--status-watch`, `--status-alert`, `--status-offline`) that are never overridden by personalisation.
- **Simplified High-Contrast Mode** (`AccessibilityOverride.tsx`) that removes decorative illustrations and gradients for clinical legibility.
- Live **Theme Gallery** (`ThemeGallery.tsx`, `ThemePreviewCard.tsx`, `LiveDashboardPreview.tsx`) with Light / Dark / System mode switching and `localStorage` persistence.

### 2. Expanded Settings (`src/features/patient/PatientSettingsV2.tsx` & `settings/`)
- **Guides & Support:** Searchable support hub (`SupportSearch.tsx`, `TroubleshootingGuide.tsx`), structured help articles (`HelpArticle.tsx`), expandable FAQ accordion (`FAQAccordion.tsx`), and validated issue reporting (`IssueReportForm.tsx`).
- **Privacy & Data:** Granular caregiver permission management (`DataSharingCard.tsx`, `CaregiverPermissionEditor.tsx`), consent controls & history (`ConsentCard.tsx`, `ConsentHistory.tsx`), and data/storage management (`StorageManagementCard.tsx`, `DataExportDialog.tsx`, `DestructiveActionDialog.tsx`).
- **Edit Profile:** Separated patient and caregiver profile forms (`EditProfileForm.tsx`) with selectable asthma trigger chips (`TriggerSelector.tsx`).
- **Device Actions:** Multi-step pairing wizard (`DevicePairingWizard.tsx`), live device diagnostics (`DeviceDiagnostics.tsx`), rename, and unpair confirmation.

### 3. Clinical Health Reports (`src/features/reports/`)
- **Health Reports Dashboard** (`HealthReportsPage.tsx`): Weekly, Monthly, and Custom date-range selection, summary metrics, configurable report sections, and report history.
- **Report Aggregation** (`reportService.ts`): Strict date-range filtering, valid-only risk distribution denominators, and neutral previous-period comparisons.
- **Clinical A4 PDF** (`ClinicalPdfDocument.tsx`, `ReportPreview.tsx`): Standalone `@react-pdf/renderer` A4 PDF document with pure white clinical styling, vector SVG trend charts, Pulmonologist's Notes section, and unified Preview / Download / Print / Share actions.

### 4. ML Repository Integration (`src/ml/` & `src/features/patient/`)
- **Compact Model Contract** (`src/ml/contracts.ts`): Exact 12-feature ordering and units matching `export/feature_order.json` and `export/risk_model.h` (`hr_mean`, `hr_min`, `hr_max`, `temperature`, `humidity`, `pressure`, `pm2_5`, `aqi`, `pef_pct_personal_best`, `pef_pct_roll3_mean`, `total_relief_puffs`, `total_steps`).
- **Respiratory Journal** (`RespiratoryJournal.tsx`): Manual peak flow (PEF), personal best PEF, relief inhaler puffs, symptoms, and triggers, kept distinct from digital spirometer/inhaler telemetry.
- **Risk Engine & Personalisation** (`RiskEnginePage.tsx`): Displays active population model, calibration state, and the 12-feature compact contract while separating immediate physiological safety alerts from next-day ML risk predictions.

## Development & Verification

```bash
npm install
npm run dev
npx tsc -b
```
