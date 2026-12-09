const pool = require("../config/db");

function normalizeRoleStatus(raw) {
  const upper = String(raw || "ACTIVE").trim().toUpperCase();
  return upper === "INACTIVE" ? "INACTIVE" : "ACTIVE";
}

function normalizeActionActive(raw) {
  if (typeof raw === "boolean") return raw;
  const upper = String(raw ?? "ACTIVE").trim().toUpperCase();
  return upper !== "INACTIVE" && upper !== "FALSE" && upper !== "0";
}

async function listRoles(req, res) {
  try {
    const result = await pool.query(
      `SELECT
         r.role_id,
         r.role_name,
         r.description,
         r.status,
         r.created_at,
         COUNT(DISTINCT ur.user_id)::int AS user_count
       FROM roles r
       LEFT JOIN user_role ur ON ur.role_id = r.role_id
       GROUP BY r.role_id, r.role_name, r.description, r.status, r.created_at
       ORDER BY r.role_id ASC`
    );

    return res.json({ roles: result.rows });
  } catch (err) {
    console.error("listRoles error:", err);
    return res.status(500).json({
      message: "Failed to load roles.",
      error: err.message,
    });
  }
}

async function createRole(req, res) {
  const client = await pool.connect();
  try {
    const roleName = String(
      req.body?.role_name ?? req.body?.roleName ?? ""
    ).trim();
    const description = String(req.body?.description ?? "").trim();
    const status = normalizeRoleStatus(req.body?.status);

    if (!roleName || !description) {
      client.release();
      return res
        .status(400)
        .json({ message: "Role name and description are required." });
    }

    await client.query("BEGIN");

    const dupRes = await client.query(
      "SELECT role_id FROM roles WHERE LOWER(role_name) = LOWER($1) LIMIT 1",
      [roleName]
    );
    if (dupRes.rows.length > 0) {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(409)
        .json({ message: `Role '${roleName}' already exists.` });
    }

    const insertRes = await client.query(
      `INSERT INTO roles (role_name, description, status)
       VALUES ($1, $2, $3)
       RETURNING role_id, role_name, description, status, created_at`,
      [roleName, description, status]
    );

    await client.query("COMMIT");
    client.release();

    return res.status(201).json({
      message: "Role created successfully.",
      role: {
        ...insertRes.rows[0],
        user_count: 0,
      },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("createRole error:", err);
    return res.status(500).json({
      message: "Failed to create role.",
      error: err.message,
    });
  }
}

async function updateRole(req, res) {
  const client = await pool.connect();
  try {
    const roleId = Number(req.params.id);
    if (!Number.isInteger(roleId) || roleId <= 0) {
      client.release();
      return res.status(400).json({ message: "Invalid role ID." });
    }

    const existingRes = await client.query(
      "SELECT role_id, role_name, description, status FROM roles WHERE role_id = $1 LIMIT 1",
      [roleId]
    );
    if (existingRes.rows.length === 0) {
      client.release();
      return res.status(404).json({ message: "Role not found." });
    }

    const current = existingRes.rows[0];
    const nextName = String(
      req.body?.role_name ?? req.body?.roleName ?? current.role_name
    ).trim();
    const nextDescription = String(
      req.body?.description ?? current.description ?? ""
    ).trim();
    const nextStatus = req.body?.status
      ? normalizeRoleStatus(req.body.status)
      : current.status;

    if (!nextName || !nextDescription) {
      client.release();
      return res
        .status(400)
        .json({ message: "Role name and description are required." });
    }

    await client.query("BEGIN");

    const dupRes = await client.query(
      "SELECT role_id FROM roles WHERE LOWER(role_name) = LOWER($1) AND role_id <> $2 LIMIT 1",
      [nextName, roleId]
    );
    if (dupRes.rows.length > 0) {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(409)
        .json({ message: `Role '${nextName}' already exists.` });
    }

    const updatedRes = await client.query(
      `UPDATE roles
       SET role_name = $1, description = $2, status = $3
       WHERE role_id = $4
       RETURNING role_id, role_name, description, status, created_at`,
      [nextName, nextDescription, nextStatus, roleId]
    );

    await client.query("COMMIT");
    client.release();

    return res.json({
      message: "Role updated successfully.",
      role: updatedRes.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("updateRole error:", err);
    return res.status(500).json({
      message: "Failed to update role.",
      error: err.message,
    });
  }
}

async function toggleRoleStatus(req, res) {
  const client = await pool.connect();
  try {
    const roleId = Number(req.params.id);
    if (!Number.isInteger(roleId) || roleId <= 0) {
      client.release();
      return res.status(400).json({ message: "Invalid role ID." });
    }

    const existingRes = await client.query(
      "SELECT role_id, status FROM roles WHERE role_id = $1 LIMIT 1",
      [roleId]
    );
    if (existingRes.rows.length === 0) {
      client.release();
      return res.status(404).json({ message: "Role not found." });
    }

    const nextStatus =
      String(existingRes.rows[0].status || "ACTIVE").toUpperCase() === "ACTIVE"
        ? "INACTIVE"
        : "ACTIVE";

    await client.query("BEGIN");
    const updatedRes = await client.query(
      `UPDATE roles
       SET status = $1
       WHERE role_id = $2
       RETURNING role_id, role_name, description, status`,
      [nextStatus, roleId]
    );
    await client.query("COMMIT");
    client.release();

    return res.json({
      message: "Role status updated.",
      role: updatedRes.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("toggleRoleStatus error:", err);
    return res.status(500).json({
      message: "Failed to update role status.",
      error: err.message,
    });
  }
}

async function listActions(req, res) {
  try {
    const result = await pool.query(
      `SELECT
         action_id,
         action_name,
         action_code,
         module_name,
         description,
         is_active,
         CASE WHEN is_active THEN 'ACTIVE' ELSE 'INACTIVE' END AS status,
         created_at
       FROM actions
       ORDER BY module_name ASC, action_name ASC, action_id ASC`
    );

    return res.json({ actions: result.rows });
  } catch (err) {
    console.error("listActions error:", err);
    return res.status(500).json({
      message: "Failed to load actions.",
      error: err.message,
    });
  }
}

async function createAction(req, res) {
  const client = await pool.connect();
  try {
    const actionName = String(
      req.body?.action_name ?? req.body?.actionName ?? ""
    ).trim();
    const actionCode = String(
      req.body?.action_code ?? req.body?.actionCode ?? ""
    )
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "_");
    const moduleName = String(
      req.body?.module_name ?? req.body?.moduleName ?? "Petty Cash Request"
    ).trim();
    const description = String(req.body?.description ?? "").trim() || null;
    const isActive = normalizeActionActive(req.body?.is_active ?? req.body?.status);

    if (!actionName || !actionCode || !moduleName) {
      client.release();
      return res.status(400).json({
        message: "Action name, action code, and module name are required.",
      });
    }

    if (!/^[A-Z0-9_-]{2,80}$/.test(actionCode)) {
      client.release();
      return res.status(400).json({
        message:
          "Action code must be 2-80 characters using uppercase letters, numbers, underscores, or hyphens.",
      });
    }

    await client.query("BEGIN");

    const dupRes = await client.query(
      "SELECT action_id FROM actions WHERE UPPER(action_code) = $1 LIMIT 1",
      [actionCode]
    );
    if (dupRes.rows.length > 0) {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(409)
        .json({ message: `Action code '${actionCode}' already exists.` });
    }

    const insertRes = await client.query(
      `INSERT INTO actions (action_name, action_code, module_name, description, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING action_id, action_name, action_code, module_name, description, is_active, created_at`,
      [actionName, actionCode, moduleName, description, isActive]
    );

    await client.query("COMMIT");
    client.release();

    const row = insertRes.rows[0];
    return res.status(201).json({
      message: "Action created successfully.",
      action: {
        ...row,
        status: row.is_active ? "ACTIVE" : "INACTIVE",
      },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("createAction error:", err);
    return res.status(500).json({
      message: "Failed to create action.",
      error: err.message,
    });
  }
}

async function listRoleAssignments(req, res) {
  try {
    const result = await pool.query(
      `SELECT
         ra.role_action_id,
         ra.role_id,
         r.role_name,
         ra.action_id,
         a.action_name,
         a.action_code,
         a.module_name,
         'ENABLED' AS status,
         ra.created_at
       FROM role_action ra
       JOIN roles r ON r.role_id = ra.role_id
       JOIN actions a ON a.action_id = ra.action_id
       ORDER BY ra.role_action_id DESC`
    );

    return res.json({ assignments: result.rows });
  } catch (err) {
    console.error("listRoleAssignments error:", err);
    return res.status(500).json({
      message: "Failed to load role assignments.",
      error: err.message,
    });
  }
}

async function assignActionToRole(req, res) {
  const client = await pool.connect();
  try {
    const roleId = Number(req.body?.role_id ?? req.body?.roleId);
    const actionId = Number(req.body?.action_id ?? req.body?.actionId);

    if (
      !Number.isInteger(roleId) ||
      roleId <= 0 ||
      !Number.isInteger(actionId) ||
      actionId <= 0
    ) {
      client.release();
      return res
        .status(400)
        .json({ message: "Valid role and action selections are required." });
    }

    await client.query("BEGIN");

    const [roleCheck, actionCheck] = await Promise.all([
      client.query(
        "SELECT role_id, role_name FROM roles WHERE role_id = $1 LIMIT 1",
        [roleId]
      ),
      client.query(
        "SELECT action_id, action_name, action_code, module_name FROM actions WHERE action_id = $1 LIMIT 1",
        [actionId]
      ),
    ]);

    if (roleCheck.rows.length === 0 || actionCheck.rows.length === 0) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(404).json({ message: "Role or action was not found." });
    }

    const dupCheck = await client.query(
      "SELECT role_action_id FROM role_action WHERE role_id = $1 AND action_id = $2 LIMIT 1",
      [roleId, actionId]
    );
    if (dupCheck.rows.length > 0) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(409).json({
        message: "This action is already assigned to this role.",
      });
    }

    const insertRes = await client.query(
      `INSERT INTO role_action (role_id, action_id)
       VALUES ($1, $2)
       RETURNING role_action_id, role_id, action_id, created_at`,
      [roleId, actionId]
    );

    await client.query("COMMIT");
    client.release();

    return res.status(201).json({
      message: "Action assigned to role.",
      assignment: {
        ...insertRes.rows[0],
        role_name: roleCheck.rows[0].role_name,
        action_name: actionCheck.rows[0].action_name,
        action_code: actionCheck.rows[0].action_code,
        module_name: actionCheck.rows[0].module_name,
        status: "ENABLED",
      },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("assignActionToRole error:", err);
    return res.status(500).json({
      message: "Failed to assign action to role.",
      error: err.message,
    });
  }
}

async function toggleRoleAssignment(req, res) {
  const client = await pool.connect();
  try {
    const assignmentId = Number(req.params.id);
    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      client.release();
      return res.status(400).json({ message: "Invalid assignment ID." });
    }

    const existingRes = await client.query(
      "SELECT role_action_id, role_id, action_id FROM role_action WHERE role_action_id = $1 LIMIT 1",
      [assignmentId]
    );
    if (existingRes.rows.length === 0) {
      client.release();
      return res.status(404).json({ message: "Role assignment not found." });
    }

    // Without a status column on role_action, revoking removes the assignment or toggling returns current state
    await client.query("BEGIN");
    await client.query("DELETE FROM role_action WHERE role_action_id = $1", [
      assignmentId,
    ]);
    await client.query("COMMIT");
    client.release();

    return res.json({
      message: "Role action assignment updated.",
      assignment: {
        role_action_id: assignmentId,
        status: "REMOVED",
      },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("toggleRoleAssignment error:", err);
    return res.status(500).json({
      message: "Failed to update role assignment.",
      error: err.message,
    });
  }
}

module.exports = {
  listRoles,
  createRole,
  updateRole,
  toggleRoleStatus,
  listActions,
  createAction,
  listRoleAssignments,
  assignActionToRole,
  toggleRoleAssignment,
};