-- Petty Cash Management System - Requests & Approvals Actions Seed
-- Safe to run multiple times (idempotent)

BEGIN;

INSERT INTO actions (action_name, action_code, module_name, description, is_active)
VALUES
  ('Create Request', 'REQUEST_CREATE', 'REQUEST', 'Created a petty cash or IOU request', TRUE),
  ('Approve Request', 'REQUEST_APPROVE', 'APPROVAL', 'Approved a pending petty cash or IOU request', TRUE),
  ('Reject Request', 'REQUEST_REJECT', 'APPROVAL', 'Rejected a pending petty cash or IOU request', TRUE)
ON CONFLICT (action_code) DO NOTHING;

INSERT INTO role_action (role_id, action_id)
SELECT r.role_id, a.action_id
FROM roles r
CROSS JOIN actions a
WHERE r.role_name = 'Admin'
  AND a.action_code IN ('REQUEST_CREATE', 'REQUEST_APPROVE', 'REQUEST_REJECT')
ON CONFLICT (role_id, action_id) DO NOTHING;

COMMIT;