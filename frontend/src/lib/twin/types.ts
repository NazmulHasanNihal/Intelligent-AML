export type SimulationProfileId =
  | 'SMALL_BANK'
  | 'MEDIUM_BANK'
  | 'LARGE_BANK'
  | 'INTERNATIONAL_BANK';

export type TwinCurrency = 'BDT' | 'USD' | 'EUR' | 'GBP' | 'SGD' | 'AED';

export type AccountType =
  | 'SAVINGS'
  | 'CURRENT'
  | 'SALARY'
  | 'CORPORATE'
  | 'FIXED_DEPOSIT'
  | 'FOREIGN_CURRENCY'
  | 'NON_RESIDENT'
  | 'WALLET'
  | 'MERCHANT'
  | 'CORRESPONDENT_NOSTRO'
  | 'INTERNAL_GL';

export type AccountStatus = 'ACTIVE' | 'DORMANT' | 'DEBIT_HOLD' | 'FROZEN' | 'CLOSED';

export type PaymentChannel =
  | 'BRANCH'
  | 'INTERNET'
  | 'MOBILE_APP'
  | 'ATM'
  | 'POS'
  | 'QR'
  | 'AGENT_BANKING'
  | 'CORPORATE_PORTAL'
  | 'MERCHANT_SETTLEMENT'
  | 'BATCH_PAYMENT'
  | 'STANDING_INSTRUCTION'
  | 'SCHEDULED_PAYMENT';

export type PaymentRail =
  | 'RTGS'
  | 'BEFTN'
  | 'NPSB'
  | 'INTERNAL'
  | 'CHEQUE'
  | 'ATM_SETTLEMENT'
  | 'MFS_BKASH'
  | 'MFS_NAGAD'
  | 'AGENT_BANKING'
  | 'SWIFT_MT103'
  | 'SWIFT_MT202'
  | 'SWIFT_MT202_COV'
  | 'ISO20022_PACS008'
  | 'ISO20022_PACS009';

export type TxLifecycleState =
  | 'INITIATED'
  | 'VALIDATED'
  | 'AUTHORIZED'
  | 'SCREENING'
  | 'APPROVED'
  | 'SETTLEMENT_PENDING'
  | 'SETTLED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'FAILED'
  | 'REVERSED'
  | 'UNDER_REVIEW'
  | 'ON_HOLD';

export type AmlTypologyId =
  | 'STRUCTURING'
  | 'SMURFING'
  | 'LAYERING'
  | 'FUNNEL_ACCOUNTS'
  | 'MONEY_MULES'
  | 'RAPID_FUND_MOVEMENT'
  | 'CIRCULAR_TRANSFERS'
  | 'ROUND_TRIPPING'
  | 'DORMANT_ACTIVATION'
  | 'UNUSUAL_CASH_DEPOSITS'
  | 'MULTIPLE_BRANCH_DEPOSITS'
  | 'UNUSUAL_CROSS_BORDER'
  | 'HIGH_RISK_COUNTERPARTY'
  | 'UNUSUAL_CORPORATE_PAYMENTS'
  | 'TRADE_BASED_ML'
  | 'INVOICE_MANIPULATION'
  | 'DUPLICATE_TRADE_DOCS'
  | 'UNUSUAL_SHIPPING_ROUTES'
  | 'UNUSUAL_MERCHANT_ACTIVITY'
  | 'ACCOUNT_TAKEOVER'
  | 'THIRD_PARTY_FUNDING'
  | 'UNEXPLAINED_VOLUME_SPIKE'
  | 'BENEFICIARY_CONCENTRATION'
  | 'HIGH_RISK_JURISDICTION'
  | 'BEHAVIOURAL_SHIFT';

export interface TwinBranch {
  id: string;
  code: string;
  name: string;
  city: string;
  country: string;
  operatingHoursUtc: string;
  isOpenToday: boolean;
}

export interface TwinCustomer {
  id: string;
  type: 'INDIVIDUAL' | 'CORPORATE';
  name: string;
  segment: 'RETAIL' | 'SME' | 'COMMERCIAL' | 'CORPORATE' | 'PEP_WATCH';
  occupationOrSector: string;
  monthlyIncomeUsd: number;
  expectedMonthlyActivityUsd: number;
  sourceOfFunds: string;
  nationality: string;
  residencyCountry: string;
  riskRating: 'LOW' | 'MEDIUM' | 'HIGH_EDD';
  kycStatus: 'VERIFIED' | 'EXPIRING_SOON' | 'OVERDUE';
  kycExpiryIso: string;
  pepStatus: boolean;
  beneficialOwners: Array<{ name: string; pct: number; pep: boolean }>;
}

export interface TwinAccount {
  id: string;
  customerId: string;
  branchId: string;
  type: AccountType;
  currency: TwinCurrency;
  openedDate: string;
  currentBalance: number;
  availableBalance: number;
  pendingBalance: number;
  ledgerBalance: number;
  status: AccountStatus;
  dailyLimitUsd: number;
  riskClassification: 'LOW' | 'MEDIUM' | 'HIGH';
  holdsTotal: number;
}

export interface TwinBeneficiary {
  id: string;
  customerId: string;
  name: string;
  bankBic: string;
  accountRef: string;
  country: string;
  relationship: string;
}

export interface TwinMerchant {
  id: string;
  name: string;
  mccCode: string;
  accountId: string;
  settlementCycle: 'T+0' | 'T+1' | 'WEEKLY';
  expectedTicketUsd: number;
}

export interface AccountHold {
  id: string;
  accountId: string;
  txId?: string;
  amount: number;
  currency: TwinCurrency;
  reasonCode: string;
  status: 'ACTIVE' | 'RELEASED' | 'CAPTURED';
  createdAt: string;
}

export interface LedgerEntry {
  id: string;
  journalId: string;
  accountId: string;
  entryType: 'DEBIT' | 'CREDIT';
  amount: number;
  currency: TwinCurrency;
  balanceAfter: number;
  state: 'PENDING' | 'SETTLED' | 'REVERSED';
  postingReference: string;
  createdAt: string;
}

export interface LedgerJournal {
  id: string;
  idempotencyKey: string;
  txId: string;
  description: string;
  currency: TwinCurrency;
  status: 'PENDING' | 'POSTED' | 'REVERSED';
  entries: LedgerEntry[];
  createdAt: string;
}

export interface TriggeredRuleHit {
  ruleId: string;
  ruleName: string;
  version: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  category: 'RULE' | 'STATISTICAL' | 'ML' | 'GRAPH' | 'TEMPORAL';
  scoreContribution: number;
  reason: string;
}

export interface TwinTransaction {
  id: string;
  originalRef: string;
  idempotencyKey: string;
  customerId: string;
  sourceAccountId: string;
  destinationAccountId: string;
  beneficiaryId?: string;
  amount: number;
  currency: TwinCurrency;
  exchangeRateToBdt: number;
  convertedAmountBdt: number;
  convertedAmountUsd: number;
  feeAmount: number;
  timestamp: string;
  settlementTimestamp?: string;
  channel: PaymentChannel;
  rail: PaymentRail;
  txType: 'DOMESTIC_TRANSFER' | 'CASH_DEPOSIT' | 'CASH_WITHDRAWAL' | 'MERCHANT_SETTLEMENT' | 'CROSS_BORDER_WIRE' | 'FX_CONVERSION' | 'PAYROLL' | 'REVERSAL';
  originCountry: string;
  destinationCountry: string;
  branchId: string;
  counterpartyBankBic: string;
  paymentPurpose: string;
  paymentReference: string;
  lifecycleState: TxLifecycleState;
  riskClassification: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  riskScore: number; // Calibrated probability 0..1
  decisionTier: 1 | 2 | 3;
  triggeredRules: TriggeredRuleHit[];
  explanationSummary: string;
  relatedTxIds: string[];
  journalId?: string;
  scenarioId?: string;
  groundTruthLabel: 0 | 1; // 1 = injected suspicious scenario, 0 = licit traffic
  typology?: AmlTypologyId;
  latencyMs: number;
  isDuplicateAttempt?: boolean;
}

export interface TradeFinanceInstrument {
  lcNumber: string;
  messageType: 'MT700' | 'MT707';
  applicantAccountId: string;
  beneficiaryName: string;
  beneficiaryCountry: string;
  hsCode: string;
  goodsDescription: string;
  declaredUnitUsd: number;
  benchmarkUnitUsd: number;
  quantityKg: number;
  billOfLadingRef: string;
  customsEntryRef: string;
  routeFrom: string;
  routeTo: string;
  discrepancyFlags: string[];
  status: 'ISSUED' | 'AMENDED' | 'PRESENTED' | 'DISCREPANCY_HOLD' | 'SETTLED';
}

export interface SimulationConfig {
  profile: SimulationProfileId;
  seed: number;
  activeCustomers: number;
  activeAccounts: number;
  batchSize: number;
  speedMultiplier: 1 | 2 | 5 | 10;
  suspiciousRatioPct: number; // 0..100
  internationalRatioPct: number; // 0..100
  enabledTypologies: AmlTypologyId[];
  mode: 'MIXED' | 'NORMAL_ONLY' | 'SUSPICIOUS_ONLY';
}

export interface TwinRuleDefinition {
  id: string;
  version: string;
  name: string;
  description: string;
  category: 'VELOCITY' | 'STRUCTURING' | 'CASH' | 'GEOGRAPHY' | 'DORMANCY' | 'CONCENTRATION' | 'CROSS_BORDER' | 'TRADE' | 'GRAPH';
  thresholdValue: number;
  thresholdUnit: string;
  jurisdiction: 'BD_BFIU' | 'US_FINCEN' | 'EU_AMLA' | 'GLOBAL';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'APPROVED' | 'DRAFT' | 'DEPRECATED';
  effectiveDate: string;
  enabled: boolean;
}
