-- Petty Cash Management System - Payments & Vouchers Actions Seed
-- Safe to run multiple times (idempotent)

BEGIN;

INSERT INTO actions (action_name, action_code, module_name, description, is_active)
VALUES
  ('Disburse Payment', 'PAYMENT_DISBURSE', 'PAYMENT', 'Processed payment and generated voucher for an approved request', TRUE),
  ('View Payments', 'PAYMENT_VIEW', 'PAYMENT', 'Viewed payment history and vouchers', TRUE)
ON CONFLICT (action_code) DO NOTHING;

INSERT INTO role_action (role_id, action_id)
SELECT r.role_id, a.action_id
FROM roles r
CROSS JOIN actions a
WHERE LOWER(TRIM(r.role_name)) = 'admin'
  AND a.action_code IN ('PAYMENT_DISBURSE', 'PAYMENT_VIEW')
ON CONFLICT (role_id, action_id) DO NOTHING;

COMMIT;