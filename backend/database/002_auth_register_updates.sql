-- Petty Cash Management System - Auth & Register Schema Updates
-- Safe to run multiple times (idempotent)

BEGIN;

-- 1. Add contact_no column to users for Register screen ("Contact Number (Optional)")
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS contact_no VARCHAR(30);

-- 2. Ensure core roles exist (Company User used as default self-registration role)
INSERT INTO roles (role_name, description, status)
VALUES
  ('Admin', 'System and master data administrator', 'ACTIVE'),
  ('Company User', 'Submits petty cash and IOU requests and receipts', 'ACTIVE'),
  ('Approver', 'Reviews, approves, or rejects requests', 'ACTIVE'),
  ('Financial User', 'Processes payments, vouchers, IOU settlements, and cash ledger', 'ACTIVE'),
  ('Auditor', 'Read-only review of audit logs, transactions, and reports', 'ACTIVE')
ON CONFLICT (role_name) DO NOTHING;

-- 3. Seed USER_REGISTER action for audit logging
INSERT INTO actions (action_name, action_code, module_name, description, is_active)
VALUES
  ('User Self Registration', 'USER_REGISTER', 'AUTH', 'Employee registered an account', TRUE)
ON CONFLICT (action_code) DO NOTHING;

COMMIT;