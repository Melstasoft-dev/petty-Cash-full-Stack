-- Petty Cash Management System - Initial Seed Data

BEGIN;

-- 1. Roles
INSERT INTO roles (role_name, description, status)
VALUES
  ('Admin', 'System and master data administrator', 'ACTIVE'),
  ('Company User', 'Submits petty cash and IOU requests and receipts', 'ACTIVE'),
  ('Approver', 'Reviews, approves, or rejects requests', 'ACTIVE'),
  ('Financial User', 'Processes payments, vouchers, IOU settlements, and cash ledger', 'ACTIVE'),
  ('Auditor', 'Read-only review of audit logs, transactions, and reports', 'ACTIVE')
ON CONFLICT (role_name) DO NOTHING;

-- 2. Core Actions (for RBAC & Audit Log)
INSERT INTO actions (action_name, action_code, module_name, description, is_active)
VALUES
  ('View Audit Dashboard', 'AUDIT_DASHBOARD_VIEW', 'AUDIT', 'Read audit summary metrics and flags', TRUE),
  ('View Audit Logs', 'AUDIT_LOGS_VIEW', 'AUDIT', 'Read immutable system audit log entries', TRUE),
  ('View & Export Reports', 'AUDIT_REPORTS_VIEW', 'AUDIT', 'View and export audit/finance reports', TRUE),
  ('Create Request', 'REQUEST_CREATE', 'REQUEST', 'Create petty cash or IOU request', TRUE),
  ('Approve Request', 'REQUEST_APPROVE', 'APPROVAL', 'Approve a pending request', TRUE),
  ('Reject Request', 'REQUEST_REJECT', 'APPROVAL', 'Reject a pending request with reason', TRUE),
  ('Process Payment', 'PAYMENT_PROCESS', 'PAYMENT', 'Record payment and voucher against approved request', TRUE),
  ('Verify IOU Settlement', 'IOU_SETTLEMENT_VERIFY', 'IOU', 'Verify actual spent, cash returned, and settlement', TRUE)
ON CONFLICT (action_code) DO NOTHING;

-- 3. Assign all seeded actions to Admin; assign Audit actions to Auditor
INSERT INTO role_action (role_id, action_id)
SELECT r.role_id, a.action_id
FROM roles r
CROSS JOIN actions a
WHERE r.role_name = 'Admin'
ON CONFLICT (role_id, action_id) DO NOTHING;

INSERT INTO role_action (role_id, action_id)
SELECT r.role_id, a.action_id
FROM roles r
JOIN actions a ON a.action_code IN ('AUDIT_DASHBOARD_VIEW', 'AUDIT_LOGS_VIEW', 'AUDIT_REPORTS_VIEW')
WHERE r.role_name = 'Auditor'
ON CONFLICT (role_id, action_id) DO NOTHING;

-- 4. Default Company & Department (idempotent check)
INSERT INTO company (name, code, status)
SELECT 'Bellvantage (Pvt) Ltd', 'BVL', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM company WHERE code = 'BVL');

INSERT INTO department (company_id, code, status)
SELECT c.company_id, 'FIN', 'ACTIVE'
FROM company c
WHERE c.code = 'BVL'
  AND NOT EXISTS (
    SELECT 1 FROM department d WHERE d.company_id = c.company_id AND d.code = 'FIN'
  );

-- 5. Default Users (password placeholder: replace with bcrypt hash when auth is wired)
INSERT INTO users (company_id, department_id, epf_no, full_name, email, password, status)
SELECT c.company_id, d.department_id, 'EPF-001', 'System Admin', 'admin@pettycash.local', 'CHANGE_ME_HASH', 'ACTIVE'
FROM company c
JOIN department d ON d.company_id = c.company_id AND d.code = 'FIN'
WHERE c.code = 'BVL'
  AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@pettycash.local');

INSERT INTO users (company_id, department_id, epf_no, full_name, email, password, status)
SELECT c.company_id, d.department_id, 'EPF-002', 'Audit Officer', 'auditor@pettycash.local', 'CHANGE_ME_HASH', 'ACTIVE'
FROM company c
JOIN department d ON d.company_id = c.company_id AND d.code = 'FIN'
WHERE c.code = 'BVL'
  AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'auditor@pettycash.local');

-- Assign roles to seeded users
INSERT INTO user_role (user_id, role_id)
SELECT u.user_id, r.role_id
FROM users u, roles r
WHERE u.email = 'admin@pettycash.local' AND r.role_name = 'Admin'
ON CONFLICT (user_id, role_id) DO NOTHING;

INSERT INTO user_role (user_id, role_id)
SELECT u.user_id, r.role_id
FROM users u, roles r
WHERE u.email = 'auditor@pettycash.local' AND r.role_name = 'Auditor'
ON CONFLICT (user_id, role_id) DO NOTHING;

-- 6. Default Petty Cash Account & Category
INSERT INTO petty_cash_account (department_id, opening_balance, current_balance)
SELECT d.department_id, 250000.00, 250000.00
FROM department d
JOIN company c ON c.company_id = d.company_id
WHERE c.code = 'BVL' AND d.code = 'FIN'
  AND NOT EXISTS (
    SELECT 1 FROM petty_cash_account pca WHERE pca.department_id = d.department_id
  );

INSERT INTO category (company_id, name, cost_element_code, description, status)
SELECT c.company_id, 'Stationery', 'CE-101', 'Office stationery and supplies', 'ACTIVE'
FROM company c
WHERE c.code = 'BVL'
ON CONFLICT (company_id, name) DO NOTHING;

COMMIT;