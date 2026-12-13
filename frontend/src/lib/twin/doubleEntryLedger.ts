import type {
  AccountHold,
  LedgerEntry,
  LedgerJournal,
  PaymentRail,
  TwinAccount,
  TwinCurrency,
  TwinTransaction,
  TxLifecycleState,
} from './types';
import { BDT_PER_UNIT, convertCurrency } from './prng';

/**
 * Valid transaction lifecycle state transitions implementing rail-safe FSM rules.
 */
export const VALID_TX_TRANSITIONS: Record<TxLifecycleState, TxLifecycleState[]> = {
  INITIATED: ['VALIDATED', 'REJECTED', 'CANCELLED', 'FAILED'],
  VALIDATED: ['AUTHORIZED', 'REJECTED', 'CANCELLED', 'FAILED'],
  AUTHORIZED: ['SCREENING', 'ON_HOLD', 'UNDER_REVIEW', 'CANCELLED'],
  SCREENING: ['APPROVED', 'UNDER_REVIEW', 'ON_HOLD', 'REJECTED'],
  APPROVED: ['SETTLEMENT_PENDING', 'SETTLED', 'FAILED'],
  SETTLEMENT_PENDING: ['SETTLED', 'FAILED', 'REVERSED', 'EXPIRED', 'ON_HOLD'],
  UNDER_REVIEW: ['APPROVED', 'REJECTED', 'ON_HOLD', 'CANCELLED'],
  ON_HOLD: ['APPROVED', 'UNDER_REVIEW', 'REJECTED', 'CANCELLED'],
  SETTLED: ['REVERSED'],
  REJECTED: [],
  CANCELLED: [],
  EXPIRED: [],
  FAILED: [],
  REVERSED: [],
};

export function canTransitionState(from: TxLifecycleState, to: TxLifecycleState): boolean {
  if (from === to) return true;
  return VALID_TX_TRANSITIONS[from]?.includes(to) ?? false;
}

export const DOMESTIC_BDT_ONLY_RAILS: ReadonlySet<PaymentRail> = new Set([
  'RTGS',
  'BEFTN',
  'NPSB',
  'MFS_BKASH',
  'MFS_NAGAD',
  'AGENT_BANKING',
  'ATM_SETTLEMENT',
  'CHEQUE',
]);

export const CROSS_BORDER_FX_RAILS: ReadonlySet<PaymentRail> = new Set([
  'SWIFT_MT103',
  'SWIFT_MT202',
  'SWIFT_MT202_COV',
  'ISO20022_PACS008',
  'ISO20022_PACS009',
]);

export const DEFAULT_MFS_SINGLE_TX_LIMIT_BDT = 500000;

/**
 * Validates clearing rail currency and Bangladesh Bank regulatory limits.
 * Source: Bangladesh Bank Payment Systems Department (PSD) BD-RTGS / BEFTN / NPSB rules
 * and Bangladesh Bank MFS Regulations (domestic retail/commercial clearing strictly in BDT;
 * cross-border FX settlement restricted to SWIFT MT103/202 and ISO 20022 pacs.008/009).
 */
export function validateRailCurrencyAndLimits(
  rail: PaymentRail,
  currency: TwinCurrency,
  amountBdt: number,
  mfsLimitBdt = DEFAULT_MFS_SINGLE_TX_LIMIT_BDT
): { ok: true } | { ok: false; error: string } {
  if (DOMESTIC_BDT_ONLY_RAILS.has(rail) && currency !== 'BDT') {
    return {
      ok: false,
      error: `Domestic clearing rail ${rail} settles strictly in BDT per Bangladesh Bank PSD rules; ${currency} must route over SWIFT MT103 or ISO 20022 pacs.008.`,
    };
  }
  if ((rail === 'MFS_BKASH' || rail === 'MFS_NAGAD') && amountBdt > mfsLimitBdt) {
    return {
      ok: false,
      error: `${rail} single transfer (৳${Math.round(amountBdt).toLocaleString('en-IN')}) exceeds configured MFS wallet ceiling of ৳${Math.round(mfsLimitBdt).toLocaleString('en-IN')}.`,
    };
  }
  return { ok: true };
}

export function computeRailFee(amount: number, currency: TwinCurrency, rail: PaymentRail): number {
  const usdEq = (amount * BDT_PER_UNIT[currency]) / 120.0;
  let feeUsd = 0;
  if (rail === 'INTERNAL' || rail === 'BEFTN' || rail === 'AGENT_BANKING') feeUsd = 0;
  else if (rail === 'RTGS') feeUsd = 0.85;
  else if (rail === 'NPSB' || rail === 'ATM_SETTLEMENT' || rail === 'MFS_BKASH' || rail === 'MFS_NAGAD') {
    feeUsd = Number((usdEq * 0.0025).toFixed(2));
  } else if (rail === 'SWIFT_MT103' || rail === 'SWIFT_MT202' || rail === 'SWIFT_MT202_COV' || rail.startsWith('ISO20022')) {
    feeUsd = Number(Math.max(15, Math.min(85, usdEq * 0.0015)).toFixed(2));
  } else {
    feeUsd = 1.0;
  }
  return convertCurrency(feeUsd, 'USD', currency);
}

export interface LedgerPostOutcome {
  ok: boolean;
  duplicateIdempotent: boolean;
  error?: string;
  journal?: LedgerJournal;
  transaction: TwinTransaction;
}

export interface ReconciliationSummary {
  totalJournalsChecked: number;
  unbalancedJournals: string[];
  accountsChecked: number;
  unreconciledAccounts: Array<{ accountId: string; expected: number; actual: number }>;
  isBalanced: boolean;
}

/**
 * Maintains double-entry accounting invariants across accounts, holds, journals, and entries:
 * 1) Every posted journal satisfies SUM(debits) == SUM(credits).
 * 2) Pending transactions only adjust available/pending balances, never settled ledger balance.
 * 3) Duplicate idempotency keys return the previously posted journal without double debiting.
 */
export class DoubleEntryLedgerEngine {
  private journalsByIdempotency = new Map<string, LedgerJournal>();
  private glFeeAccountId = 'GL-FEE-INCOME';
  private seq = 0;

  constructor(private readonly accounts: Map<string, TwinAccount>) {}

  private nextId(prefix: string): string {
    this.seq += 1;
    return `${prefix}-2026-${String(this.seq).padStart(5, '0')}`;
  }

  public getAccount(accountId: string): TwinAccount | undefined {
    return this.accounts.get(accountId);
  }

  public transitionTransactionState(tx: TwinTransaction, nextState: TxLifecycleState): boolean {
    if (!canTransitionState(tx.lifecycleState, nextState)) {
      return false;
    }
    tx.lifecycleState = nextState;
    return true;
  }

  /**
   * Reserves pending funds or rejects invalid source/destination accounts before screening.
   */
  public authorizeAndReserve(
    tx: TwinTransaction,
    mfsLimitBdt = DEFAULT_MFS_SINGLE_TX_LIMIT_BDT
  ): { ok: boolean; error?: string; hold?: AccountHold } {
    if ((tx.rail as string).includes('MT700')) {
      tx.lifecycleState = 'REJECTED';
      return { ok: false, error: 'MT700 documentary credits must be processed by Trade Finance desk.' };
    }

    const railCheck = validateRailCurrencyAndLimits(
      tx.rail,
      tx.currency,
      tx.convertedAmountBdt,
      mfsLimitBdt
    );
    if (!railCheck.ok) {
      tx.lifecycleState = 'REJECTED';
      return { ok: false, error: railCheck.error };
    }

    const src = this.accounts.get(tx.sourceAccountId);
    const dst = this.accounts.get(tx.destinationAccountId);
    if (!src || !dst) {
      tx.lifecycleState = 'FAILED';
      return { ok: false, error: 'Unknown source or destination account.' };
    }

    if (src.status === 'FROZEN' || src.status === 'CLOSED' || src.status === 'DEBIT_HOLD') {
      tx.lifecycleState = 'REJECTED';
      return { ok: false, error: `Source account ${src.id} status '${src.status}' prohibits debit.` };
    }

    const debitNeeded = Number((tx.amount + tx.feeAmount).toFixed(2));
    if (tx.txType !== 'CASH_DEPOSIT' && src.type !== 'INTERNAL_GL' && src.availableBalance < debitNeeded) {
      tx.lifecycleState = 'FAILED';
      return { ok: false, error: 'Insufficient available balance.' };
    }

    this.transitionTransactionState(tx, 'VALIDATED');
    this.transitionTransactionState(tx, 'AUTHORIZED');

    if (tx.txType !== 'CASH_DEPOSIT' && src.type !== 'INTERNAL_GL') {
      src.availableBalance = Number((src.availableBalance - debitNeeded).toFixed(2));
      src.pendingBalance = Number((src.pendingBalance + debitNeeded).toFixed(2));
    }

    const hold: AccountHold = {
      id: this.nextId('HLD'),
      accountId: src.id,
      txId: tx.id,
      amount: debitNeeded,
      currency: tx.currency,
      reasonCode: 'PRE_CLEARING_RESERVE',
      status: 'ACTIVE',
      createdAt: tx.timestamp,
    };

    return { ok: true, hold };
  }

  /**
   * Posts a balanced double-entry journal upon transaction settlement.
   */
  public settleTransaction(tx: TwinTransaction, journals: LedgerJournal[]): LedgerPostOutcome {
    const existing = this.journalsByIdempotency.get(tx.idempotencyKey);
    if (existing) {
      return {
        ok: true,
        duplicateIdempotent: true,
        journal: existing,
        transaction: { ...tx, isDuplicateAttempt: true, journalId: existing.id, lifecycleState: 'SETTLED' },
      };
    }

    const src = this.accounts.get(tx.sourceAccountId);
    const dst = this.accounts.get(tx.destinationAccountId);
    if (!src || !dst) {
      tx.lifecycleState = 'FAILED';
      return { ok: false, duplicateIdempotent: false, error: 'Missing counterparty account.', transaction: tx };
    }

    if (tx.lifecycleState === 'ON_HOLD' || tx.lifecycleState === 'REJECTED' || tx.lifecycleState === 'FROZEN' as TxLifecycleState) {
      return { ok: false, duplicateIdempotent: false, error: `Cannot settle transaction in state ${tx.lifecycleState}.`, transaction: tx };
    }

    if (tx.lifecycleState === 'INITIATED') {
      const auth = this.authorizeAndReserve(tx);
      if (!auth.ok) return { ok: false, duplicateIdempotent: false, error: auth.error, transaction: tx };
    }

    this.transitionTransactionState(tx, 'SCREENING');
    this.transitionTransactionState(tx, 'APPROVED');
    this.transitionTransactionState(tx, 'SETTLEMENT_PENDING');

    const journalId = this.nextId('JRN');
    const principal = Number(tx.amount.toFixed(2));
    const fee = Number(tx.feeAmount.toFixed(2));
    const totalDebit = Number((principal + fee).toFixed(2));
    const nowIso = tx.settlementTimestamp || tx.timestamp;

    // Release pending reservation cleanly before posting final settled entries
    if (tx.txType !== 'CASH_DEPOSIT' && src.type !== 'INTERNAL_GL') {
      src.pendingBalance = Number(Math.max(0, src.pendingBalance - totalDebit).toFixed(2));
      src.currentBalance = Number((src.currentBalance - totalDebit).toFixed(2));
      src.ledgerBalance = Number((src.ledgerBalance - totalDebit).toFixed(2));
    } else {
      // Cash deposit debits internal vault/teller clearing and credits customer account
      src.currentBalance = Number((src.currentBalance - totalDebit).toFixed(2));
      src.ledgerBalance = Number((src.ledgerBalance - totalDebit).toFixed(2));
      src.availableBalance = Number((src.availableBalance - totalDebit).toFixed(2));
    }

    const dstCreditInDstCurrency = convertCurrency(principal, tx.currency, dst.currency);
    dst.currentBalance = Number((dst.currentBalance + dstCreditInDstCurrency).toFixed(2));
    dst.availableBalance = Number((dst.availableBalance + dstCreditInDstCurrency).toFixed(2));
    dst.ledgerBalance = Number((dst.ledgerBalance + dstCreditInDstCurrency).toFixed(2));

    const glFee = this.accounts.get(this.glFeeAccountId);
    if (glFee && fee > 0) {
      const feeInGl = convertCurrency(fee, tx.currency, glFee.currency);
      glFee.currentBalance = Number((glFee.currentBalance + feeInGl).toFixed(2));
      glFee.availableBalance = Number((glFee.availableBalance + feeInGl).toFixed(2));
      glFee.ledgerBalance = Number((glFee.ledgerBalance + feeInGl).toFixed(2));
    }

    // Balanced entries in transaction's settlement currency
    const entries: LedgerEntry[] = [
      {
        id: this.nextId('ENT'),
        journalId,
        accountId: src.id,
        entryType: 'DEBIT',
        amount: totalDebit,
        currency: tx.currency,
        balanceAfter: src.ledgerBalance,
        state: 'SETTLED',
        postingReference: tx.originalRef,
        createdAt: nowIso,
      },
      {
        id: this.nextId('ENT'),
        journalId,
        accountId: dst.id,
        entryType: 'CREDIT',
        amount: principal,
        currency: tx.currency,
        balanceAfter: dst.ledgerBalance,
        state: 'SETTLED',
        postingReference: tx.originalRef,
        createdAt: nowIso,
      },
    ];

    if (fee > 0 && glFee) {
      entries.push({
        id: this.nextId('ENT'),
        journalId,
        accountId: glFee.id,
        entryType: 'CREDIT',
        amount: fee,
        currency: tx.currency,
        balanceAfter: glFee.ledgerBalance,
        state: 'SETTLED',
        postingReference: `${tx.originalRef}-FEE`,
        createdAt: nowIso,
      });
    }

    const journal: LedgerJournal = {
      id: journalId,
      idempotencyKey: tx.idempotencyKey,
      txId: tx.id,
      description: `${tx.rail} · ${tx.paymentPurpose}`,
      currency: tx.currency,
      status: 'POSTED',
      entries,
      createdAt: nowIso,
    };

    if (!DoubleEntryLedgerEngine.isJournalBalanced(journal)) {
      return { ok: false, duplicateIdempotent: false, error: 'Accounting invariant violation: debits != credits', transaction: tx };
    }

    this.journalsByIdempotency.set(tx.idempotencyKey, journal);
    journals.unshift(journal);
    tx.lifecycleState = 'SETTLED';
    tx.settlementTimestamp = nowIso;
    tx.journalId = journalId;

    return { ok: true, duplicateIdempotent: false, journal, transaction: tx };
  }

  /**
   * Executes a full double-entry reversal journal on a settled transaction without duplicating reversals.
   */
  public reverseTransaction(
    tx: TwinTransaction,
    journals: LedgerJournal[],
    reason = 'Supervisor reversal requested'
  ): LedgerPostOutcome {
    if (tx.lifecycleState === 'REVERSED') {
      return { ok: false, duplicateIdempotent: true, error: 'Transaction already reversed.', transaction: tx };
    }
    if (tx.lifecycleState !== 'SETTLED') {
      return { ok: false, duplicateIdempotent: false, error: `Only settled transactions may be reversed (current: ${tx.lifecycleState}).`, transaction: tx };
    }

    const revIdemKey = `${tx.idempotencyKey}:REV`;
    if (this.journalsByIdempotency.has(revIdemKey)) {
      const existingRev = this.journalsByIdempotency.get(revIdemKey)!;
      return { ok: true, duplicateIdempotent: true, journal: existingRev, transaction: tx };
    }

    const src = this.accounts.get(tx.sourceAccountId);
    const dst = this.accounts.get(tx.destinationAccountId);
    if (!src || !dst) {
      return { ok: false, duplicateIdempotent: false, error: 'Counterparty account missing for reversal.', transaction: tx };
    }

    const nowIso = new Date().toISOString();
    const journalId = this.nextId('JRN-REV');
    const principal = Number(tx.amount.toFixed(2));
    const dstDebit = convertCurrency(principal, tx.currency, dst.currency);

    dst.currentBalance = Number((dst.currentBalance - dstDebit).toFixed(2));
    dst.availableBalance = Number((dst.availableBalance - dstDebit).toFixed(2));
    dst.ledgerBalance = Number((dst.ledgerBalance - dstDebit).toFixed(2));

    src.currentBalance = Number((src.currentBalance + principal).toFixed(2));
    src.availableBalance = Number((src.availableBalance + principal).toFixed(2));
    src.ledgerBalance = Number((src.ledgerBalance + principal).toFixed(2));

    const revJournal: LedgerJournal = {
      id: journalId,
      idempotencyKey: revIdemKey,
      txId: tx.id,
      description: `REVERSAL (${tx.id}): ${reason}`,
      currency: tx.currency,
      status: 'REVERSED',
      entries: [
        {
          id: this.nextId('ENT'),
          journalId,
          accountId: dst.id,
          entryType: 'DEBIT',
          amount: principal,
          currency: tx.currency,
          balanceAfter: dst.ledgerBalance,
          state: 'REVERSED',
          postingReference: `${tx.originalRef}-REV`,
          createdAt: nowIso,
        },
        {
          id: this.nextId('ENT'),
          journalId,
          accountId: src.id,
          entryType: 'CREDIT',
          amount: principal,
          currency: tx.currency,
          balanceAfter: src.ledgerBalance,
          state: 'REVERSED',
          postingReference: `${tx.originalRef}-REV`,
          createdAt: nowIso,
        },
      ],
      createdAt: nowIso,
    };

    if (!DoubleEntryLedgerEngine.isJournalBalanced(revJournal)) {
      return { ok: false, duplicateIdempotent: false, error: 'Reversal journal unbalanced.', transaction: tx };
    }

    this.journalsByIdempotency.set(revIdemKey, revJournal);
    journals.unshift(revJournal);
    this.transitionTransactionState(tx, 'REVERSED');
    return { ok: true, duplicateIdempotent: false, journal: revJournal, transaction: tx };
  }

  public static isJournalBalanced(journal: LedgerJournal): boolean {
    const debits = journal.entries
      .filter((e) => e.entryType === 'DEBIT')
      .reduce((s, e) => s + e.amount, 0);
    const credits = journal.entries
      .filter((e) => e.entryType === 'CREDIT')
      .reduce((s, e) => s + e.amount, 0);
    return Math.abs(debits - credits) < 0.01;
  }

  public static verifyAllJournals(journals: LedgerJournal[]): ReconciliationSummary {
    const unbalanced: string[] = [];
    for (const j of journals) {
      if (!DoubleEntryLedgerEngine.isJournalBalanced(j)) {
        unbalanced.push(j.id);
      }
    }
    return {
      totalJournalsChecked: journals.length,
      unbalancedJournals: unbalanced,
      accountsChecked: 0,
      unreconciledAccounts: [],
      isBalanced: unbalanced.length === 0,
    };
  }
}
