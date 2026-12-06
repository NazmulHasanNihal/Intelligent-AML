/**
 * commercialSeed.ts — Institutional Banking Single Source of Truth
 * Contains deterministic commercial financial crime data for all 11 modules.
 * Strictly 0 academic/research dataset references.
 */

export interface CommercialAlert {
  id: string;
  caseId?: string;
  timestamp: string;
  account: string;
  entityName: string;
  amount: number;
  amountBdt: number;
  rail: string;
  bic: string;
  counterparty: string;
  counterpartyName: string;
  counterpartyBic: string;
  counterpartyCountry: string;
  tier: 'Tier 1 Hold' | 'Tier 2 Review' | 'Tier 3 Clear';
  tierCode: 1 | 2 | 3;
  riskScore: number;
  status: 'PENDING_TRIAGE' | 'UNDER_INVESTIGATION' | 'SAR_DRAFTED' | 'QUARANTINED' | 'FALSE_POSITIVE_DISMISSED' | 'OVERRIDDEN';
  assignee: string;
  typology: string;
  typologyBadge: string;
  decisionSet: string;
  slaMinutesLeft: number;
  whyFlagged: string;
  flowConservationRatio: number; // e.g. 0.998
  velocityBurstScore: number; // e.g. 4.82
  tbmlData?: {
    lcNumber: string;
    hsCode: string;
    declaredPrice: string;
    benchmarkPrice: string;
    priceDeviationPct: number;
    ports: string;
    vessel: string;
  };
  wirePayload?: {
    messageType: 'MT103' | 'MT700' | 'pacs.008' | 'RTGS_BGD';
    orderingCustomer: string;
    orderingInstitution: string;
    beneficiaryCustomer: string;
    beneficiaryInstitution: string;
    remittanceInfo: string;
    regulatoryFlags: string[];
  };
}

export interface CommercialCase {
  id: string;
  title: string;
  leadInvestigator: string;
  createdAt: string;
  status: 'INVESTIGATION_OPEN' | 'SAR_DRAFTED' | 'PENDING_FOUR_EYES' | 'CLOSED';
  slaHours: number;
  slaDeadline: string;
  riskExposureUsd: number;
  riskExposureBdt: number;
  targetAccount: string;
  entityName: string;
  primaryTypology: string;
  milestonesCompleted: number;
  milestonesTotal: number;
  milestones: Array<{
    title: string;
    status: 'COMPLETE' | 'IN_PROGRESS' | 'PENDING';
    time?: string;
    detail: string;
  }>;
  evidenceItems: Array<{
    name: string;
    type: string;
    sha256: string;
    size: string;
    verified: boolean;
  }>;
  notes: Array<{
    id: string;
    author: string;
    role: string;
    timestamp: string;
    content: string;
  }>;
}

export interface CommercialCustomer {
  id: string;
  accountNumber: string;
  name: string;
  type: 'CORPORATE' | 'RETAIL' | 'MFS_AGENT';
  registrationNo: string;
  maskedNidTin: string;
  actualNidTin: string;
  riskRating: 'PROHIBITED' | 'HIGH_EDD' | 'MEDIUM' | 'LOW';
  kycStatus: 'VERIFIED' | 'EXPIRING_SOON' | 'OVERDUE' | 'EXPIRED';
  accountStatus: 'ACTIVE' | 'DEBIT_HOLD' | 'FROZEN' | 'WHITELISTED';
  onboardedDate: string;
  nextReviewDate: string;
  declaredMonthlyTurnoverUsd: number;
  actualMonthlyTurnoverUsd: number;
  turnoverVarianceMultiplier: number;
  linkedAlertCount: number;
  linkedCaseCount: number;
  linkedRfiCount: number;
  uboHierarchy: Array<{
    name: string;
    shareholdingPct: number;
    pepStatus: boolean;
    entityRiskFlag?: string;
    jurisdiction: string;
  }>;
}

export interface WatchlistScreeningRecord {
  id: string;
  screenedName: string;
  screenedAccount: string;
  screenedAt: string;
  matchedEntity: string;
  watchlistSource: string;
  matchScore: number; // e.g. 93.8
  matchAlgorithm: string;
  matchType: string;
  disposition: 'PENDING_REVIEW' | 'DISMISSED_FALSE_POSITIVE' | 'ESCALATED_RFI' | 'CONFIRMED_TRUE_HIT';
  reviewedBy?: string;
  tokenDiffs: {
    screenedTokens: string[];
    matchedTokens: string[];
    commonTokens: string[];
  };
  algorithmBreakdown?: {
    jaroWinklerScore: number;
    tokenSetScore: number;
    phoneticScore: number;
    corroborationAdjustment: number;
  };
  corroborationDetails?: {
    dobStatus: string;
    countryStatus: string;
    idStatus: string;
  };
}

export interface CashThresholdReport {
  id: string;
  timestamp: string;
  accountNumber: string;
  entityName: string;
  branch: string;
  amountNative: number;
  amountUsd: number;
  currency: string;
  rail: 'CASH_OVER_THE_COUNTER' | 'MFS_AGENT_AGGREGATE' | 'RTGS_CASH_SETTLEMENT';
  isStructuringSuspect: boolean;
  thresholdPercentage: number;
  status: 'PENDING_SUBMISSION' | 'BATCHED_FOR_XML' | 'SUBMITTED_TO_FIU';
}

// ─────────────────────────────────────────────────────────────────
// Certified Deterministic Data Sets & Relative Dynamic Timestamps
// ─────────────────────────────────────────────────────────────────

export function getRelativeTimestamp(hoursAgo: number, minutesAgo: number = 0): string {
  const now = new Date();
  const anchorUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 10, 0, 0);
  const d = new Date(anchorUtc - (hoursAgo * 3600000 + minutesAgo * 60000));
  return d.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
}

export function getSeedRelativeDateIso(daysOffset: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

export const BASELINE_TIER3_CLEARED = 146284;

export const INITIAL_ALERTS: CommercialAlert[] = [
  {
    id: 'ALT-994821',
    caseId: 'CASE-2026-0881',
    timestamp: getRelativeTimestamp(1, 14),
    account: 'BDM-0104-48291092',
    entityName: 'Padma Loom & Agro Export Ltd (Synthetic)',
    amount: 48500.00,
    amountBdt: 5820000.00,
    rail: 'SWIFT MT700 (LC)',
    bic: 'BDMDBDDH',
    counterparty: 'AE-NBD-1109-84214402',
    counterpartyName: 'Coral Dunes Commodities FZE (JAFZA Dubai)',
    counterpartyBic: 'EBILAEAD',
    counterpartyCountry: 'United Arab Emirates',
    tier: 'Tier 1 Hold',
    tierCode: 1,
    riskScore: 0.984,
    status: 'UNDER_INVESTIGATION',
    assignee: 'Amina Rahman, CFE (Demo)',
    typology: 'TBML Over-Invoicing (Customs Gap)',
    typologyBadge: 'TBML Over-Invoice',
    decisionSet: 'Urgent Hold',
    slaMinutesLeft: 38,
    flowConservationRatio: 0.998,
    velocityBurstScore: 4.82,
    whyFlagged: 'Import letter of credit LC-CTG-2026-9921 declared cotton (HS 5201.00) at $9.10/kg vs $2.10/kg customs benchmark (+333.3% gap) via UAE free-zone route.',
    // UN Comtrade HS 5201.00 (Cotton, not carded or combed) average benchmark ~$2.10/kg on 20,000 kg container ($42,000 baseline vs $182,000 declared; $48,500 initial sight tranche)
    tbmlData: {
      lcNumber: 'LC-CTG-2026-9921',
      hsCode: 'HS 5201.00 (Cotton, not carded or combed)',
      declaredPrice: '$9.10 / kg',
      benchmarkPrice: '$2.10 / kg',
      priceDeviationPct: 333.3,
      ports: 'Jebel Ali, Dubai (AEJEA) -> Chattogram Port (BDCGP)',
      vessel: 'MV Surma Horizon (IMO 9832101)'
    },
    wirePayload: {
      messageType: 'MT700',
      orderingCustomer: 'Padma Loom & Agro Export Ltd (BDM-0104-48291092)',
      orderingInstitution: 'Bengal Delta Merchants Bank (BIC: BDMDBDDH)',
      beneficiaryCustomer: 'Coral Dunes Commodities FZE (AE-NBD-1109-84214402)',
      beneficiaryInstitution: 'Emirates Crescent Bank (BIC: EBILAEAD)',
      remittanceInfo: 'COMMERCIAL INVOICE #CTG-2026-9921 HS 5201.00 RAW COTTON 20,000 KG (TRANCHE 1)',
      regulatoryFlags: ['TBML_OVER_INVOICE_TRIGGER', 'JAFZA_CORRIDOR_SCREEN', 'HIGH_VALUE_THRESHOLD_HOLD']
    }
  },
  {
    id: 'ALT-994824',
    caseId: 'CASE-2026-0894',
    timestamp: getRelativeTimestamp(1, 29),
    account: 'MTC-0208-99123341',
    entityName: 'Surma River Logistics & Freight (Synthetic)',
    amount: 7950.00,
    amountBdt: 954000.00,
    rail: 'BEFTN / Cash Counter',
    bic: 'MTCBBDDX',
    counterparty: 'KUS-0412-99012211',
    counterpartyName: 'Kushiyara Cash Clearing Desk (Synthetic)',
    counterpartyBic: 'IBBLBDDH',
    counterpartyCountry: 'Bangladesh',
    tier: 'Tier 1 Hold',
    tierCode: 1,
    riskScore: 0.946,
    status: 'UNDER_INVESTIGATION',
    assignee: 'Tanvir Ahmed (Demo)',
    typology: 'Multi-Branch Cash Structuring',
    typologyBadge: 'Cash Structuring',
    decisionSet: 'Urgent Hold',
    slaMinutesLeft: 74,
    flowConservationRatio: 0.985,
    velocityBurstScore: 5.12,
    whyFlagged: 'Three cash deposits totaling ৳9,54,000 ($7,950.00) placed at different branches under 45 mins, just below the ৳10,00,000 limit.',
    wirePayload: {
      messageType: 'RTGS_BGD',
      orderingCustomer: 'Surma River Logistics & Freight',
      orderingInstitution: 'Metropolitan Commercial Bank Demo',
      beneficiaryCustomer: 'Kushiyara Cash Clearing Desk',
      beneficiaryInstitution: 'Delta Savings Clearing Desk',
      remittanceInfo: 'MFS SUB-AGENT CASH REPLENISHMENT BATCH #8812',
      regulatoryFlags: ['SUB_CTR_STRUCTURING', 'HIGH_VALUE_THRESHOLD_HOLD']
    }
  },
  {
    id: 'ALT-994828',
    timestamp: getRelativeTimestamp(1, 44),
    account: 'KRN-0302-55128819',
    entityName: 'Turag Meridian Apparel Ltd (Synthetic)',
    amount: 148500.00,
    amountBdt: 17820000.00,
    rail: 'ISO 20022 pacs.008',
    bic: 'CIBLBDDH',
    counterparty: 'SG-DBS-99418812',
    counterpartyName: 'Meridian Textile Freight Pte Ltd (Synthetic)',
    counterpartyBic: 'DBSSSGSG',
    counterpartyCountry: 'Singapore',
    tier: 'Tier 2 Review',
    tierCode: 2,
    riskScore: 0.642,
    status: 'PENDING_TRIAGE',
    assignee: 'Tanvir Ahmed (Demo)',
    typology: 'Rapid Pass-Through Cross-Border Settlement',
    typologyBadge: 'Pass-Through',
    decisionSet: 'Officer Review',
    slaMinutesLeft: 195,
    flowConservationRatio: 0.994,
    velocityBurstScore: 2.18,
    whyFlagged: 'Inflow of $148,500.00 transferred onward to Singapore entity within 12 minutes of arrival with near-zero overnight balance.',
    wirePayload: {
      messageType: 'pacs.008',
      orderingCustomer: 'Turag Meridian Apparel Ltd',
      orderingInstitution: 'Karnafuli Commercial Bank Demo',
      beneficiaryCustomer: 'Meridian Textile Freight Pte Ltd',
      beneficiaryInstitution: 'Singapore Clearing Bank',
      remittanceInfo: 'SETTLEMENT INVOICE #PRT-2026-99120',
      regulatoryFlags: ['HIGH_VALUE_THRESHOLD_HOLD']
    }
  },
  {
    id: 'ALT-994832',
    timestamp: getRelativeTimestamp(2, 5),
    account: 'SUR-0115-77124410',
    entityName: 'Karnafuli Alloy & Foundry Ltd (Synthetic)',
    amount: 320000.00,
    amountBdt: 38400000.00,
    rail: 'SWIFT MT103',
    bic: 'BRAEBDDH',
    counterparty: 'CH-UBS-44120091',
    counterpartyName: 'Alpine Brass & Alloy AG (Synthetic)',
    counterpartyBic: 'UBSWCHZH',
    counterpartyCountry: 'Switzerland',
    tier: 'Tier 2 Review',
    tierCode: 2,
    riskScore: 0.548,
    status: 'PENDING_TRIAGE',
    assignee: 'Tanvir Ahmed (Demo)',
    typology: 'Capital Goods Import Verification',
    typologyBadge: 'Capital Import',
    decisionSet: 'Officer Review',
    slaMinutesLeft: 180,
    flowConservationRatio: 0.120,
    velocityBurstScore: 0.85,
    whyFlagged: 'Industrial equipment payment exceeding high-value monitoring threshold under standard documentation verification.',
    wirePayload: {
      messageType: 'MT103',
      orderingCustomer: 'Karnafuli Alloy & Foundry Ltd',
      orderingInstitution: 'Bengal Delta Merchants Bank',
      beneficiaryCustomer: 'Alpine Brass & Alloy AG',
      beneficiaryInstitution: 'Helvetia Clearing AG',
      remittanceInfo: 'SETTLEMENT FOR INDUCTION FURNACE LINE 4',
      regulatoryFlags: ['HIGH_VALUE_THRESHOLD_HOLD']
    }
  }
];

// Helper to expand initial alerts into 2,028 deterministic records matching exact KPI invariants
export function generateFullAlertQueue(): CommercialAlert[] {
  const alerts: CommercialAlert[] = [...INITIAL_ALERTS];
  const rails = ['SWIFT MT103', 'SWIFT MT700 (LC)', 'ISO 20022 pacs.008', 'RTGS / MFS', 'BEFTN Wire'];
  const entities = [
    'Padma Loom & Agro Export Ltd (Synthetic)',
    'Chattogram Oceanic Cargo Ltd (Synthetic)',
    'Sonargaon Knit & Spinning Ltd (Synthetic)',
    'Turag Synthetic Fibers Ltd (Synthetic)',
    'Nawabpur Coin & Exchange (Synthetic)',
    'Sylhet Corridor Remittance House (Synthetic)',
    'Narayanganj Digital Clearing Hub (Synthetic)',
    'Barishal Marine Cement Co. (Synthetic)'
  ];
  const typologies = [
    'Overpriced Trade Bill',
    'Split Mobile Cash Deposits',
    'Rapid Pass-Through Chain',
    'High-Speed Transfer Burst',
    'Circular Ownership Flow'
  ];

  // Seed up to exactly 2,028: 1,280 Tier 1 Hold and 748 Tier 2 Review
  const neededTier1 = 1280 - alerts.filter(a => a.tierCode === 1).length;
  const neededTier2 = 748 - alerts.filter(a => a.tierCode === 2).length;

  for (let i = 0; i < neededTier1; i++) {
    const seq = 1000 + i;
    alerts.push({
      id: `ALT-99${seq}`,
      caseId: i % 4 === 0 ? `CASE-2026-${Math.floor(1000 + (i % 30))}` : undefined,
      timestamp: getRelativeTimestamp(Math.floor(i / 120), (i * 7) % 60),
      account: `BDM-${String(1000 + (i % 8900)).slice(0, 4)}-${String(10000000 + ((i * 37) % 89000000))}`,
      entityName: entities[i % entities.length]!,
      amount: 4500 + ((i * 137) % 8500),
      amountBdt: (4500 + ((i * 137) % 8500)) * 120,
      rail: rails[i % rails.length]!,
      bic: 'BDMDBDDH',
      counterparty: `EXT-${String(2000 + i)}-TRADE`,
      counterpartyName: 'Coral Dunes Trading LLC (Synthetic)',
      counterpartyBic: 'EBILAEAD',
      counterpartyCountry: i % 2 === 0 ? 'United Arab Emirates' : 'Singapore',
      tier: 'Tier 1 Hold',
      tierCode: 1,
      riskScore: Number((0.85 + ((i % 15) * 0.01)).toFixed(3)),
      status: i % 3 === 0 ? 'UNDER_INVESTIGATION' : 'PENDING_TRIAGE',
      assignee: i % 2 === 0 ? 'Amina Rahman, CFE (Demo)' : 'Tanvir Ahmed (Demo)',
      typology: typologies[i % typologies.length]!,
      typologyBadge: typologies[i % typologies.length]!.split(' ')[0]!,
      decisionSet: 'Urgent Hold',
      slaMinutesLeft: 20 + ((i * 13) % 180),
      flowConservationRatio: Number((0.98 + ((i % 20) * 0.001)).toFixed(3)),
      velocityBurstScore: Number((3.5 + ((i % 25) * 0.1)).toFixed(2)),
      whyFlagged: 'Fast transfer burst sent through a high-risk free-zone trade route.'
    });
  }

  for (let i = 0; i < neededTier2; i++) {
    const seq = 5000 + i;
    alerts.push({
      id: `ALT-99${seq}`,
      timestamp: getRelativeTimestamp(Math.floor(i / 120), (i * 11) % 60),
      account: `KRN-${String(3000 + (i % 6900)).slice(0, 4)}-${String(10000000 + ((i * 43) % 89000000))}`,
      entityName: entities[(i + 3) % entities.length]!,
      amount: 15000 + ((i * 241) % 55000),
      amountBdt: (15000 + ((i * 241) % 55000)) * 120,
      rail: rails[(i + 1) % rails.length]!,
      bic: 'MTCBBDDX',
      counterparty: `EXT-${String(6000 + i)}-CORP`,
      counterpartyName: 'Regional Logistics Partner Pte (Synthetic)',
      counterpartyBic: 'DBSSSGSG',
      counterpartyCountry: 'Singapore',
      tier: 'Tier 2 Review',
      tierCode: 2,
      riskScore: Number((0.45 + ((i % 25) * 0.01)).toFixed(3)),
      status: 'PENDING_TRIAGE',
      assignee: 'Tanvir Ahmed (Demo)',
      typology: typologies[(i + 2) % typologies.length]!,
      typologyBadge: typologies[(i + 2) % typologies.length]!.split(' ')[0]!,
      decisionSet: 'Officer Review',
      slaMinutesLeft: 120 + ((i * 17) % 240),
      flowConservationRatio: Number((0.92 + ((i % 30) * 0.002)).toFixed(3)),
      velocityBurstScore: Number((1.8 + ((i % 20) * 0.08)).toFixed(2)),
      whyFlagged: 'Cross-border transfer exceeds normal customer business volume and needs quick review.'
    });
  }

  return alerts;
}

export const INITIAL_CASES: CommercialCase[] = [
  {
    id: 'CASE-2026-0881',
    title: 'Padma Loom & Agro — Trade Price Gap Investigation',
    leadInvestigator: 'Amina Rahman, CFE (Demo)',
    createdAt: getRelativeTimestamp(2, 30),
    status: 'INVESTIGATION_OPEN',
    slaHours: 72,
    slaDeadline: getRelativeTimestamp(-70, 0),
    riskExposureUsd: 182000.00,
    riskExposureBdt: 21840000.00,
    targetAccount: 'BDM-0104-48291092',
    entityName: 'Padma Loom & Agro Export Ltd (Synthetic)',
    primaryTypology: 'Trade-Based Money Laundering (Overpriced Invoice)',
    milestonesCompleted: 4,
    milestonesTotal: 6,
    milestones: [
      { title: '1. Alert Held', status: 'COMPLETE', time: getRelativeTimestamp(2, 30), detail: 'Automated Urgent Hold placed on LC tranche' },
      { title: '2. Triage & Assignment', status: 'COMPLETE', time: getRelativeTimestamp(2, 10), detail: 'Amina Rahman assigned as Lead Investigator' },
      { title: '3. Document Request Sent', status: 'COMPLETE', time: getRelativeTimestamp(1, 50), detail: 'Commercial invoice & Bill of Entry requested' },
      { title: '4. Evidence Verified', status: 'COMPLETE', time: getRelativeTimestamp(1, 15), detail: '3 trade documents sealed with SHA-256' },
      { title: '5. SAR Draft Ready', status: 'IN_PROGRESS', detail: 'Draft narrative prepared for review' },
      { title: '6. Dual Officer Sign-Off', status: 'PENDING', detail: 'Awaiting second approver authorization' }
    ],
    evidenceItems: [
      {
        name: 'Customs_Bill_Of_Entry_CTG_9921.pdf',
        type: 'Customs Declaration',
        sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        size: '2.4 MB',
        verified: true
      },
      {
        name: 'SWIFT_MT700_LC_CTG_2026_9921.xml',
        type: 'Settlement Rail',
        sha256: 'ca978112ca1bbdcafac231b39a23dc4da786081442f05d060a31e8725b7e0ee9',
        size: '48 KB',
        verified: true
      },
      {
        name: 'Commercial_Invoice_HS5201_Cotton.pdf',
        type: 'Trade Invoice',
        sha256: '4e1243bd22c66e76c2ba9eddc1f91394e57f9f835f8c6e7f225d57b545464a02',
        size: '1.8 MB',
        verified: true
      }
    ],
    notes: [
      {
        id: 'NOTE-1',
        author: 'Amina Rahman, CFE (Demo)',
        role: 'Lead Investigator',
        timestamp: getRelativeTimestamp(1, 45),
        content: 'Cross-checked declared unit price $9.10/kg against UN Comtrade HS 5201.00 raw cotton unit benchmark ($2.10/kg) across 20,000 kg container. Divergence is +333.3% ($140,000.00 value gap).'
      },
      {
        id: 'NOTE-2',
        author: 'Kazi Rafiqul Islam, CAMS (Demo)',
        role: 'Chief Compliance Officer (MLRO)',
        timestamp: getRelativeTimestamp(1, 0),
        content: 'Reviewed Coral Dunes Commodities FZE in JAFZA (route Jebel Ali -> Chattogram). Confirming urgent hold and SAR draft.'
      }
    ]
  },
  {
    id: 'CASE-2026-0894',
    title: 'Surma River Logistics — Split Cash Deposits Ring',
    leadInvestigator: 'Tanvir Ahmed (Demo)',
    createdAt: getRelativeTimestamp(2, 5),
    status: 'INVESTIGATION_OPEN',
    slaHours: 72,
    slaDeadline: getRelativeTimestamp(-69, 55),
    riskExposureUsd: 87500.00,
    riskExposureBdt: 10500000.00,
    targetAccount: 'MTC-0208-99123341',
    entityName: 'Surma River Logistics & Freight (Synthetic)',
    primaryTypology: 'Split Cash Deposits Near Reporting Limit',
    milestonesCompleted: 3,
    milestonesTotal: 6,
    milestones: [
      { title: '1. Alert Held', status: 'COMPLETE', time: getRelativeTimestamp(2, 30), detail: 'Split multi-branch cash deposits flagged' },
      { title: '2. Triage & Assignment', status: 'COMPLETE', time: getRelativeTimestamp(2, 5), detail: 'Tanvir Ahmed assigned' },
      { title: '3. Document Request Sent', status: 'COMPLETE', time: getRelativeTimestamp(1, 35), detail: 'Commercial cash origin requested' },
      { title: '4. Evidence Verified', status: 'IN_PROGRESS', detail: 'Collecting branch deposit receipts' },
      { title: '5. SAR Draft Ready', status: 'PENDING', detail: 'Awaiting receipt verification' },
      { title: '6. Dual Officer Sign-Off', status: 'PENDING', detail: 'Awaiting supervisor sign-off' }
    ],
    evidenceItems: [
      {
        name: 'Branch_Deposit_Slips_Batch_88.pdf',
        type: 'Cash Deposit Slips',
        sha256: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
        size: '3.1 MB',
        verified: true
      }
    ],
    notes: [
      {
        id: 'NOTE-1',
        author: 'Tanvir Ahmed (Demo)',
        role: 'Analyst (L1)',
        timestamp: getRelativeTimestamp(1, 20),
        content: 'Deposits structured at ৳9,54,000 BDT right below the ৳10,00,000 CTR limit across 3 branches within 45 minutes.'
      }
    ]
  }
];

export const INITIAL_CUSTOMERS: CommercialCustomer[] = [
  {
    id: 'CUST-0081',
    accountNumber: 'BDM-0104-48291092',
    name: 'Padma Loom & Agro Export Ltd (Synthetic)',
    type: 'CORPORATE',
    registrationNo: 'C-78491/2014 (RJSC Dhaka)',
    maskedNidTin: '8022-****-8823 / TIN ***-**-8991',
    actualNidTin: '8022-1984-7712-8823 / TIN 481-992-8991',
    riskRating: 'HIGH_EDD',
    kycStatus: 'EXPIRING_SOON',
    accountStatus: 'DEBIT_HOLD',
    onboardedDate: '2019-04-12',
    nextReviewDate: getSeedRelativeDateIso(14),
    declaredMonthlyTurnoverUsd: 25000,
    actualMonthlyTurnoverUsd: 412000,
    turnoverVarianceMultiplier: 16.48,
    linkedAlertCount: 6,
    linkedCaseCount: 1,
    linkedRfiCount: 1,
    uboHierarchy: [
      { name: 'Tariqul Hasan Chowdhury', shareholdingPct: 65.0, pepStatus: true, jurisdiction: 'Bangladesh' },
      { name: 'Coral Dunes Holdings LLC (Offshore)', shareholdingPct: 35.0, pepStatus: false, entityRiskFlag: 'Sanctions Watchlist Hit', jurisdiction: 'UAE' }
    ]
  },
  {
    id: 'CUST-0094',
    accountNumber: 'MTC-0208-99123341',
    name: 'Surma River Logistics & Freight (Synthetic)',
    type: 'CORPORATE',
    registrationNo: 'P-11928/2018 (Chattogram)',
    maskedNidTin: '7712-****-3341 / TIN ***-**-8882',
    actualNidTin: '7712-9901-4412-3341 / TIN 331-884-8882',
    riskRating: 'HIGH_EDD',
    kycStatus: 'EXPIRED',
    accountStatus: 'ACTIVE',
    onboardedDate: '2021-08-19',
    nextReviewDate: getSeedRelativeDateIso(-12),
    declaredMonthlyTurnoverUsd: 15000,
    actualMonthlyTurnoverUsd: 185000,
    turnoverVarianceMultiplier: 12.33,
    linkedAlertCount: 4,
    linkedCaseCount: 1,
    linkedRfiCount: 1,
    uboHierarchy: [
      { name: 'Sultan Mahmud Hossain', shareholdingPct: 100.0, pepStatus: false, jurisdiction: 'Bangladesh' }
    ]
  },
  {
    id: 'CUST-0105',
    accountNumber: 'SUR-0115-77124410',
    name: 'Karnafuli Alloy & Foundry Ltd (Synthetic)',
    type: 'CORPORATE',
    registrationNo: 'C-22910/2005 (Chattogram)',
    maskedNidTin: '5510-****-9901 / TIN ***-**-4441',
    actualNidTin: '5510-8812-3310-9901 / TIN 110-221-4441',
    riskRating: 'LOW',
    kycStatus: 'VERIFIED',
    accountStatus: 'WHITELISTED',
    onboardedDate: '2010-02-14',
    nextReviewDate: getSeedRelativeDateIso(245),
    declaredMonthlyTurnoverUsd: 5000000,
    actualMonthlyTurnoverUsd: 4850000,
    turnoverVarianceMultiplier: 0.97,
    linkedAlertCount: 1,
    linkedCaseCount: 0,
    linkedRfiCount: 0,
    uboHierarchy: [
      { name: 'Engr. M. A. Rashid', shareholdingPct: 70.0, pepStatus: false, jurisdiction: 'Bangladesh' },
      { name: 'Karnafuli Industrial Holdings', shareholdingPct: 30.0, pepStatus: false, jurisdiction: 'Bangladesh' }
    ]
  }
];

export const INITIAL_SCREENING_RECORDS: WatchlistScreeningRecord[] = [
  {
    id: 'SCR-2026-001',
    screenedName: 'Coral Dunes Commodities FZE',
    screenedAccount: 'AE-NBD-1109-84214402',
    screenedAt: getRelativeTimestamp(0, 15),
    matchedEntity: 'Coral Dunes Trading & Logistics LLC (SDN-19482)',
    watchlistSource: 'OFAC Sanctions',
    matchScore: 93.8,
    matchAlgorithm: 'Name Similarity + Word Match + Sound Match',
    matchType: 'FUZZY_JARO_WINKLER',
    disposition: 'CONFIRMED_TRUE_HIT',
    tokenDiffs: {
      screenedTokens: ['coral', 'dunes', 'commodities'],
      matchedTokens: ['coral', 'dunes'],
      commonTokens: ['coral', 'dunes']
    },
    algorithmBreakdown: {
      jaroWinklerScore: 88.6,
      tokenSetScore: 100.0,
      phoneticScore: 66.7,
      corroborationAdjustment: 5.0
    },
    corroborationDetails: {
      dobStatus: 'NOT_PROVIDED',
      countryStatus: 'MATCH',
      idStatus: 'NOT_PROVIDED'
    }
  },
  {
    id: 'SCR-2026-002',
    screenedName: 'Tariqul Hasan Chowdhury',
    screenedAccount: 'BDM-0104-99210044',
    screenedAt: getRelativeTimestamp(0, 35),
    matchedEntity: 'Tariqul H. Chowdhury (PEP-BD-0441)',
    watchlistSource: 'Domestic PEP List',
    matchScore: 91.4,
    matchAlgorithm: 'Name Order + Sound Match',
    matchType: 'WORD_REVERSAL_PERMUTATION',
    disposition: 'ESCALATED_RFI',
    tokenDiffs: {
      screenedTokens: ['tariqul', 'hasan', 'chowdhury'],
      matchedTokens: ['chowdhury', 'tariqul', 'hasan'],
      commonTokens: ['chowdhury', 'hasan', 'tariqul']
    },
    algorithmBreakdown: {
      jaroWinklerScore: 76.2,
      tokenSetScore: 100.0,
      phoneticScore: 100.0,
      corroborationAdjustment: 10.0
    },
    corroborationDetails: {
      dobStatus: 'EXACT_MATCH',
      countryStatus: 'MATCH',
      idStatus: 'NOT_PROVIDED'
    }
  },
  {
    id: 'SCR-2026-003',
    screenedName: 'Alpine Brass & Alloy AG',
    screenedAccount: 'CH-UBS-44120091',
    screenedAt: getRelativeTimestamp(0, 52),
    matchedEntity: 'Alpine Metals Corp (Cleared)',
    watchlistSource: 'EU Consolidated',
    matchScore: 88.1,
    matchAlgorithm: 'Name Similarity + Word Match',
    matchType: 'FUZZY_JARO_WINKLER',
    disposition: 'DISMISSED_FALSE_POSITIVE',
    reviewedBy: 'Amina Rahman, CFE (Demo)',
    tokenDiffs: {
      screenedTokens: ['alpine', 'brass', 'alloy'],
      matchedTokens: ['alpine', 'metals'],
      commonTokens: ['alpine']
    },
    algorithmBreakdown: {
      jaroWinklerScore: 91.4,
      tokenSetScore: 91.4,
      phoneticScore: 50.0,
      corroborationAdjustment: 5.0
    },
    corroborationDetails: {
      dobStatus: 'NOT_PROVIDED',
      countryStatus: 'MATCH',
      idStatus: 'NOT_PROVIDED'
    }
  },
  {
    id: 'SCR-2026-004',
    screenedName: 'Kushiyara Cash Clearing Desk',
    screenedAccount: 'KUS-0412-99012211',
    screenedAt: getRelativeTimestamp(0, 10),
    matchedEntity: 'Kushiyara Holdings Group (Adverse Media)',
    watchlistSource: 'Regional Watchlist',
    matchScore: 84.5,
    matchAlgorithm: 'Name Similarity + Word Match',
    matchType: 'FUZZY_JARO_WINKLER',
    disposition: 'PENDING_REVIEW',
    tokenDiffs: {
      screenedTokens: ['kushiyara', 'cash', 'clearing'],
      matchedTokens: ['kushiyara', 'holdings'],
      commonTokens: ['kushiyara']
    },
    algorithmBreakdown: {
      jaroWinklerScore: 82.0,
      tokenSetScore: 85.0,
      phoneticScore: 80.0,
      corroborationAdjustment: 0.0
    },
    corroborationDetails: {
      dobStatus: 'NOT_PROVIDED',
      countryStatus: 'MATCH',
      idStatus: 'NOT_PROVIDED'
    }
  }
];

export const INITIAL_CTR_RECORDS: CashThresholdReport[] = [
  {
    id: 'CTR-2026-9901',
    timestamp: getRelativeTimestamp(1, 10),
    accountNumber: 'KUS-0412-99012211',
    entityName: 'Kushiyara Cash Clearing Desk (Synthetic)',
    branch: 'Chawkbazar Branch, Dhaka',
    amountNative: 1450000.00,
    amountUsd: 12083.33,
    currency: 'BDT',
    rail: 'CASH_OVER_THE_COUNTER',
    isStructuringSuspect: false,
    thresholdPercentage: 145.0,
    status: 'BATCHED_FOR_XML'
  },
  {
    id: 'CTR-2026-9902',
    timestamp: getRelativeTimestamp(1, 45),
    accountNumber: 'MTC-0208-99123341',
    entityName: 'Surma River Logistics & Freight (Synthetic)',
    branch: 'Agrabad Branch, Chattogram',
    amountNative: 954000.00,
    amountUsd: 7950.00,
    currency: 'BDT',
    rail: 'MFS_AGENT_AGGREGATE',
    isStructuringSuspect: true,
    thresholdPercentage: 95.4,
    status: 'PENDING_SUBMISSION'
  },
  {
    id: 'CTR-2026-9903',
    timestamp: getRelativeTimestamp(2, 20),
    accountNumber: 'BDM-0104-11928812',
    entityName: 'Chattogram Oceanic Cargo Ltd (Synthetic)',
    branch: 'Khatunganj Branch, Chattogram',
    amountNative: 2800000.00,
    amountUsd: 23333.33,
    currency: 'BDT',
    rail: 'CASH_OVER_THE_COUNTER',
    isStructuringSuspect: false,
    thresholdPercentage: 280.0,
    status: 'BATCHED_FOR_XML'
  }
];
