import { createSeededRng } from './prng';
import { DoubleEntryLedgerEngine, computeRailFee } from './doubleEntryLedger';
import type {
  AccountType,
  LedgerJournal,
  PaymentChannel,
  PaymentRail,
  SimulationConfig,
  SimulationProfileId,
  TradeFinanceInstrument,
  TwinAccount,
  TwinBeneficiary,
  TwinBranch,
  TwinCurrency,
  TwinCustomer,
  TwinMerchant,
  TwinTransaction,
} from './types';

export const PURPOSE_CATALOG_BY_ACCOUNT_TYPE: Record<AccountType, string[]> = {
  SAVINGS: [
    'Personal family remittance & household transfer',
    'Education tuition & residential rent payment',
    'Individual savings transfer & utility settlement',
  ],
  CURRENT: [
    'Local working-capital vendor disbursement',
    'Commercial logistics & freight settlement',
    'Trade counter settlement & office lease payment',
  ],
  SALARY: [
    'Monthly staff payroll batch credit',
    'Employee allowance & bonus disbursement',
    'Corporate benefits & provident settlement',
  ],
  CORPORATE: [
    'Industrial raw-material invoice settlement',
    'B2B distributor supply-chain payment',
    'Factory equipment & customs duty clearing',
  ],
  FIXED_DEPOSIT: [
    'Term deposit interest payout credit',
    'Maturity proceeds transfer to linked current account',
  ],
  FOREIGN_CURRENCY: [
    'ERQ export retention supplier wire',
    'Approved FX service remittance (MT103)',
  ],
  NON_RESIDENT: [
    'NITA portfolio custody dividend remittance',
    'Non-resident Bangladesh wage earner credit',
  ],
  WALLET: [
    'MFS agent cash-in & retail QR payment',
    'Peer-to-peer wallet disbursement & bill pay',
  ],
  MERCHANT: [
    'POS card acquiring settlement (T+1)',
    'E-commerce checkout batch clearing',
  ],
  CORRESPONDENT_NOSTRO: [
    'Correspondent Nostro liquidity funding',
    'Documentary trade settlement cover (pacs.008)',
  ],
  INTERNAL_GL: [
    'Internal general ledger fee accrual',
    'Branch cash vault balancing entry',
  ],
};

export const SIMULATION_PROFILES: Record<
  SimulationProfileId,
  {
    label: string;
    targetScaleLabel: string;
    activeCustomers: number;
    activeAccounts: number;
    batchSize: number;
    targetTps: number;
    internationalRatioPct: number;
    suspiciousRatioPct: number;
  }
> = {
  SMALL_BANK: {
    label: 'Small Regional Bank',
    targetScaleLabel: '10k customers / 25 branches / 20 tx/s reference profile',
    activeCustomers: 45,
    activeAccounts: 75,
    batchSize: 12,
    targetTps: 20,
    internationalRatioPct: 12,
    suspiciousRatioPct: 0.5,
  },
  MEDIUM_BANK: {
    label: 'Medium Commercial Bank',
    targetScaleLabel: '50k individuals + 10k corporates / 100 branches / 60 tx/s profile',
    activeCustomers: 80,
    activeAccounts: 130,
    batchSize: 25,
    targetTps: 60,
    internationalRatioPct: 22,
    suspiciousRatioPct: 0.5,
  },
  LARGE_BANK: {
    label: 'Large Universal Bank',
    targetScaleLabel: '250k customers / 400 branches / 240 tx/s institutional profile',
    activeCustomers: 120,
    activeAccounts: 200,
    batchSize: 40,
    targetTps: 240,
    internationalRatioPct: 28,
    suspiciousRatioPct: 0.5,
  },
  INTERNATIONAL_BANK: {
    label: 'International Trade & Correspondent Bank',
    targetScaleLabel: 'Multi-corridor Nostro/Vostro / 150 tx/s cross-border profile',
    activeCustomers: 90,
    activeAccounts: 160,
    batchSize: 30,
    targetTps: 150,
    internationalRatioPct: 55,
    suspiciousRatioPct: 0.5,
  },
};

export interface BankWorldState {
  config: SimulationConfig;
  branches: TwinBranch[];
  customers: TwinCustomer[];
  accounts: TwinAccount[];
  beneficiaries: TwinBeneficiary[];
  merchants: TwinMerchant[];
  journals: LedgerJournal[];
  transactions: TwinTransaction[];
  tradeInstruments: TradeFinanceInstrument[];
}

const FIRST_NAMES = [
  'Nadia', 'Tariqul', 'Farhana', 'Mahmudul', 'Samira', 'Kamrul', 'Sadia', 'Nusrat',
  'Imran', 'Rashid', 'Tasnim', 'Rafiqul', 'Shafiqul', 'Rumana', 'Ariful', 'Tahmina',
];
const LAST_NAMES = [
  'Islam', 'Rahman', 'Chowdhury', 'Ahmed', 'Karim', 'Hossain', 'Siddiqui', 'Uddin',
  'Miah', 'Kabir', 'Talukder', 'Sultana', 'Akter', 'Bhuiyan', 'Sikder', 'Haque',
];
const CORP_PREFIXES = [
  'Rupsha', 'Jamuna', 'Teesta', 'Barind', 'Ichamati', 'Chalan', 'Gomti', 'Matamuhuri',
  'Titas', 'Sangu', 'Baleshwar', 'Korotoa', 'Atrai', 'Dharla', 'Kapotaksha', 'Shitalakshya',
];
const CORP_SECTORS = [
  'Textiles & Knitwear Export', 'Pharmaceuticals & API', 'Agro Processing & Jute',
  'Cold Storage & Marine', 'Solar Assembly & Plastics', 'Ceramics & Packaging',
  'Inland River Freight', 'Steel & Industrial Hardware',
];

const ACCOUNT_TYPES_CYCLE: AccountType[] = [
  'SAVINGS',
  'CURRENT',
  'SALARY',
  'CORPORATE',
  'FIXED_DEPOSIT',
  'FOREIGN_CURRENCY',
  'NON_RESIDENT',
  'WALLET',
  'MERCHANT',
  'CORRESPONDENT_NOSTRO',
];

export function buildSyntheticBankWorld(partial?: Partial<SimulationConfig>): BankWorldState {
  const profileId: SimulationProfileId = partial?.profile || 'MEDIUM_BANK';
  const profile = SIMULATION_PROFILES[profileId];

  const config: SimulationConfig = {
    profile: profileId,
    seed: partial?.seed ?? 20261206,
    activeCustomers: partial?.activeCustomers ?? profile.activeCustomers,
    activeAccounts: partial?.activeAccounts ?? profile.activeAccounts,
    batchSize: partial?.batchSize ?? profile.batchSize,
    speedMultiplier: partial?.speedMultiplier ?? 1,
    suspiciousRatioPct: partial?.suspiciousRatioPct ?? profile.suspiciousRatioPct,
    internationalRatioPct: partial?.internationalRatioPct ?? profile.internationalRatioPct,
    enabledTypologies: partial?.enabledTypologies ?? [
      'STRUCTURING', 'SMURFING', 'LAYERING', 'MONEY_MULES', 'CIRCULAR_TRANSFERS',
      'TRADE_BASED_ML', 'DORMANT_ACTIVATION', 'HIGH_RISK_COUNTERPARTY',
    ],
    mode: partial?.mode ?? 'MIXED',
  };

  const rng = createSeededRng(config.seed);

  const branches: TwinBranch[] = [
    { id: 'BR-0104', code: '0104', name: 'Motijheel Commercial Main (Demo)', city: 'Dhaka', country: 'BGD', operatingHoursUtc: '04:00-10:00', isOpenToday: true },
    { id: 'BR-0208', code: '0208', name: 'Chattogram Agrabad Trade Desk (Demo)', city: 'Chattogram', country: 'BGD', operatingHoursUtc: '04:00-10:00', isOpenToday: true },
    { id: 'BR-0302', code: '0302', name: 'Gulshan Corporate Hub (Demo)', city: 'Dhaka', country: 'BGD', operatingHoursUtc: '04:00-10:00', isOpenToday: true },
    { id: 'BR-0115', code: '0115', name: 'Gazipur RMG Clearing Desk (Demo)', city: 'Gazipur', country: 'BGD', operatingHoursUtc: '04:00-10:00', isOpenToday: true },
    { id: 'BR-0412', code: '0412', name: 'Sylhet Non-Resident Remittance Hub', city: 'Sylhet', country: 'BGD', operatingHoursUtc: '04:00-10:00', isOpenToday: true },
    { id: 'BR-0501', code: '0501', name: 'Narayanganj River Port Branch', city: 'Narayanganj', country: 'BGD', operatingHoursUtc: '04:00-10:00', isOpenToday: true },
    { id: 'BR-0603', code: '0603', name: 'Khulna Agro & Seafood Clearing', city: 'Khulna', country: 'BGD', operatingHoursUtc: '04:00-10:00', isOpenToday: true },
    { id: 'BR-0709', code: '0709', name: 'Bogura Agri-Merchant Center', city: 'Bogura', country: 'BGD', operatingHoursUtc: '04:00-10:00', isOpenToday: true },
  ];

  // Canonical anchor entities matched cleanly with workspace seed accounts
  const customers: TwinCustomer[] = [
    {
      id: 'CUST-994821',
      type: 'CORPORATE',
      name: 'Padma Loom & Agro Export Ltd (Synthetic)',
      segment: 'CORPORATE',
      occupationOrSector: 'Raw Cotton & Yarn Trade',
      monthlyIncomeUsd: 240000,
      expectedMonthlyActivityUsd: 42000,
      sourceOfFunds: 'Documentary LC Export Receipts',
      nationality: 'BGD',
      residencyCountry: 'BGD',
      riskRating: 'HIGH_EDD',
      kycStatus: 'VERIFIED',
      kycExpiryIso: '2027-08-08',
      pepStatus: true,
      beneficialOwners: [{ name: 'Tariqul Hasan Chowdhury', pct: 62, pep: true }],
    },
    {
      id: 'CUST-884012',
      type: 'CORPORATE',
      name: 'Surma River Logistics & Freight (Synthetic)',
      segment: 'SME',
      occupationOrSector: 'Freight & Cash Clearing',
      monthlyIncomeUsd: 18500,
      expectedMonthlyActivityUsd: 18500,
      sourceOfFunds: 'Clearing Service Invoices',
      nationality: 'BGD',
      residencyCountry: 'BGD',
      riskRating: 'HIGH_EDD',
      kycStatus: 'EXPIRING_SOON',
      kycExpiryIso: '2026-12-20',
      pepStatus: false,
      beneficialOwners: [{ name: 'Kamrul Hasan Desk', pct: 100, pep: false }],
    },
    {
      id: 'CUST-771204',
      type: 'CORPORATE',
      name: 'Turag Meridian Apparel Ltd (Synthetic)',
      segment: 'CORPORATE',
      occupationOrSector: 'Apparel Manufacturing',
      monthlyIncomeUsd: 150000,
      expectedMonthlyActivityUsd: 120000,
      sourceOfFunds: 'EU & UK Apparel Orders',
      nationality: 'BGD',
      residencyCountry: 'BGD',
      riskRating: 'MEDIUM',
      kycStatus: 'OVERDUE',
      kycExpiryIso: '2026-11-24',
      pepStatus: false,
      beneficialOwners: [{ name: 'Nusrat Jahan', pct: 75, pep: false }],
    },
    {
      id: 'CUST-664219',
      type: 'CORPORATE',
      name: 'Karnafuli Alloy & Foundry Ltd (Synthetic)',
      segment: 'COMMERCIAL',
      occupationOrSector: 'Industrial Alloy Imports',
      monthlyIncomeUsd: 95000,
      expectedMonthlyActivityUsd: 88000,
      sourceOfFunds: 'Verified Domestic Manufacturing',
      nationality: 'BGD',
      residencyCountry: 'BGD',
      riskRating: 'LOW',
      kycStatus: 'VERIFIED',
      kycExpiryIso: '2027-06-15',
      pepStatus: false,
      beneficialOwners: [{ name: 'Shafiqul Alam', pct: 80, pep: false }],
    },
    {
      id: 'CUST-559102',
      type: 'INDIVIDUAL',
      name: 'Kushiyara Cash Clearing Desk (Synthetic)',
      segment: 'RETAIL',
      occupationOrSector: 'MFS Cash Agent Outlet',
      monthlyIncomeUsd: 4200,
      expectedMonthlyActivityUsd: 12000,
      sourceOfFunds: 'Commission & Cash-In Settlement',
      nationality: 'BGD',
      residencyCountry: 'BGD',
      riskRating: 'HIGH_EDD',
      kycStatus: 'EXPIRING_SOON',
      kycExpiryIso: '2026-12-18',
      pepStatus: false,
      beneficialOwners: [{ name: 'Sole Agent Operator', pct: 100, pep: false }],
    },
  ];

  // Deterministic expansion of additional customers
  const targetCustomers = Math.max(customers.length, config.activeCustomers);
  for (let i = customers.length; i < targetCustomers; i++) {
    const isCorp = i % 4 === 0;
    const fName = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)]!;
    const lName = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]!;
    const cPrefix = CORP_PREFIXES[i % CORP_PREFIXES.length]!;
    const sector = CORP_SECTORS[i % CORP_SECTORS.length]!;
    const monthlyUsd = isCorp
      ? Math.round(25000 + rng() * 180000)
      : Math.round(800 + rng() * 6500);

    customers.push({
      id: `CUST-SYN-${String(1000 + i)}`,
      type: isCorp ? 'CORPORATE' : 'INDIVIDUAL',
      name: isCorp
        ? `${cPrefix} ${sector.split(' ')[0]} Ltd (Synthetic)`
        : `${fName} ${lName} (Synthetic)`,
      segment: isCorp ? (rng() > 0.5 ? 'COMMERCIAL' : 'SME') : 'RETAIL',
      occupationOrSector: isCorp ? sector : ['Software Engineer', 'Merchant Retailer', 'Textile Supervisor', 'Medical Officer'][i % 4]!,
      monthlyIncomeUsd: monthlyUsd,
      expectedMonthlyActivityUsd: Math.round(monthlyUsd * (0.75 + rng() * 0.45)),
      sourceOfFunds: isCorp ? 'Operating Commercial Revenue' : 'Verified Salary & Savings',
      nationality: 'BGD',
      residencyCountry: rng() > 0.92 ? 'GBR' : 'BGD',
      riskRating: rng() > 0.88 ? 'HIGH_EDD' : rng() > 0.55 ? 'MEDIUM' : 'LOW',
      kycStatus: rng() > 0.9 ? 'EXPIRING_SOON' : 'VERIFIED',
      kycExpiryIso: '2027-07-01',
      pepStatus: rng() > 0.95,
      beneficialOwners: [{ name: `${fName} ${lName}`, pct: 100, pep: false }],
    });
  }

  // Canonical core & GL accounts + customer accounts covering all 10 banking product types
  const accounts: TwinAccount[] = [
    {
      id: 'GL-VAULT-CASH',
      customerId: 'CUST-994821',
      branchId: 'BR-0104',
      type: 'INTERNAL_GL',
      currency: 'BDT',
      openedDate: '2020-01-01',
      currentBalance: 500000000,
      availableBalance: 500000000,
      pendingBalance: 0,
      ledgerBalance: 500000000,
      status: 'ACTIVE',
      dailyLimitUsd: 50000000,
      riskClassification: 'LOW',
      holdsTotal: 0,
    },
    {
      id: 'GL-FEE-INCOME',
      customerId: 'CUST-994821',
      branchId: 'BR-0104',
      type: 'INTERNAL_GL',
      currency: 'BDT',
      openedDate: '2020-01-01',
      currentBalance: 0,
      availableBalance: 0,
      pendingBalance: 0,
      ledgerBalance: 0,
      status: 'ACTIVE',
      dailyLimitUsd: 50000000,
      riskClassification: 'LOW',
      holdsTotal: 0,
    },
    {
      id: 'BDM-0104-48291092',
      customerId: 'CUST-994821',
      branchId: 'BR-0104',
      type: 'CORPORATE',
      currency: 'USD',
      openedDate: '2021-03-14',
      currentBalance: 1450000,
      availableBalance: 1450000,
      pendingBalance: 0,
      ledgerBalance: 1450000,
      status: 'ACTIVE',
      dailyLimitUsd: 500000,
      riskClassification: 'HIGH',
      holdsTotal: 0,
    },
    {
      id: 'MTC-0208-99123341',
      customerId: 'CUST-884012',
      branchId: 'BR-0208',
      type: 'CURRENT',
      currency: 'BDT',
      openedDate: '2022-06-11',
      currentBalance: 24500000,
      availableBalance: 24500000,
      pendingBalance: 0,
      ledgerBalance: 24500000,
      status: 'ACTIVE',
      dailyLimitUsd: 80000,
      riskClassification: 'HIGH',
      holdsTotal: 0,
    },
    {
      id: 'KRN-0302-55128819',
      customerId: 'CUST-771204',
      branchId: 'BR-0302',
      type: 'FOREIGN_CURRENCY',
      currency: 'USD',
      openedDate: '2019-11-20',
      currentBalance: 640000,
      availableBalance: 640000,
      pendingBalance: 0,
      ledgerBalance: 640000,
      status: 'ACTIVE',
      dailyLimitUsd: 250000,
      riskClassification: 'MEDIUM',
      holdsTotal: 0,
    },
    {
      id: 'SUR-0115-77124410',
      customerId: 'CUST-664219',
      branchId: 'BR-0115',
      type: 'CORPORATE',
      currency: 'BDT',
      openedDate: '2020-08-05',
      currentBalance: 48200000,
      availableBalance: 48200000,
      pendingBalance: 0,
      ledgerBalance: 48200000,
      status: 'ACTIVE',
      dailyLimitUsd: 200000,
      riskClassification: 'LOW',
      holdsTotal: 0,
    },
    {
      id: 'MFS-BKASH-0171-8840',
      customerId: 'CUST-559102',
      branchId: 'BR-0412',
      type: 'WALLET',
      currency: 'BDT',
      openedDate: '2023-02-01',
      currentBalance: 8500000,
      availableBalance: 8500000,
      pendingBalance: 0,
      ledgerBalance: 8500000,
      status: 'ACTIVE',
      dailyLimitUsd: 35000,
      riskClassification: 'HIGH',
      holdsTotal: 0,
    },
    {
      id: 'AE-EBIL-4412-8819-3301',
      customerId: 'CUST-994821',
      branchId: 'BR-0208',
      type: 'CORRESPONDENT_NOSTRO',
      currency: 'USD',
      openedDate: '2021-07-10',
      currentBalance: 3200000,
      availableBalance: 3200000,
      pendingBalance: 0,
      ledgerBalance: 3200000,
      status: 'ACTIVE',
      dailyLimitUsd: 1000000,
      riskClassification: 'HIGH',
      holdsTotal: 0,
    },
    {
      id: 'SG-DBS-8819-0021-9941',
      customerId: 'CUST-994821',
      branchId: 'BR-0208',
      type: 'CORRESPONDENT_NOSTRO',
      currency: 'USD',
      openedDate: '2021-07-10',
      currentBalance: 1900000,
      availableBalance: 1900000,
      pendingBalance: 0,
      ledgerBalance: 1900000,
      status: 'ACTIVE',
      dailyLimitUsd: 1000000,
      riskClassification: 'MEDIUM',
      holdsTotal: 0,
    },
    {
      id: 'KY-CIMA-7719-4402-1102',
      customerId: 'CUST-994821',
      branchId: 'BR-0302',
      type: 'NON_RESIDENT',
      currency: 'USD',
      openedDate: '2024-01-12',
      currentBalance: 450000,
      availableBalance: 450000,
      pendingBalance: 0,
      ledgerBalance: 450000,
      status: 'ACTIVE',
      dailyLimitUsd: 500000,
      riskClassification: 'HIGH',
      holdsTotal: 0,
    },
  ];

  // Expand remaining accounts across all 10 account types + Bangladesh Bank FX/BDT conventions
  const fxCurrencies: TwinCurrency[] = ['USD', 'EUR', 'GBP'];
  const targetAccounts = Math.max(accounts.length, config.activeAccounts);
  for (let idx = accounts.length; idx < targetAccounts; idx++) {
    const cust = customers[idx % customers.length]!;
    const br = branches[idx % branches.length]!;
    const acctType = ACCOUNT_TYPES_CYCLE[idx % ACCOUNT_TYPES_CYCLE.length]!;
    const ccy: TwinCurrency =
      acctType === 'FOREIGN_CURRENCY' || acctType === 'CORRESPONDENT_NOSTRO' || acctType === 'NON_RESIDENT'
        ? fxCurrencies[idx % fxCurrencies.length]!
        : 'BDT';

    const baseBalance =
      ccy === 'BDT'
        ? Math.round(150000 + rng() * 12000000)
        : Math.round(3500 + rng() * 280000);

    accounts.push({
      id: `BDM-${br.code}-${String(20000000 + idx)}`,
      customerId: cust.id,
      branchId: br.id,
      type: acctType,
      currency: ccy,
      openedDate: '2023-05-12',
      currentBalance: baseBalance,
      availableBalance: baseBalance,
      pendingBalance: 0,
      ledgerBalance: baseBalance,
      status: idx % 29 === 0 ? 'DORMANT' : 'ACTIVE',
      dailyLimitUsd: acctType === 'CORPORATE' ? 350000 : 25000,
      riskClassification: cust.riskRating === 'HIGH_EDD' ? 'HIGH' : cust.riskRating,
      holdsTotal: 0,
    });
  }

  const merchants: TwinMerchant[] = accounts
    .filter((a) => a.type === 'MERCHANT')
    .slice(0, 12)
    .map((acc, i) => ({
      id: `MRC-${String(100 + i)}`,
      name: `${CORP_PREFIXES[i % CORP_PREFIXES.length]} Retail Outlet #${i + 1}`,
      mccCode: ['5411', '5651', '5999', '4814'][i % 4]!,
      accountId: acc.id,
      settlementCycle: i % 3 === 0 ? 'T+0' : 'T+1',
      expectedTicketUsd: Math.round(25 + (i % 5) * 35),
    }));

  const beneficiaries: TwinBeneficiary[] = [
    {
      id: 'BEN-001',
      customerId: 'CUST-994821',
      name: 'Coral Dunes Commodities FZE',
      bankBic: 'EBILAEAD',
      accountRef: 'AE-EBIL-4412-8819-3301',
      country: 'ARE',
      relationship: 'Declared Cotton Supplier (Free Zone)',
    },
    {
      id: 'BEN-002',
      customerId: 'CUST-771204',
      name: 'Alpine Brass & Alloy AG',
      bankBic: 'UBSWCHZH',
      accountRef: 'CH-UBSW-4412-0091-8822',
      country: 'CHE',
      relationship: 'Equipment Vendor',
    },
  ];

  // Seed initial deterministic history posted cleanly through the Double-Entry Ledger
  const acctMap = new Map(accounts.map((a) => [a.id, a]));
  const ledger = new DoubleEntryLedgerEngine(acctMap);
  const journals: LedgerJournal[] = [];
  const transactions: TwinTransaction[] = [];

  const channels: PaymentChannel[] = ['INTERNET', 'MOBILE_APP', 'BRANCH', 'CORPORATE_PORTAL', 'POS', 'AGENT_BANKING'];
  const domesticRails: PaymentRail[] = ['RTGS', 'BEFTN', 'NPSB', 'MFS_BKASH'];
  const crossBorderRails: PaymentRail[] = ['SWIFT_MT103', 'ISO20022_PACS008'];
  const nonGlAccounts = accounts.filter((a) => a.type !== 'INTERNAL_GL');

  // Anchor virtual clock dynamically to current UTC day rather than a frozen historical date
  const today = new Date();
  const nowMs = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 7, 15, 0);

  const hubBdtAcc = nonGlAccounts.find((a) => a.id === 'SUR-0115-77124410') ?? nonGlAccounts[0]!;
  const mfsBdtAcc = nonGlAccounts.find((a) => a.id === 'MFS-BKASH-0171-8840') ?? nonGlAccounts[1]!;
  const fxCorpAcc = nonGlAccounts.find((a) => a.id === 'BDM-0104-48291092') ?? nonGlAccounts[0]!;
  const offshoreAcc = nonGlAccounts.find((a) => a.id === 'AE-EBIL-4412-8819-3301') ?? nonGlAccounts[2 % nonGlAccounts.length]!;

  for (let i = 0; i < 64; i++) {
    const isSeededAlert = i === 18 || i === 33 || i === 49 || i === 61;
    const src = isSeededAlert
      ? i === 61
        ? fxCorpAcc
        : i === 49
          ? mfsBdtAcc
          : hubBdtAcc
      : nonGlAccounts[i % nonGlAccounts.length]!;
    const dst = isSeededAlert
      ? i === 61
        ? offshoreAcc
        : nonGlAccounts[(i + 5) % nonGlAccounts.length]!
      : nonGlAccounts[(i + 5) % nonGlAccounts.length]!;
    if (src.id === dst.id) continue;

    const isCrossBorder = i === 61 || (!isSeededAlert && i % 6 === 5);
    const rail: PaymentRail = isCrossBorder
      ? crossBorderRails[i % crossBorderRails.length]!
      : i === 18 || i === 33
        ? 'BEFTN'
        : i === 49
          ? 'MFS_BKASH'
          : domesticRails[i % domesticRails.length]!;
    const channel = channels[i % channels.length]!;
    const currency: TwinCurrency = isCrossBorder
      ? (src.currency !== 'BDT' ? src.currency : 'USD')
      : 'BDT';
    const rawAmt = isSeededAlert
      ? i === 18
        ? 954000
        : i === 33
          ? 942000
          : i === 49
            ? 435000
            : 29400
      : currency === 'BDT'
        ? Math.round(8500 + rng() * 340000)
        : Math.round(350 + rng() * 14500);
    const fee = computeRailFee(rawAmt, currency, rail);
    const tsIso = new Date(nowMs - (64 - i) * 360000).toISOString();
    const purposes = PURPOSE_CATALOG_BY_ACCOUNT_TYPE[src.type] ?? PURPOSE_CATALOG_BY_ACCOUNT_TYPE.CURRENT;
    const purpose = isSeededAlert
      ? i === 18 || i === 33
        ? 'Sub-CTR split cash vendor clearing'
        : i === 49
          ? 'Rapid MFS pass-through consolidation burst'
          : 'Free-zone offshore trade advance settlement'
      : purposes[i % purposes.length]!;

    const tx: TwinTransaction = {
      id: `TX-SEED-${String(1000 + i)}`,
      originalRef: `REF-2026-${1000 + i}`,
      idempotencyKey: `IDEM-SEED-${i}`,
      customerId: src.customerId,
      sourceAccountId: src.id,
      destinationAccountId: dst.id,
      amount: rawAmt,
      currency,
      exchangeRateToBdt: currency === 'BDT' ? 1 : 120,
      convertedAmountBdt: currency === 'BDT' ? rawAmt : rawAmt * 120,
      convertedAmountUsd: currency === 'BDT' ? Number((rawAmt / 120).toFixed(2)) : rawAmt,
      feeAmount: fee,
      timestamp: tsIso,
      channel,
      rail,
      txType: isCrossBorder ? 'CROSS_BORDER_WIRE' : 'DOMESTIC_TRANSFER',
      originCountry: 'BGD',
      destinationCountry: i === 61 ? 'ARE' : isCrossBorder ? 'SGP' : 'BGD',
      branchId: src.branchId,
      counterpartyBankBic: i === 61 ? 'EBILAEAD' : isCrossBorder ? 'DBSSSGSG' : 'BDMKBDDH',
      paymentPurpose: purpose,
      paymentReference: `INV-${202600 + i}`,
      lifecycleState: 'INITIATED',
      riskClassification: isSeededAlert ? (i === 49 || i === 61 ? 'CRITICAL' : 'HIGH') : 'LOW',
      riskScore: isSeededAlert
        ? i === 61
          ? 0.96
          : i === 49
            ? 0.91
            : 0.79
        : Number((0.03 + rng() * 0.14).toFixed(3)),
      decisionTier: isSeededAlert ? (i === 49 || i === 61 ? 1 : 2) : 3,
      triggeredRules: isSeededAlert
        ? [
            {
              ruleId: i === 61 ? 'RULE-GEO-04' : i === 49 ? 'RULE-VEL-02' : 'RULE-BFIU-CTR-01',
              ruleName:
                i === 61
                  ? 'High-Risk Free-Zone & Secrecy Corridor'
                  : i === 49
                    ? 'Rapid Multi-Hop Drain Velocity'
                    : 'Sub-CTR Cash Structuring Band',
              version: '2.4.0',
              severity: i === 49 || i === 61 ? 'CRITICAL' : 'HIGH',
              category: 'RULE',
              scoreContribution: 0.45,
              reason:
                i === 61
                  ? 'Cross-border SWIFT MT103 corridor into high-risk free-zone entity.'
                  : i === 49
                    ? 'MFS burst near agent cash-out ceiling inside 15m rolling window.'
                    : 'Domestic transfer clustered at 94%-96% of ৳10,00,000 BFIU CTR limit.',
            },
          ]
        : [],
      explanationSummary: isSeededAlert
        ? `${i === 49 || i === 61 ? 'Tier 1 Urgent Hold' : 'Tier 2 Officer Review'}: ${purpose}.`
        : 'Normal customer profile velocity and amount within expected range.',
      relatedTxIds: [],
      groundTruthLabel: isSeededAlert ? 1 : 0,
      typology: isSeededAlert
        ? i === 61
          ? 'HIGH_RISK_JURISDICTION'
          : i === 49
            ? 'SMURFING'
            : 'STRUCTURING'
        : undefined,
      latencyMs: Number((0.42 + rng() * 0.32).toFixed(2)),
    };

    if (tx.decisionTier === 1) {
      const auth = ledger.authorizeAndReserve(tx);
      if (auth.ok) {
        tx.lifecycleState = 'ON_HOLD';
        transactions.unshift(tx);
      }
    } else {
      const res = ledger.settleTransaction(tx, journals);
      if (res.ok) {
        transactions.unshift(res.transaction);
      }
    }
  }

  const tradeInstruments: TradeFinanceInstrument[] = [
    {
      lcNumber: 'LC-CTG-2026-9921',
      messageType: 'MT700',
      applicantAccountId: 'BDM-0104-48291092',
      beneficiaryName: 'Coral Dunes Commodities FZE',
      beneficiaryCountry: 'ARE',
      hsCode: '5201.00',
      goodsDescription: 'Cotton, not carded or combed',
      declaredUnitUsd: 9.1,
      benchmarkUnitUsd: 2.1,
      quantityKg: 20000,
      billOfLadingRef: 'BL-AEJEA-BDCGP-9921',
      customsEntryRef: 'C-1882910',
      routeFrom: 'Jebel Ali, Dubai (AEJEA)',
      routeTo: 'Chattogram Port (BDCGP)',
      discrepancyFlags: ['UNIT_PRICE_OVERINVOICE_333PCT', 'FREE_ZONE_CONDUIT'],
      status: 'DISCREPANCY_HOLD',
    },
    {
      lcNumber: 'LC-CTG-2026-4410',
      messageType: 'MT707',
      applicantAccountId: 'KRN-0302-55128819',
      beneficiaryName: 'Alpine Brass & Alloy AG',
      beneficiaryCountry: 'CHE',
      hsCode: '7407.21',
      goodsDescription: 'Copper-zinc base alloys (brass) bars',
      declaredUnitUsd: 18.4,
      benchmarkUnitUsd: 6.2,
      quantityKg: 8500,
      billOfLadingRef: 'BL-ROT-BDCGP-4410',
      customsEntryRef: 'C-1940112',
      routeFrom: 'Rotterdam (NLRTM)',
      routeTo: 'Chattogram Port (BDCGP)',
      discrepancyFlags: ['UNIT_PRICE_OVERINVOICE_197PCT', 'WEIGHT_TOLERANCE_CHECK'],
      status: 'DISCREPANCY_HOLD',
    },
  ];

  return {
    config,
    branches,
    customers,
    accounts,
    beneficiaries,
    merchants,
    journals,
    transactions,
    tradeInstruments,
  };
}
