const bcrypt = require("bcryptjs");
const pool = require("../config/db");

async function getManagedCompanyIds(client, reqUser) {
  const result = await client.query(
    `SELECT company_id
     FROM company
     WHERE owner_user_id = $1 OR created_by = $1 OR company_id = $2`,
    [reqUser.userId, reqUser.companyId]
  );
  return result.rows.map((r) => Number(r.company_id));
}

function normalizeStatusToDb(status) {
  const s = String(status || "ACTIVE").trim().toUpperCase();
  if (s === "ACTIVE" || s === "PENDING" || s === "INACTIVE") return s;
  return "ACTIVE";
}

function normalizeRoleName(roleInput) {
  const cleaned = String(roleInput || "").trim();
  if (cleaned === "System Administrator") return "Admin";
  return cleaned || "Company User";
}

async function getUsersMeta(req, res) {
  try {
    const [companiesRes, departmentsRes, rolesRes] = await Promise.all([
      pool.query(
        `SELECT company_id, name, code, status
         FROM company
         WHERE owner_user_id = $1 OR created_by = $1 OR company_id = $2
         ORDER BY name ASC`,
        [req.user.userId, req.user.companyId]
      ),
      pool.query(
        `SELECT d.department_id, d.company_id, d.code, d.status, c.name AS company_name, c.code AS company_code
         FROM department d
         JOIN company c ON c.company_id = d.company_id
         WHERE c.owner_user_id = $1 OR c.created_by = $1 OR c.company_id = $2
         ORDER BY c.name ASC, d.code ASC`,
        [req.user.userId, req.user.companyId]
      ),
      pool.query(
        `SELECT role_id, role_name, description
         FROM roles
         WHERE status = 'ACTIVE'
         ORDER BY role_id ASC`
      ),
    ]);

    return res.json({
      companies: companiesRes.rows,
      departments: departmentsRes.rows,
      roles: rolesRes.rows,
    });
  } catch (err) {
    console.error("getUsersMeta error:", err);
    return res
      .status(500)
      .json({ message: "Failed to load user form metadata." });
  }
}

async function listUsers(req, res) {
  const client = await pool.connect();
  try {
    const targetCompanyIds = await getManagedCompanyIds(client, req.user);

    if (targetCompanyIds.length === 0) {
      client.release();
      return res.json({
        users: [],
        counts: { total: 0, active: 0, pending: 0, inactive: 0 },
      });
    }

    const result = await client.query(
      `SELECT DISTINCT
         u.user_id,
         u.company_id,
         c.name AS company_name,
         c.code AS company_code,
         u.department_id,
         d.code AS department_code,
         u.epf_no,
         u.contact_no,
         u.full_name,
         u.email,
         u.status,
         u.created_at,
        COALESCE(
  (
    SELECT r.role_name
    FROM user_role ur
    JOIN roles r ON r.role_id = ur.role_id
    WHERE ur.user_id = u.user_id
    ORDER BY
      CASE WHEN LOWER(r.role_name) = 'supervisor' THEN 0 ELSE 1 END,
      ur.user_role_id ASC
    LIMIT 1
  ),
  'Company User'
) AS role_name,
COALESCE(
  (
    SELECT ARRAY_AGG(r.role_name ORDER BY ur.user_role_id ASC)
    FROM user_role ur
    JOIN roles r ON r.role_id = ur.role_id
    WHERE ur.user_id = u.user_id
  ),
  ARRAY['Company User']::varchar[]
) AS roles
       FROM users u
       LEFT JOIN company c ON c.company_id = u.company_id
       LEFT JOIN department d ON d.department_id = u.department_id
       WHERE u.company_id = ANY($1::bigint[])
          OR u.user_id IN (
            SELECT COALESCE(mc.owner_user_id, mc.created_by)
            FROM company mc
            WHERE mc.company_id = ANY($1::bigint[])
              AND COALESCE(mc.owner_user_id, mc.created_by) IS NOT NULL
          )
       ORDER BY u.user_id DESC`,
      [targetCompanyIds]
    );

    client.release();

    const users = result.rows;
    const counts = {
      total: users.length,
      active: users.filter((u) => u.status === "ACTIVE").length,
      pending: users.filter((u) => u.status === "PENDING").length,
      inactive: users.filter((u) => u.status === "INACTIVE").length,
    };

    return res.json({ users, counts });
  } catch (err) {
    client.release();
    console.error("listUsers error:", err);
    return res.status(500).json({ message: "Failed to fetch users." });
  }
}

async function getUserById(req, res) {
  const client = await pool.connect();
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      client.release();
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const companyIds = await getManagedCompanyIds(client, req.user);

    const result = await client.query(
      `SELECT
         u.user_id,
         u.company_id,
         c.name AS company_name,
         u.department_id,
         d.code AS department_code,
         u.epf_no,
         u.contact_no,
         u.full_name,
         u.email,
         u.status,
         COALESCE(
           (
             SELECT r.role_name
             FROM user_role ur
             JOIN roles r ON r.role_id = ur.role_id
             WHERE ur.user_id = u.user_id
             ORDER BY ur.user_role_id ASC
             LIMIT 1
           ),
           'Company User'
         ) AS role_name
       FROM users u
       LEFT JOIN company c ON c.company_id = u.company_id
       LEFT JOIN department d ON d.department_id = u.department_id
       WHERE u.user_id = $1 AND u.company_id = ANY($2::bigint[])
       LIMIT 1`,
      [userId, companyIds]
    );

    client.release();

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.json({ user: result.rows[0] });
  } catch (err) {
    client.release();
    console.error("getUserById error:", err);
    return res.status(500).json({ message: "Failed to load user." });
  }
}

async function createUser(req, res) {
  const client = await pool.connect();
  try {
    const {
      full_name,
      fullName,
      epf_no,
      employeeNumber,
      email,
      contact_no,
      contactNumber,
      company_id,
      companyId,
      company,
      department_id,
      departmentId,
      department,
      password,
      role,
      role_name,
      status,
    } = req.body || {};

    const resolvedName = String(full_name ?? fullName ?? "").trim();
    const resolvedEpf = String(epf_no ?? employeeNumber ?? "").trim();
    const resolvedEmail = String(email ?? "").trim().toLowerCase();
    const resolvedContact =
      String(contact_no ?? contactNumber ?? "").trim() || null;
    const resolvedPassword = String(password ?? "");
    const resolvedRoleName = normalizeRoleName(role ?? role_name);
    const resolvedStatus = normalizeStatusToDb(status);
    const effectiveStatus =
      resolvedRoleName.toLowerCase() === "admin" ? "PENDING" : resolvedStatus;

    if (!resolvedName || !resolvedEpf || !resolvedEmail || !resolvedPassword) {
      client.release();
      return res.status(400).json({
        message:
          "Full name, employee number, email, and password are required.",
      });
    }

    if (resolvedPassword.length < 8) {
      client.release();
      return res
        .status(400)
        .json({ message: "Password must contain at least 8 characters." });
    }

    await client.query("BEGIN");

    const managedCompanyIds = await getManagedCompanyIds(client, req.user);

    // Resolve company
    let targetCompanyId = company_id ?? companyId ?? null;
    if (!targetCompanyId && company) {
      const compRes = await client.query(
        `SELECT company_id FROM company
         WHERE (LOWER(name) = LOWER($1) OR UPPER(code) = UPPER($1))
           AND company_id = ANY($2::bigint[])
         LIMIT 1`,
        [String(company).trim(), managedCompanyIds]
      );
      if (compRes.rows.length > 0) {
        targetCompanyId = compRes.rows[0].company_id;
      }
    }
    targetCompanyId = Number(targetCompanyId || req.user.companyId);

    if (!managedCompanyIds.includes(targetCompanyId)) {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(403)
        .json({ message: "You do not have access to the selected company." });
    }

    // Resolve department inside targetCompanyId
    let targetDepartmentId = department_id ?? departmentId ?? null;
    if (!targetDepartmentId && department) {
      const deptRes = await client.query(
        `SELECT department_id FROM department
         WHERE company_id = $1 AND UPPER(code) = UPPER($2)
         LIMIT 1`,
        [targetCompanyId, String(department).trim()]
      );
      if (deptRes.rows.length > 0) {
        targetDepartmentId = deptRes.rows[0].department_id;
      }
    }

    if (!targetDepartmentId) {
      const anyDept = await client.query(
        `SELECT department_id FROM department WHERE company_id = $1 ORDER BY department_id ASC LIMIT 1`,
        [targetCompanyId]
      );
      if (anyDept.rows.length > 0) {
        targetDepartmentId = anyDept.rows[0].department_id;
      }
    }

    // Check duplicate email
    const emailCheck = await client.query(
      "SELECT user_id FROM users WHERE LOWER(email) = $1 LIMIT 1",
      [resolvedEmail]
    );
    if (emailCheck.rows.length > 0) {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(409)
        .json({ message: "A user with this email already exists." });
    }

    // Resolve role
    const roleRes = await client.query(
      "SELECT role_id, role_name FROM roles WHERE LOWER(role_name) = LOWER($1) LIMIT 1",
      [resolvedRoleName]
    );
    if (roleRes.rows.length === 0) {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(400)
        .json({ message: `Role '${resolvedRoleName}' does not exist.` });
    }

    const passwordHash = await bcrypt.hash(resolvedPassword, 10);

    const insertUser = await client.query(
      `INSERT INTO users (
         company_id, department_id, epf_no, contact_no, full_name, email, password, status, created_by
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING user_id, company_id, department_id, epf_no, contact_no, full_name, email, status, created_at`,
      [
        targetCompanyId,
        targetDepartmentId,
        resolvedEpf,
        resolvedContact,
        resolvedName,
        resolvedEmail,
        passwordHash,
        effectiveStatus,
        req.user.userId,
      ]
    );

    const createdUser = insertUser.rows[0];

    await client.query(
      `INSERT INTO user_role (user_id, role_id, assigned_by)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, role_id) DO NOTHING`,
      [createdUser.user_id, roleRes.rows[0].role_id, req.user.userId]
    );

    const actionRes = await client.query(
      "SELECT action_id FROM actions WHERE action_code = 'USER_CREATE' LIMIT 1"
    );
    if (actionRes.rows.length > 0) {
      await client.query(
        `INSERT INTO audit_log (company_id, user_id, action_id, entity_type, entity_id)
         VALUES ($1, $2, $3, 'users', $4)`,
        [
          targetCompanyId,
          req.user.userId,
          actionRes.rows[0].action_id,
          createdUser.user_id,
        ]
      );
    }

    await client.query("COMMIT");
    client.release();

    return res.status(201).json({
      message:
        effectiveStatus === "PENDING"
          ? "User created with PENDING status awaiting platform approval for Admin role."
          : "User created successfully.",
      user: {
        ...createdUser,
        role_name: roleRes.rows[0].role_name,
      },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("createUser error:", err);
    return res.status(500).json({ message: "Failed to create user." });
  }
}

async function updateUser(req, res) {
  const client = await pool.connect();
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      client.release();
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const managedCompanyIds = await getManagedCompanyIds(client, req.user);

    const existingRes = await client.query(
      "SELECT user_id, company_id, department_id, epf_no, contact_no, full_name, email, status FROM users WHERE user_id = $1 AND company_id = ANY($2::bigint[]) LIMIT 1",
      [userId, managedCompanyIds]
    );

    if (existingRes.rows.length === 0) {
      client.release();
      return res.status(404).json({ message: "User not found." });
    }

    const currentUser = existingRes.rows[0];
    const {
      full_name,
      fullName,
      epf_no,
      employeeNumber,
      email,
      contact_no,
      contactNumber,
      company_id,
      companyId,
      company,
      department_id,
      departmentId,
      department,
      password,
      role,
      role_name,
      status,
    } = req.body || {};

    const nextName = String(full_name ?? fullName ?? currentUser.full_name).trim();
    const nextEpf = String(epf_no ?? employeeNumber ?? currentUser.epf_no ?? "").trim() || null;
    const nextEmail = String(email ?? currentUser.email).trim().toLowerCase();
    const nextContact =
      contact_no !== undefined || contactNumber !== undefined
        ? String(contact_no ?? contactNumber ?? "").trim() || null
        : currentUser.contact_no;
    const nextRoleName =
      role !== undefined || role_name !== undefined
        ? normalizeRoleName(role ?? role_name)
        : null;
    const rawNextStatus = status
      ? normalizeStatusToDb(status)
      : currentUser.status;
    const effectiveNextStatus =
      nextRoleName && nextRoleName.toLowerCase() === "admin"
        ? "PENDING"
        : rawNextStatus;

    let nextCompanyId = company_id ?? companyId ?? currentUser.company_id;
    if (!company_id && !companyId && company) {
      const compRes = await client.query(
        `SELECT company_id FROM company
         WHERE (LOWER(name) = LOWER($1) OR UPPER(code) = UPPER($1))
           AND company_id = ANY($2::bigint[])
         LIMIT 1`,
        [String(company).trim(), managedCompanyIds]
      );
      if (compRes.rows.length > 0) {
        nextCompanyId = compRes.rows[0].company_id;
      }
    }
    nextCompanyId = Number(nextCompanyId);

    if (!managedCompanyIds.includes(nextCompanyId)) {
      client.release();
      return res.status(403).json({ message: "Invalid company selection." });
    }

    let nextDepartmentId =
      department_id ?? departmentId ?? currentUser.department_id;
    if (!department_id && !departmentId && department) {
      const deptRes = await client.query(
        `SELECT department_id FROM department
         WHERE company_id = $1 AND UPPER(code) = UPPER($2)
         LIMIT 1`,
        [nextCompanyId, String(department).trim()]
      );
      if (deptRes.rows.length > 0) {
        nextDepartmentId = deptRes.rows[0].department_id;
      }
    }

    await client.query("BEGIN");

    if (password && String(password).trim().length > 0) {
      if (String(password).length < 8) {
        await client.query("ROLLBACK");
        client.release();
        return res
          .status(400)
          .json({ message: "Password must contain at least 8 characters." });
      }
      const passwordHash = await bcrypt.hash(String(password), 10);
      await client.query(
        `UPDATE users
         SET company_id = $1, department_id = $2, epf_no = $3, contact_no = $4,
             full_name = $5, email = $6, password = $7, status = $8
         WHERE user_id = $9`,
        [
          nextCompanyId,
          nextDepartmentId,
          nextEpf,
          nextContact,
          nextName,
          nextEmail,
          passwordHash,
          effectiveNextStatus,
          userId,
        ]
      );
    } else {
      await client.query(
        `UPDATE users
         SET company_id = $1, department_id = $2, epf_no = $3, contact_no = $4,
             full_name = $5, email = $6, status = $7
         WHERE user_id = $8`,
        [
          nextCompanyId,
          nextDepartmentId,
          nextEpf,
          nextContact,
          nextName,
          nextEmail,
          effectiveNextStatus,
          userId,
        ]
      );
    }

    let assignedRoleName = nextRoleName;
    if (nextRoleName) {
      const roleRes = await client.query(
        "SELECT role_id, role_name FROM roles WHERE LOWER(role_name) = LOWER($1) LIMIT 1",
        [nextRoleName]
      );
      if (roleRes.rows.length > 0) {
        await client.query("DELETE FROM user_role WHERE user_id = $1", [userId]);
        await client.query(
          "INSERT INTO user_role (user_id, role_id, assigned_by) VALUES ($1, $2, $3)",
          [userId, roleRes.rows[0].role_id, req.user.userId]
        );
        assignedRoleName = roleRes.rows[0].role_name;
      }
    }

    await client.query("COMMIT");
    client.release();

    return res.json({
      message: "User updated successfully.",
      user: {
        user_id: userId,
        company_id: nextCompanyId,
        department_id: nextDepartmentId,
        epf_no: nextEpf,
        contact_no: nextContact,
        full_name: nextName,
        email: nextEmail,
        status: effectiveNextStatus,
        role_name: assignedRoleName,
      },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("updateUser error:", err);
    return res.status(500).json({ message: "Failed to update user." });
  }
}

async function updateUserStatus(req, res) {
  const client = await pool.connect();
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      client.release();
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const managedCompanyIds = await getManagedCompanyIds(client, req.user);
    const existingRes = await client.query(
      "SELECT user_id, status FROM users WHERE user_id = $1 AND company_id = ANY($2::bigint[]) LIMIT 1",
      [userId, managedCompanyIds]
    );

    if (existingRes.rows.length === 0) {
      client.release();
      return res.status(404).json({ message: "User not found." });
    }

    const cycleOrder = ["ACTIVE", "PENDING", "INACTIVE"];
    const currentStatus = existingRes.rows[0].status;
    const nextStatus = req.body?.status
      ? normalizeStatusToDb(req.body.status)
      : cycleOrder[(cycleOrder.indexOf(currentStatus) + 1) % cycleOrder.length];

    await client.query(
      "UPDATE users SET status = $1 WHERE user_id = $2",
      [nextStatus, userId]
    );

    client.release();
    return res.json({
      message: "User status updated.",
      user_id: userId,
      status: nextStatus,
    });
  } catch (err) {
    client.release();
    console.error("updateUserStatus error:", err);
    return res.status(500).json({ message: "Failed to update user status." });
  }
}

module.exports = {
  getUsersMeta,
  listUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
};