export interface HelpArticleStep {
  title: string;
  detail: string;
}

export interface HelpArticleTableRow {
  symptom: string;
  cause: string;
  action: string;
}

export interface HelpArticleData {
  id: string;
  title: string;
  category: 'Getting Started' | 'Device & Sync' | 'Monitoring' | 'Troubleshooting';
  description: string;
  keywords: string[];
  statusBadge?: { label: string; tone: 'ok' | 'watch' | 'alert' | 'neutral' };
  sections: {
    heading: string;
    paragraphs: string[];
    steps?: HelpArticleStep[];
    table?: HelpArticleTableRow[];
  }[];
  relatedIds: string[];
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export const FAQ_ITEMS: FAQItem[] = [
  {
    id: 'faq-1',
    category: 'Monitoring',
    question: 'Does BREATH replace my rescue inhaler or emergency care?',
    answer:
      'No. BREATH is a continuous respiratory monitoring aid designed to help you and your caregivers spot trends early. Always follow your clinician-prescribed asthma action plan and call emergency services if you experience severe breathing difficulty.',
  },
  {
    id: 'faq-2',
    category: 'Device',
    question: 'How often does the BREATH Watch sync my vitals?',
    answer:
      'When connected to Wi-Fi or Bluetooth, the watch syncs readings automatically every few minutes. If your connection drops, readings are stored locally on the watch and uploaded once connectivity returns.',
  },
  {
    id: 'faq-3',
    category: 'Baselines',
    question: 'Why does my personal baseline take a few days to calibrate?',
    answer:
      'Everyone’s resting heart rate, SpO2, and respiratory rate vary slightly. BREATH observes your quiet resting periods over several days to establish an accurate personal range before flagging subtle deviations.',
  },
  {
    id: 'faq-4',
    category: 'Privacy',
    question: 'Who can see my health readings and alerts?',
    answer:
      'Only you and caregivers you have explicitly authorised in Privacy & Data can view your readings. You can adjust granular permissions or revoke access at any time.',
  },
  {
    id: 'faq-5',
    category: 'Offline',
    question: 'What happens if my phone or browser goes offline?',
    answer:
      'BREATH caches your latest readings locally so you can still review recent trends. Changes made offline are queued and synchronised when your connection is restored.',
  },
];

export const HELP_ARTICLES: HelpArticleData[] = [
  {
    id: 'faq',
    title: 'Frequently Asked Questions',
    category: 'Getting Started',
    description: 'Answers to common questions about monitoring, baselines, privacy, and offline behaviour.',
    keywords: ['faq', 'questions', 'help', 'inhaler', 'sync', 'privacy'],
    sections: [
      {
        heading: 'Overview',
        paragraphs: [
          'Browse common questions about how BREATH monitors your respiratory health, manages your personal baseline, and protects your data.',
        ],
      },
    ],
    relatedIds: ['watch-pairing', 'understanding-risk-alerts', 'understanding-baselines'],
  },
  {
    id: 'watch-pairing',
    title: 'Watch pairing guide',
    category: 'Device & Sync',
    description: 'Step-by-step instructions to prepare, pair, and verify your BREATH Watch.',
    keywords: ['pair', 'watch', 'bluetooth', 'setup', 'code', 'connect'],
    statusBadge: { label: 'Setup Guide', tone: 'ok' },
    sections: [
      {
        heading: 'Before you begin',
        paragraphs: [
          'Ensure your BREATH Watch has at least 20% battery and is within 2 metres of your phone or computer.',
        ],
        steps: [
          {
            title: 'Wake the watch',
            detail: 'Press and hold the side button for 3 seconds until the pairing code appears on the watch screen.',
          },
          {
            title: 'Configure Wi-Fi',
            detail: 'Select your 2.4 GHz home Wi-Fi network in the Device Pairing Wizard so the watch can sync independently.',
          },
          {
            title: 'Enter the 6-digit pairing code',
            detail: 'Type the code shown on your watch into BREATH and wait for connection verification.',
          },
        ],
      },
    ],
    relatedIds: ['wifi-troubleshooting', 'missing-stale-data'],
  },
  {
    id: 'wifi-troubleshooting',
    title: 'Wi-Fi troubleshooting',
    category: 'Troubleshooting',
    description: 'Resolve watch Wi-Fi dropouts, weak signal strength, and network credential errors.',
    keywords: ['wifi', 'wi-fi', 'network', 'disconnected', 'signal', 'router'],
    statusBadge: { label: 'Connectivity', tone: 'watch' },
    sections: [
      {
        heading: 'Common Wi-Fi issues',
        paragraphs: [
          'The BREATH Watch connects to 2.4 GHz WPA2/WPA3 networks. 5 GHz-only networks and captive-portal public Wi-Fi are not supported.',
        ],
        table: [
          {
            symptom: 'Watch cannot find network',
            cause: 'Router is broadcasting 5 GHz only',
            action: 'Enable 2.4 GHz band on your router or use a mobile hotspot.',
          },
          {
            symptom: 'Frequent disconnections',
            cause: 'Weak signal (-75 dBm or lower)',
            action: 'Move closer to the router or check for thick wall interference.',
          },
          {
            symptom: 'Authentication failed',
            cause: 'Incorrect Wi-Fi password',
            action: 'Re-enter your Wi-Fi credentials in Device Settings.',
          },
        ],
      },
    ],
    relatedIds: ['watch-pairing', 'missing-stale-data'],
  },
  {
    id: 'notification-troubleshooting',
    title: 'Notification troubleshooting',
    category: 'Troubleshooting',
    description: 'Ensure critical respiratory alerts and caregiver messages reach you promptly.',
    keywords: ['notifications', 'alerts', 'push', 'sound', 'quiet hours', 'browser'],
    sections: [
      {
        heading: 'Checking browser & device permissions',
        paragraphs: [
          'Critical health alerts are never silently suppressed by quiet hours, but browser or OS-level blocks can prevent delivery.',
        ],
        steps: [
          {
            title: 'Allow browser notifications',
            detail: 'Check your browser site settings and ensure Notifications are set to Allow for BREATH.',
          },
          {
            title: 'Disable Focus / Do Not Disturb overrides',
            detail: 'Add BREATH or your browser to your device’s allowed apps during Focus mode.',
          },
          {
            title: 'Send a test notification',
            detail: 'Use Settings → Notifications → Send Test Notification to confirm delivery.',
          },
        ],
      },
    ],
    relatedIds: ['understanding-risk-alerts', 'faq'],
  },
  {
    id: 'understanding-risk-alerts',
    title: 'Understanding risk alerts',
    category: 'Monitoring',
    description: 'Learn what Stable, Elevated Risk, and Critical Alert states mean and how to respond.',
    keywords: ['risk', 'alert', 'critical', 'elevated', 'amber', 'red', 'spo2'],
    statusBadge: { label: 'Clinical Safety', tone: 'alert' },
    sections: [
      {
        heading: 'Semantic safety states',
        paragraphs: [
          'BREATH uses consistent, theme-independent safety colours and icons so you can recognise your status immediately.',
        ],
        table: [
          {
            symptom: 'Stable (Green)',
            cause: 'Vitals within personal baseline',
            action: 'Continue routine monitoring.',
          },
          {
            symptom: 'Elevated Risk (Amber)',
            cause: 'Sustained drift from baseline',
            action: 'Rest, check your environment, and review your asthma action plan.',
          },
          {
            symptom: 'Critical Alert (Red)',
            cause: 'Significant SpO2 drop or distress pattern',
            action: 'Follow emergency instructions, use rescue medication if prescribed, and contact help.',
          },
        ],
      },
    ],
    relatedIds: ['understanding-baselines', 'notification-troubleshooting'],
  },
  {
    id: 'understanding-baselines',
    title: 'Understanding personal baselines',
    category: 'Monitoring',
    description: 'How BREATH learns your normal resting SpO2, heart rate, and breathing patterns.',
    keywords: ['baseline', 'calibration', 'personal', 'spo2', 'heart rate', 'respiratory'],
    sections: [
      {
        heading: 'Why personalisation matters',
        paragraphs: [
          'Standard clinical thresholds do not always reflect an individual’s normal resting physiology. BREATH builds a personalised baseline from your quiet resting readings.',
          'Self-reported profile notes (such as triggers or medication) are stored for your reference and are not automatically fed into the machine learning model.',
        ],
      },
    ],
    relatedIds: ['understanding-risk-alerts', 'missing-stale-data'],
  },
  {
    id: 'missing-stale-data',
    title: 'Missing or stale data',
    category: 'Troubleshooting',
    description: 'What to do when readings show as unavailable, poor signal, or out of date.',
    keywords: ['missing', 'stale', 'offline', 'no contact', 'sensor', 'gap'],
    statusBadge: { label: 'Data Quality', tone: 'neutral' },
    sections: [
      {
        heading: 'Common causes of missing readings',
        paragraphs: [
          'Optical SpO2 and heart-rate sensors require snug skin contact. Loose straps, cold fingers, or rapid movement can temporarily pause valid readings.',
        ],
        steps: [
          {
            title: 'Check watch fit',
            detail: 'Wear the watch snugly one finger-width above your wrist bone.',
          },
          {
            title: 'Clean the sensor window',
            detail: 'Wipe the underside of the watch with a soft, dry cloth.',
          },
          {
            title: 'Trigger a manual sync',
            detail: 'Open Device Settings and select Sync Now to upload any pending local records.',
          },
        ],
      },
    ],
    relatedIds: ['wifi-troubleshooting', 'watch-pairing'],
  },
  {
    id: 'report-issue',
    title: 'Report an issue',
    category: 'Troubleshooting',
    description: 'Submit a bug report, connectivity issue, or feedback to the BREATH support team.',
    keywords: ['report', 'issue', 'bug', 'support', 'feedback', 'contact'],
    sections: [
      {
        heading: 'Before submitting',
        paragraphs: [
          'Please include a clear description of what happened. Non-sensitive diagnostics (such as app version and connection state) can be attached optionally.',
        ],
      },
    ],
    relatedIds: ['wifi-troubleshooting', 'missing-stale-data'],
  },
];
