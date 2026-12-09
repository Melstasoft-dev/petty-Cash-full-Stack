-- Petty Cash Management System - Supervisor Role (Company User + Department Approval)
-- Safe to run multiple times (idempotent)

BEGIN;

-- 1. Ensure Supervisor role exists
INSERT INTO roles (role_name, description, status)
VALUES (
  'Supervisor',
  'Company user with permission to view and approve department requests',
  'ACTIVE'
)
ON CONFLICT (role_name) DO UPDATE
SET description = EXCLUDED.description,
    status = 'ACTIVE';

-- 2. Copy all permissions from 'Company User' to 'Supervisor'
INSERT INTO role_action (role_id, action_id)
SELECT sup.role_id, ra.action_id
FROM roles sup
JOIN roles cu ON LOWER(TRIM(cu.role_name)) = 'company user'
JOIN role_action ra ON ra.role_id = cu.role_id
WHERE LOWER(TRIM(sup.role_name)) = 'supervisor'
ON CONFLICT (role_id, action_id) DO NOTHING;

-- 3. Ensure REQUEST_CREATE, REQUEST_APPROVE, and REQUEST_REJECT are granted to Supervisor
INSERT INTO actions (action_name, action_code, module_name, description, is_active)
VALUES
  ('Create Request', 'REQUEST_CREATE', 'REQUEST', 'Create petty cash or IOU request', TRUE),
  ('Approve Request', 'REQUEST_APPROVE', 'APPROVAL', 'Approve a request at the allowed stage', TRUE),
  ('Reject Request', 'REQUEST_REJECT', 'APPROVAL', 'Reject a request with reason', TRUE)
ON CONFLICT (action_code) DO NOTHING;

INSERT INTO role_action (role_id, action_id)
SELECT r.role_id, a.action_id
FROM roles r
CROSS JOIN actions a
WHERE LOWER(TRIM(r.role_name)) = 'supervisor'
  AND a.action_code IN ('REQUEST_CREATE', 'REQUEST_APPROVE', 'REQUEST_REJECT')
ON CONFLICT (role_id, action_id) DO NOTHING;

COMMIT;