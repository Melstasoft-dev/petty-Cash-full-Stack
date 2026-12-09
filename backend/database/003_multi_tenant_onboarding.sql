-- Petty Cash Management System - Multi-Tenant Company Admin Onboarding
-- Safe to run multiple times (idempotent)

BEGIN;

-- 1. Track which Admin owns/manages each company (supports one Admin managing multiple companies)
ALTER TABLE company
  ADD COLUMN IF NOT EXISTS owner_user_id BIGINT REFERENCES users(user_id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_company_owner_user ON company(owner_user_id);

-- 2. Ensure Admin and operational roles exist
INSERT INTO roles (role_name, description, status)
VALUES
  ('Admin', 'Company and system administrator', 'ACTIVE'),
  ('Company User', 'Submits petty cash and IOU requests and receipts', 'ACTIVE'),
  ('Approver', 'Reviews, approves, or rejects requests', 'ACTIVE'),
  ('Financial User', 'Processes payments, vouchers, IOU settlements, and cash ledger', 'ACTIVE'),
  ('Auditor', 'Read-only review of audit logs, transactions, and reports', 'ACTIVE')
ON CONFLICT (role_name) DO NOTHING;

-- 3. Seed actions for onboarding, company creation, and user creation
INSERT INTO actions (action_name, action_code, module_name, description, is_active)
VALUES
  ('User Self Registration', 'USER_REGISTER', 'AUTH', 'Company administrator registered an organization account', TRUE),
  ('Create Company', 'COMPANY_CREATE', 'COMPANY', 'Created a new company record', TRUE),
  ('Create Department', 'DEPARTMENT_CREATE', 'DEPARTMENT', 'Created a new department or unit', TRUE),
  ('Create User', 'USER_CREATE', 'USER', 'Created an employee user account', TRUE)
ON CONFLICT (action_code) DO NOTHING;

-- 4. Grant all active actions to Admin role
INSERT INTO role_action (role_id, action_id)
SELECT r.role_id, a.action_id
FROM roles r
CROSS JOIN actions a
WHERE r.role_name = 'Admin'
ON CONFLICT (role_id, action_id) DO NOTHING;

COMMIT;