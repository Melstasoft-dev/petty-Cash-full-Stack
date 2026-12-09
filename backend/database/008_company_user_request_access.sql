-- Petty Cash Management System - Grant Request Access to Company User Role
-- Safe to run multiple times (idempotent)

BEGIN;

-- Ensure REQUEST_CREATE action exists
INSERT INTO actions (action_name, action_code, module_name, description, is_active)
VALUES
  ('Create Request', 'REQUEST_CREATE', 'REQUEST', 'Created a petty cash or IOU request', TRUE)
ON CONFLICT (action_code) DO NOTHING;

-- Assign REQUEST_CREATE to the 'Company User' role
INSERT INTO role_action (role_id, action_id)
SELECT r.role_id, a.action_id
FROM roles r
CROSS JOIN actions a
WHERE LOWER(TRIM(r.role_name)) = 'company user'
  AND a.action_code = 'REQUEST_CREATE'
ON CONFLICT (role_id, action_id) DO NOTHING;

COMMIT;