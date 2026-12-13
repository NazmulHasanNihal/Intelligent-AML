import { computeRailFee } from './doubleEntryLedger';
import type {
  AmlTypologyId,
  PaymentChannel,
  PaymentRail,
  TwinAccount,
  TwinCurrency,
  TwinTransaction,
} from './types';

export interface TypologyCatalogItem {
  id: AmlTypologyId;
  label: string;
  description: string;
  expectedMethod: string;
  severity: 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export const ALL_25_TYPOLOGIES: TypologyCatalogItem[] = [
  { id: 'STRUCTURING', label: 'Cash Structuring (< CTR)', description: 'Split deposits placed right below ৳10,00,000 reporting threshold.', expectedMethod: 'Rule + Aggregation Window', severity: 'HIGH' },
  { id: 'SMURFING', label: 'Multi-Mule Smurfing', description: 'Coordinated micro-deposits across multiple runner accounts into one hub.', expectedMethod: 'Graph Fan-In + Threshold', severity: 'HIGH' },
  { id: 'LAYERING', label: 'Rapid Multi-Hop Layering', description: 'Swift cross-rail forwarding across domestic and offshore entities.', expectedMethod: 'Flow Conservation + Velocity', severity: 'CRITICAL' },
  { id: 'FUNNEL_ACCOUNTS', label: 'Funnel Account Consolidation', description: 'Nationwide distributed inflows swept into a single outward wire.', expectedMethod: 'Geographic Dispersion + Inflow/Outflow Ratio', severity: 'HIGH' },
  { id: 'MONEY_MULES', label: 'Money Mule Cash Runners', description: 'Pass-through individual/agent wallets forwarding 95%+ immediately.', expectedMethod: 'Pass-Through Ratio + Dwell Time', severity: 'CRITICAL' },
  { id: 'RAPID_FUND_MOVEMENT', label: 'Rapid Fund Drain Burst', description: 'Incoming funds drained across multiple channels inside 15 minutes.', expectedMethod: 'Velocity Burst Window', severity: 'HIGH' },
  { id: 'CIRCULAR_TRANSFERS', label: 'Circular Wash Loop', description: 'A -> B -> C -> A cycle returning capital minus small fees.', expectedMethod: 'Directed Cycle Motif Detector', severity: 'CRITICAL' },
  { id: 'ROUND_TRIPPING', label: 'Offshore Round-Tripping', description: 'Funds wired offshore re-entering via third-party trade settlement.', expectedMethod: 'Cross-Border Cycle + Trade Correlation', severity: 'CRITICAL' },
  { id: 'DORMANT_ACTIVATION', label: 'Dormant Account Reactivation', description: 'Inactive low-balance account suddenly clearing large transfers.', expectedMethod: 'Dormancy State Jump Rule', severity: 'HIGH' },
  { id: 'UNUSUAL_CASH_DEPOSITS', label: 'Unusual Cash Intensive Burst', description: 'Cash deposits diverging >4x from declared occupation baseline.', expectedMethod: 'Statistical Z-Score Baseline', severity: 'MEDIUM' },
  { id: 'MULTIPLE_BRANCH_DEPOSITS', label: 'Same-Day Multi-Branch Cash', description: 'Cash drops placed sequentially across distinct city branches.', expectedMethod: 'Branch Spread + Same-Day Window', severity: 'HIGH' },
  { id: 'UNUSUAL_CROSS_BORDER', label: 'Anomalous Cross-Border Corridor', description: 'Retail profile abruptly initiating high-value SWIFT MT103 wires.', expectedMethod: 'Segment vs Rail Drift Rule', severity: 'HIGH' },
  { id: 'HIGH_RISK_COUNTERPARTY', label: 'Watchlisted / High-Risk Counterparty', description: 'Settlement involving sanctioned zone or watchlist-adjacent FZE.', expectedMethod: 'Watchlist + Corridor Check', severity: 'CRITICAL' },
  { id: 'UNUSUAL_CORPORATE_PAYMENTS', label: 'Corporate Treasury Deviation', description: 'Non-payroll out-of-sector transfers to unconnected shell accounts.', expectedMethod: 'Peer-Group Deviation + Statistical', severity: 'MEDIUM' },
  { id: 'TRADE_BASED_ML', label: 'TBML Over-Invoiced Capital Flight', description: 'Import unit valuation >300% over customs UN Comtrade baseline.', expectedMethod: 'Customs Unit-Price Benchmark', severity: 'CRITICAL' },
  { id: 'INVOICE_MANIPULATION', label: 'Invoice Split Under Threshold', description: 'Multiple sub-limit invoices referencing identical shipment lot.', expectedMethod: 'Reference Prefix Clustering', severity: 'HIGH' },
  { id: 'DUPLICATE_TRADE_DOCS', label: 'Duplicate Bill of Lading Reuse', description: 'Reused shipping/customs reference numbers across distinct wires.', expectedMethod: 'Document Reference Deduplication', severity: 'CRITICAL' },
  { id: 'UNUSUAL_SHIPPING_ROUTES', label: 'Free-Zone Corridor Diversion', description: 'Goods routed via high-risk free-zone transshipment hubs.', expectedMethod: 'Corridor Risk Rule', severity: 'HIGH' },
  { id: 'UNUSUAL_MERCHANT_ACTIVITY', label: 'Off-Hours Merchant Refund Burst', description: 'Abnormal round-amount settlements outside merchant category profile.', expectedMethod: 'Merchant Ticket Z-Score', severity: 'MEDIUM' },
  { id: 'ACCOUNT_TAKEOVER', label: 'Account Takeover Drain', description: 'Sudden new-device channel switch paired with immediate max-limit drain.', expectedMethod: 'Channel Switch + Velocity Spike', severity: 'CRITICAL' },
  { id: 'THIRD_PARTY_FUNDING', label: 'Unrelated Third-Party Funding', description: 'Repeated inflows from unrelated entities funding outward remittance.', expectedMethod: 'Ownership & Counterparty Mismatch', severity: 'HIGH' },
  { id: 'UNEXPLAINED_VOLUME_SPIKE', label: 'Unexplained Monthly Turnover Spike', description: 'Account activity exceeding 5x declared monthly turnover.', expectedMethod: 'Statistical Rolling Baseline', severity: 'MEDIUM' },
  { id: 'BENEFICIARY_CONCENTRATION', label: 'Single Beneficiary Concentration', description: 'Over 90% of multi-account funds funneling to one overseas entity.', expectedMethod: 'Graph Out-Degree Concentration', severity: 'HIGH' },
  { id: 'HIGH_RISK_JURISDICTION', label: 'Secrecy Jurisdiction Exposure', description: 'Transfers targeting tax haven / FATF grey/black list corridor.', expectedMethod: 'Country Risk Registry', severity: 'HIGH' },
  { id: 'BEHAVIOURAL_SHIFT', label: 'Change-Point Behavioural Shift', description: 'Abrupt shift in timing, ticket size, and rail mix relative to 90d baseline.', expectedMethod: 'Change-Point Statistical Detector', severity: 'MEDIUM' },
];

export interface GeneratedScenarioBundle {
  scenarioId: string;
  typology: AmlTypologyId;
  label: string;
  actors: string[];
  expectedDetectionMethod: string;
  expectedOutcome: string;
  severity: 'MEDIUM' | 'HIGH' | 'CRITICAL';
  investigationEvidence: string;
  transactions: TwinTransaction[];
}

export function generateTypologyScenario(
  typology: AmlTypologyId,
  accounts: TwinAccount[],
  baseTimestampMs = Date.now()
): GeneratedScenarioBundle {
  const catalog = ALL_25_TYPOLOGIES.find((t) => t.id === typology) || ALL_25_TYPOLOGIES[0]!;
  const scenarioId = `SCN-${typology}-${String(baseTimestampMs).slice(-6)}`;

  const nonGl = accounts.filter((a) => a.type !== 'INTERNAL_GL');
  const hub = nonGl.find((a) => a.id === 'BDM-0104-48291092') || nonGl[0]!;
  const muleA = nonGl.find((a) => a.id === 'MTC-0208-99123341') || nonGl[1 % nonGl.length]!;
  const muleB = nonGl.find((a) => a.id === 'MFS-BKASH-0171-8840') || nonGl[2 % nonGl.length]!;
  const dubai = nonGl.find((a) => a.id === 'AE-EBIL-4412-8819-3301') || nonGl[3 % nonGl.length]!;
  const cayman = nonGl.find((a) => a.id === 'KY-CIMA-7719-4402-1102') || nonGl[4 % nonGl.length]!;

  const makeTx = (
    stepIdx: number,
    src: TwinAccount,
    dst: TwinAccount,
    amount: number,
    currency: TwinCurrency,
    rail: PaymentRail,
    channel: PaymentChannel,
    purpose: string,
    destCountry = 'BGD'
  ): TwinTransaction => {
    const id = `TX-SCN-${typology.slice(0, 5)}-${String(baseTimestampMs).slice(-4)}-${stepIdx}`;
    const tsIso = new Date(baseTimestampMs + stepIdx * 180000).toISOString();
    const rate = currency === 'BDT' ? 1 : 120;
    const fee = computeRailFee(amount, currency, rail);
    return {
      id,
      originalRef: `SCNREF-${scenarioId}-${stepIdx}`,
      idempotencyKey: `IDEM-${scenarioId}-${stepIdx}`,
      customerId: src.customerId,
      sourceAccountId: src.id,
      destinationAccountId: dst.id,
      amount,
      currency,
      exchangeRateToBdt: rate,
      convertedAmountBdt: currency === 'BDT' ? amount : amount * rate,
      convertedAmountUsd: currency === 'BDT' ? Number((amount / 120).toFixed(2)) : amount,
      feeAmount: fee,
      timestamp: tsIso,
      channel,
      rail,
      txType: destCountry !== 'BGD' ? 'CROSS_BORDER_WIRE' : 'DOMESTIC_TRANSFER',
      originCountry: 'BGD',
      destinationCountry: destCountry,
      branchId: src.branchId,
      counterpartyBankBic: destCountry === 'ARE' ? 'EBILAEAD' : destCountry === 'CYM' ? 'CIMAKYKY' : 'BDMKBDDH',
      paymentPurpose: purpose,
      paymentReference: `${scenarioId}-${stepIdx}`,
      lifecycleState: 'INITIATED',
      riskClassification: catalog.severity,
      riskScore: 0.5,
      decisionTier: 2,
      triggeredRules: [],
      explanationSummary: '',
      relatedTxIds: [],
      scenarioId,
      groundTruthLabel: 1,
      typology,
      latencyMs: 0.48,
    };
  };

  let transactions: TwinTransaction[];
  switch (typology) {
    case 'STRUCTURING':
    case 'MULTIPLE_BRANCH_DEPOSITS':
      transactions = [
        makeTx(1, muleA, hub, 954000, 'BDT', 'BEFTN', 'BRANCH', 'Sub-CTR branch cash batch 1'),
        makeTx(2, muleA, hub, 948000, 'BDT', 'BEFTN', 'BRANCH', 'Sub-CTR branch cash batch 2'),
        makeTx(3, muleA, hub, 962000, 'BDT', 'RTGS', 'BRANCH', 'Sub-CTR branch cash batch 3'),
      ];
      break;
    case 'CIRCULAR_TRANSFERS':
    case 'ROUND_TRIPPING':
      transactions = [
        makeTx(1, hub, muleA, 38500, 'USD', 'INTERNAL', 'CORPORATE_PORTAL', 'Cycle hop 1 advance'),
        makeTx(2, muleA, dubai, 38100, 'USD', 'SWIFT_MT103', 'CORPORATE_PORTAL', 'Cycle hop 2 offshore trade', 'ARE'),
        makeTx(3, dubai, hub, 37700, 'USD', 'ISO20022_PACS008', 'CORPORATE_PORTAL', 'Cycle hop 3 return credit', 'BGD'),
      ];
      break;
    case 'SMURFING':
    case 'FUNNEL_ACCOUNTS':
    case 'MONEY_MULES':
    case 'RAPID_FUND_MOVEMENT':
      transactions = [
        makeTx(1, muleA, muleB, 420000, 'BDT', 'MFS_BKASH', 'AGENT_BANKING', 'Mule cash-in split 1'),
        makeTx(2, hub, muleB, 445000, 'BDT', 'MFS_NAGAD', 'MOBILE_APP', 'Mule cash-in split 2'),
        makeTx(3, muleB, dubai, 7100, 'USD', 'SWIFT_MT103', 'CORPORATE_PORTAL', 'Funnel consolidated outbound', 'ARE'),
      ];
      break;
    case 'HIGH_RISK_JURISDICTION':
    case 'HIGH_RISK_COUNTERPARTY':
    case 'LAYERING':
      transactions = [
        makeTx(1, hub, dubai, 29400, 'USD', 'SWIFT_MT103', 'CORPORATE_PORTAL', 'Free-zone intermediary leg', 'ARE'),
        makeTx(2, dubai, cayman, 28900, 'USD', 'SWIFT_MT202', 'CORPORATE_PORTAL', 'Secrecy jurisdiction settlement', 'CYM'),
      ];
      break;
    default:
      transactions = [
        makeTx(1, muleA, hub, 1704000, 'BDT', 'RTGS', 'CORPORATE_PORTAL', `${catalog.label} — primary trigger leg`),
        makeTx(2, hub, dubai, 13900, 'USD', 'ISO20022_PACS008', 'CORPORATE_PORTAL', `${catalog.label} — cross-border dispersion`, 'ARE'),
      ];
      break;
  }

  return {
    scenarioId,
    typology,
    label: catalog.label,
    actors: Array.from(new Set(transactions.flatMap((t) => [t.sourceAccountId, t.destinationAccountId]))),
    expectedDetectionMethod: catalog.expectedMethod,
    expectedOutcome: catalog.severity === 'CRITICAL' ? 'Tier 1 Hold & Case Escalation' : 'Tier 2 Officer Review',
    severity: catalog.severity,
    investigationEvidence: `${transactions.length} linked transfers totaling $${transactions.reduce((s, t) => s + t.convertedAmountUsd, 0).toLocaleString()} USD (${catalog.label}).`,
    transactions,
  };
}
