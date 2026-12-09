BEGIN;

INSERT INTO actions (action_name, action_code, module_name, description, is_active)
VALUES
  ('Create Category', 'CATEGORY_CREATE', 'CATEGORY', 'Created a new expense category', TRUE),
  ('Update Category', 'CATEGORY_UPDATE', 'CATEGORY', 'Updated an expense category', TRUE)
ON CONFLICT (action_code) DO NOTHING;

INSERT INTO role_action (role_id, action_id)
SELECT r.role_id, a.action_id
FROM roles r
CROSS JOIN actions a
WHERE r.role_name = 'Admin'
  AND a.action_code IN ('CATEGORY_CREATE', 'CATEGORY_UPDATE')
ON CONFLICT (role_id, action_id) DO NOTHING;

COMMIT;