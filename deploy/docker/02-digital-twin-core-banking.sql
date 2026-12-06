-- ==============================================================================
-- Intelligent-AML Banking Digital Twin & Double-Entry Core Banking Migration
-- Additive PostgreSQL 16 DDL preserving existing operational tables cleanly.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS branches (
    branch_id VARCHAR(64) PRIMARY KEY,
    branch_code VARCHAR(32) UNIQUE NOT NULL,
    name VARCHAR(160) NOT NULL,
    city VARCHAR(96) NOT NULL,
    country CHAR(3) NOT NULL DEFAULT 'BGD',
    operating_hours_utc VARCHAR(32) NOT NULL DEFAULT '03:00-11:00',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS banking_customers (
    customer_id VARCHAR(64) PRIMARY KEY,
    customer_type VARCHAR(24) NOT NULL CHECK (customer_type IN ('INDIVIDUAL', 'CORPORATE')),
    full_name VARCHAR(200) NOT NULL,
    segment VARCHAR(64) NOT NULL,
    occupation_or_sector VARCHAR(128) NOT NULL,
    monthly_income_usd DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    expected_monthly_turnover_usd DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    risk_rating VARCHAR(32) NOT NULL DEFAULT 'LOW',
    kyc_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED',
    kyc_expiry_date DATE NOT NULL,
    pep_flag BOOLEAN NOT NULL DEFAULT FALSE,
    residency_country CHAR(3) NOT NULL DEFAULT 'BGD',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bank_accounts (
    account_id VARCHAR(64) PRIMARY KEY,
    customer_id VARCHAR(64) NOT NULL REFERENCES banking_customers(customer_id) ON DELETE CASCADE,
    branch_id VARCHAR(64) NOT NULL REFERENCES branches(branch_id),
    account_type VARCHAR(32) NOT NULL CHECK (account_type IN (
        'SAVINGS', 'CURRENT', 'SALARY', 'CORPORATE', 'FIXED_DEPOSIT',
        'FOREIGN_CURRENCY', 'NON_RESIDENT', 'WALLET', 'MERCHANT', 'CORRESPONDENT_NOSTRO'
    )),
    currency VARCHAR(8) NOT NULL DEFAULT 'BDT',
    opened_date DATE NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DORMANT', 'DEBIT_HOLD', 'FROZEN', 'CLOSED')),
    current_balance DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    available_balance DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    pending_balance DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    ledger_balance DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    daily_limit_usd DOUBLE PRECISION NOT NULL DEFAULT 25000.0,
    risk_classification VARCHAR(32) NOT NULL DEFAULT 'LOW',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_accounts_customer ON bank_accounts(customer_id);
CREATE INDEX IF NOT EXISTS idx_accounts_branch ON bank_accounts(branch_id);

CREATE TABLE IF NOT EXISTS account_holds (
    hold_id VARCHAR(64) PRIMARY KEY,
    account_id VARCHAR(64) NOT NULL REFERENCES bank_accounts(account_id),
    tx_id VARCHAR(96),
    amount DOUBLE PRECISION NOT NULL CHECK (amount > 0),
    currency VARCHAR(8) NOT NULL,
    reason_code VARCHAR(64) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RELEASED', 'CAPTURED')),
    placed_by VARCHAR(96) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS journals (
    journal_id VARCHAR(64) PRIMARY KEY,
    idempotency_key VARCHAR(128) UNIQUE NOT NULL,
    tx_id VARCHAR(96) NOT NULL,
    description VARCHAR(256) NOT NULL,
    currency VARCHAR(8) NOT NULL,
    status VARCHAR(24) NOT NULL CHECK (status IN ('PENDING', 'POSTED', 'REVERSED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ledger_entries (
    entry_id VARCHAR(64) PRIMARY KEY,
    journal_id VARCHAR(64) NOT NULL REFERENCES journals(journal_id) ON DELETE CASCADE,
    account_id VARCHAR(64) NOT NULL REFERENCES bank_accounts(account_id),
    entry_type VARCHAR(12) NOT NULL CHECK (entry_type IN ('DEBIT', 'CREDIT')),
    amount DOUBLE PRECISION NOT NULL CHECK (amount >= 0),
    currency VARCHAR(8) NOT NULL,
    balance_after DOUBLE PRECISION NOT NULL,
    entry_state VARCHAR(24) NOT NULL CHECK (entry_state IN ('PENDING', 'SETTLED', 'REVERSED')),
    posting_reference VARCHAR(128) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ledger_account ON ledger_entries(account_id);
CREATE INDEX IF NOT EXISTS idx_ledger_journal ON ledger_entries(journal_id);

CREATE TABLE IF NOT EXISTS core_transactions (
    tx_id VARCHAR(96) PRIMARY KEY,
    idempotency_key VARCHAR(128) UNIQUE NOT NULL,
    parent_tx_id VARCHAR(96),
    customer_id VARCHAR(64) NOT NULL REFERENCES banking_customers(customer_id),
    source_account_id VARCHAR(64) NOT NULL REFERENCES bank_accounts(account_id),
    destination_account_id VARCHAR(64) NOT NULL REFERENCES bank_accounts(account_id),
    amount DOUBLE PRECISION NOT NULL CHECK (amount > 0),
    currency VARCHAR(8) NOT NULL,
    fx_rate DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    fee_amount DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    converted_amount_usd DOUBLE PRECISION NOT NULL,
    payment_channel VARCHAR(48) NOT NULL,
    payment_rail VARCHAR(48) NOT NULL,
    tx_type VARCHAR(48) NOT NULL,
    lifecycle_state VARCHAR(32) NOT NULL,
    origin_country CHAR(3) NOT NULL DEFAULT 'BGD',
    destination_country CHAR(3) NOT NULL DEFAULT 'BGD',
    scenario_id VARCHAR(64),
    typology_ground_truth VARCHAR(64),
    risk_score DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    triggered_rules_json TEXT NOT NULL DEFAULT '[]',
    initiated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    settled_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_core_tx_source ON core_transactions(source_account_id);
CREATE INDEX IF NOT EXISTS idx_core_tx_dest ON core_transactions(destination_account_id);
CREATE INDEX IF NOT EXISTS idx_core_tx_state ON core_transactions(lifecycle_state);
CREATE INDEX IF NOT EXISTS idx_core_tx_initiated ON core_transactions(initiated_at DESC);
