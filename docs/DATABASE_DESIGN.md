# Intelligent-AML Database Design

## 1. Core Banking & AML Relational Schema (PostgreSQL 16 + TypeScript Twin Mirror)

### Core Banking Entities
1. `branches (branch_id, code, name, city, country, operating_hours_utc, is_holiday_aware)`
2. `customers (customer_id, customer_type, full_name, segment, occupation_or_sector, monthly_income_usd, expected_monthly_turnover_usd, risk_rating, kyc_status, kyc_expiry_date, pep_flag, residency_country)`
3. `accounts (account_id, customer_id FK, branch_id FK, account_type [SAVINGS|CURRENT|SALARY|CORPORATE|FIXED_DEPOSIT|FCY|NRA|WALLET|MERCHANT|NOSTRO], currency, opened_at, status, available_balance, pending_balance, ledger_balance, daily_limit_usd)`
4. `beneficiaries (beneficiary_id, customer_id FK, name, bank_bic, account_ref, country, relationship_type, risk_flag)`
5. `merchants (merchant_id, legal_name, mcc_code, settlement_account_id FK, country, expected_ticket_usd)`

### Double-Entry Ledger & Payment Processing
6. `journals (journal_id, idempotency_key UNIQUE, tx_id, description, currency, created_at, status [PENDING|POSTED|REVERSED])`
7. `ledger_entries (entry_id, journal_id FK, account_id FK, entry_type [DEBIT|CREDIT], amount, currency, balance_after, entry_state [PENDING|SETTLED|REVERSED], posting_ref, created_at)`
   - **Constraint / Invariant**: For every balanced journal, `SUM(debits) == SUM(credits)`.
8. `transactions (tx_id, idempotency_key UNIQUE, source_account_id, destination_account_id, channel, rail, tx_type, amount, currency, fx_rate, fee_amount, converted_amount_bdt, lifecycle_state, initiated_at, settled_at, scenario_id, typology_ground_truth)`
9. `account_holds (hold_id, account_id FK, tx_id, amount, currency, reason_code, status [ACTIVE|RELEASED], placed_by, created_at)`

### AML Monitoring, Investigations & Reporting
10. `rules (rule_id, version, name, category, threshold_json, jurisdiction, severity, status [DRAFT|APPROVED|DEPRECATED], effective_from)`
11. `alerts (alert_id, deduplication_key UNIQUE, tx_id, account_id, risk_score, tier_code, lifecycle_state [GENERATED|TRIAGED|ASSIGNED|INVESTIGATING|ESCALATED|PENDING_INFORMATION|REVIEWED|CLOSED], triggered_rule_ids_json, explanation_json)`
12. `cases`, `case_evidence`, `rfi_requests`, `sar_reports`, `audit_ledger`, `model_registry`, `users`.

## 2. Migration Safety
New DDL additions (`deploy/docker/02-digital-twin-core-banking.sql`) use additive `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS` without dropping or mutating existing tables in `init-postgres.sql`.
