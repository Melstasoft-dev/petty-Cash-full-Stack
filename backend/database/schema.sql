-- Petty Cash Management System - PostgreSQL 17 Schema
-- Generated from ER Diagram (5nd.drawio.jpg)

BEGIN;

-- 1. COMPANY
CREATE TABLE IF NOT EXISTS company (
  company_id     BIGSERIAL PRIMARY KEY,
  name           VARCHAR(150) NOT NULL,
  code           VARCHAR(40)  NOT NULL UNIQUE,
  status         VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
  created_by     BIGINT,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. DEPARTMENT
CREATE TABLE IF NOT EXISTS department (
  department_id  BIGSERIAL PRIMARY KEY,
  company_id     BIGINT       NOT NULL REFERENCES company(company_id) ON DELETE RESTRICT,
  code           VARCHAR(40)  NOT NULL,
  status         VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
  created_by     BIGINT,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, code)
);

-- 3. USER
CREATE TABLE IF NOT EXISTS users (
  user_id        BIGSERIAL PRIMARY KEY,
  company_id     BIGINT       NOT NULL REFERENCES company(company_id) ON DELETE RESTRICT,
  department_id  BIGINT       REFERENCES department(department_id) ON DELETE SET NULL,
  epf_no         VARCHAR(50),
  full_name      VARCHAR(150) NOT NULL,
  email          VARCHAR(150) NOT NULL UNIQUE,
  password       TEXT         NOT NULL,
  status         VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
  created_by     BIGINT,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Self-referencing FKs for created_by after users exists
ALTER TABLE company
  ADD CONSTRAINT fk_company_created_by
  FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL;

ALTER TABLE department
  ADD CONSTRAINT fk_department_created_by
  FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL;

ALTER TABLE users
  ADD CONSTRAINT fk_users_created_by
  FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL;

-- 4. ROLE
CREATE TABLE IF NOT EXISTS roles (
  role_id        BIGSERIAL PRIMARY KEY,
  role_name      VARCHAR(80)  NOT NULL UNIQUE,
  description    TEXT,
  status         VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 5. USER_ROLE
CREATE TABLE IF NOT EXISTS user_role (
  user_role_id   BIGSERIAL PRIMARY KEY,
  user_id        BIGINT       NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  role_id        BIGINT       NOT NULL REFERENCES roles(role_id) ON DELETE CASCADE,
  assigned_by    BIGINT       REFERENCES users(user_id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role_id)
);

-- 6. ACTION
CREATE TABLE IF NOT EXISTS actions (
  action_id      BIGSERIAL PRIMARY KEY,
  action_name    VARCHAR(100) NOT NULL,
  action_code    VARCHAR(80)  NOT NULL UNIQUE,
  module_name    VARCHAR(80)  NOT NULL,
  description    TEXT,
  is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 7. ROLE_ACTION
CREATE TABLE IF NOT EXISTS role_action (
  role_action_id BIGSERIAL PRIMARY KEY,
  role_id        BIGINT       NOT NULL REFERENCES roles(role_id) ON DELETE CASCADE,
  action_id      BIGINT       NOT NULL REFERENCES actions(action_id) ON DELETE CASCADE,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (role_id, action_id)
);

-- 8. CATEGORY
CREATE TABLE IF NOT EXISTS category (
  category_id        BIGSERIAL PRIMARY KEY,
  company_id         BIGINT         NOT NULL REFERENCES company(company_id) ON DELETE RESTRICT,
  name               VARCHAR(120)   NOT NULL,
  cost_element_code  VARCHAR(50),
  description        TEXT,
  status             VARCHAR(20)    NOT NULL DEFAULT 'ACTIVE',
  created_by         BIGINT         REFERENCES users(user_id) ON DELETE SET NULL,
  created_at         TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, name)
);

-- 9. PETTY_CASH_ACCOUNT
CREATE TABLE IF NOT EXISTS petty_cash_account (
  account_id       BIGSERIAL PRIMARY KEY,
  department_id    BIGINT         NOT NULL REFERENCES department(department_id) ON DELETE RESTRICT,
  opening_balance  NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  current_balance  NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- 10. PETTY_CASH_REQUEST
-- requested_by: employee the request is raised for; user_id: user entering/submitting the request
CREATE TABLE IF NOT EXISTS petty_cash_request (
  request_id     BIGSERIAL PRIMARY KEY,
  company_id     BIGINT         NOT NULL REFERENCES company(company_id) ON DELETE RESTRICT,
  department_id  BIGINT         NOT NULL REFERENCES department(department_id) ON DELETE RESTRICT,
  requested_by   BIGINT         NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  category_id    BIGINT         NOT NULL REFERENCES category(category_id) ON DELETE RESTRICT,
  user_id        BIGINT         NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  request_type   VARCHAR(30)    NOT NULL,
  amount         NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  purpose        TEXT           NOT NULL,
  status         VARCHAR(30)    NOT NULL DEFAULT 'PENDING',
  created_at     TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- 11. APPROVAL_ACTION
CREATE TABLE IF NOT EXISTS approval_action (
  approval_id    BIGSERIAL PRIMARY KEY,
  request_id     BIGINT       NOT NULL REFERENCES petty_cash_request(request_id) ON DELETE CASCADE,
  approver_id    BIGINT       NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  action         VARCHAR(30)  NOT NULL,
  reason         TEXT,
  action_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 12. VOUCHER
CREATE TABLE IF NOT EXISTS voucher (
  voucher_id     BIGSERIAL PRIMARY KEY,
  voucher_no     VARCHAR(60)  NOT NULL UNIQUE,
  voucher_date   DATE         NOT NULL DEFAULT CURRENT_DATE,
  file_path      TEXT,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 13. PAYMENT
CREATE TABLE IF NOT EXISTS payment (
  payment_id     BIGSERIAL PRIMARY KEY,
  request_id     BIGINT         NOT NULL REFERENCES petty_cash_request(request_id) ON DELETE RESTRICT,
  paid_by        BIGINT         NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  amount         NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  paid_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  voucher_id     BIGINT         REFERENCES voucher(voucher_id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- 14. IOU_SETTLEMENT
CREATE TABLE IF NOT EXISTS iou_settlement (
  settlement_id  BIGSERIAL PRIMARY KEY,
  request_id     BIGINT         NOT NULL REFERENCES petty_cash_request(request_id) ON DELETE RESTRICT,
  verified_by    BIGINT         REFERENCES users(user_id) ON DELETE SET NULL,
  actual_spent   NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (actual_spent >= 0),
  cash_returned  NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (cash_returned >= 0),
  extra_paid     NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (extra_paid >= 0),
  status         VARCHAR(30)    NOT NULL DEFAULT 'SUBMITTED',
  submitted_at   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  settled_at     TIMESTAMPTZ,
  verified_at    TIMESTAMPTZ,
  created_at     TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- 15. RECEIPT
CREATE TABLE IF NOT EXISTS receipt (
  receipt_id       BIGSERIAL PRIMARY KEY,
  request_id       BIGINT       NOT NULL REFERENCES petty_cash_request(request_id) ON DELETE CASCADE,
  uploaded_by      BIGINT       NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  file_path        TEXT         NOT NULL,
  receipt_label    VARCHAR(150),
  uploaded_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  remarks          TEXT
);

-- 16. CASH_LEDGER
CREATE TABLE IF NOT EXISTS cash_ledger (
  ledger_id        BIGSERIAL PRIMARY KEY,
  account_id       BIGINT         NOT NULL REFERENCES petty_cash_account(account_id) ON DELETE RESTRICT,
  transaction_type VARCHAR(20)    NOT NULL,
  amount           NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  reference_no     VARCHAR(80),
  transaction_date TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  remarks          TEXT,
  created_by       BIGINT         REFERENCES users(user_id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- 17. CASH_BOX_RECEIPT
CREATE TABLE IF NOT EXISTS cash_box_receipt (
  cash_box_receipt_id BIGSERIAL PRIMARY KEY,
  account_id          BIGINT         NOT NULL REFERENCES petty_cash_account(account_id) ON DELETE RESTRICT,
  received_by         BIGINT         NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  amount              NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  reference_no        VARCHAR(80),
  received_at         TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  attachment_path     TEXT,
  remarks             TEXT,
  created_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- 18. AUDIT_LOG
CREATE TABLE IF NOT EXISTS audit_log (
  audit_id       BIGSERIAL PRIMARY KEY,
  company_id     BIGINT       REFERENCES company(company_id) ON DELETE SET NULL,
  user_id        BIGINT       REFERENCES users(user_id) ON DELETE SET NULL,
  action_id      BIGINT       REFERENCES actions(action_id) ON DELETE SET NULL,
  entity_type    VARCHAR(80)  NOT NULL,
  entity_id      BIGINT,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Helpful Indexes for Queries & Audit Reports
CREATE INDEX IF NOT EXISTS idx_users_company_dept ON users(company_id, department_id);
CREATE INDEX IF NOT EXISTS idx_request_company_status ON petty_cash_request(company_id, status);
CREATE INDEX IF NOT EXISTS idx_request_requested_by ON petty_cash_request(requested_by);
CREATE INDEX IF NOT EXISTS idx_request_user_id ON petty_cash_request(user_id);
CREATE INDEX IF NOT EXISTS idx_approval_request_id ON approval_action(request_id);
CREATE INDEX IF NOT EXISTS idx_payment_request_paid_at ON payment(request_id, paid_at DESC);
CREATE INDEX IF NOT EXISTS idx_iou_request_status ON iou_settlement(request_id, status);
CREATE INDEX IF NOT EXISTS idx_ledger_account_date ON cash_ledger(account_id, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_audit_company_created ON audit_log(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_log(entity_type, entity_id);

COMMIT;
```[cite: 2]

---

### Step 2: Run `schema.sql` Against `petty_cash_db`
Open a terminal in `F:\GovProject\pety cash\sourceCode\petty-cash-backend` and apply the schema:

```cmd
psql -U postgres -h localhost -p 5432 -d petty_cash_db -f database\schema.sql