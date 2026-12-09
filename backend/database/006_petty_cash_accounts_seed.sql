-- Petty Cash Management System - Petty Cash Account Actions Seed
-- Safe to run multiple times (idempotent)

BEGIN;

INSERT INTO actions (action_name, action_code, module_name, description, is_active)
VALUES
  ('Create Petty Cash Account', 'ACCOUNT_CREATE', 'PETTY_CASH_ACCOUNT', 'Created a department petty cash account', TRUE),
  ('Top Up Petty Cash Float', 'ACCOUNT_TOPUP', 'PETTY_CASH_ACCOUNT', 'Added float funds to a petty cash account', TRUE),
  ('Update Petty Cash Account', 'ACCOUNT_UPDATE', 'PETTY_CASH_ACCOUNT', 'Updated a petty cash account', TRUE)
ON CONFLICT (action_code) DO NOTHING;

INSERT INTO role_action (role_id, action_id)
SELECT r.role_id, a.action_id
FROM roles r
CROSS JOIN actions a
WHERE r.role_name = 'Admin'
  AND a.action_code IN ('ACCOUNT_CREATE', 'ACCOUNT_TOPUP', 'ACCOUNT_UPDATE')
ON CONFLICT (role_id, action_id) DO NOTHING;

COMMIT;