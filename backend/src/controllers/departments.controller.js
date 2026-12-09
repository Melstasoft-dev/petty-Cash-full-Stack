const pool = require("../config/db");

async function getManagedCompanies(client, reqUser) {
  const res = await client.query(
    `SELECT company_id, name, code, status, license_status
     FROM company
     WHERE owner_user_id = $1
        OR created_by = $1
        OR company_id = $2
     ORDER BY name ASC`,
    [reqUser.userId, reqUser.companyId]
  );
  return res.rows;
}

async function listDepartments(req, res) {
  const client = await pool.connect();
  try {
    const companyFilterId = req.query.company_id
      ? Number(req.query.company_id)
      : null;

    const managedCompanies = await getManagedCompanies(client, req.user);
    const managedIds = managedCompanies.map((c) => Number(c.company_id));

    if (managedIds.length === 0) {
      client.release();
      return res.json({
        departments: [],
        companies: [],
        counts: { total: 0, active: 0, inactive: 0 },
      });
    }

    const params = [managedIds];
    let whereExtra = "";
    if (companyFilterId && Number.isInteger(companyFilterId) && companyFilterId > 0) {
      params.push(companyFilterId);
      whereExtra = " AND d.company_id = $2";
    }

    const deptRes = await client.query(
      `SELECT
         d.department_id,
         d.company_id,
         d.code,
         d.status,
         d.created_at,
         c.name AS company_name,
         c.code AS company_code,
         c.status AS company_status,
         c.license_status,
         (
           SELECT COUNT(*)::int
           FROM users u
           WHERE u.department_id = d.department_id
         ) AS user_count
       FROM department d
       JOIN company c ON c.company_id = d.company_id
       WHERE d.company_id = ANY($1::bigint[])${whereExtra}
       ORDER BY c.name ASC, d.code ASC, d.department_id ASC`,
      params
    );

    client.release();

    const departments = deptRes.rows;
    const counts = {
      total: departments.length,
      active: departments.filter((d) => d.status === "ACTIVE").length,
      inactive: departments.filter((d) => d.status !== "ACTIVE").length,
    };

    return res.json({
      departments,
      companies: managedCompanies,
      counts,
    });
  } catch (err) {
    client.release();
    console.error("listDepartments error:", err);
    return res.status(500).json({ message: "Failed to load departments." });
  }
}

async function createDepartment(req, res) {
  const client = await pool.connect();
  try {
    const targetCompanyId = Number(
      req.body?.company_id ?? req.body?.companyId ?? req.user.companyId
    );
    const code = String(req.body?.code || "")
      .trim()
      .toUpperCase();
    const rawStatus = String(req.body?.status || "ACTIVE")
      .trim()
      .toUpperCase();
    const status =
      rawStatus === "ACTIVE" || rawStatus === "INACTIVE" ? rawStatus : "ACTIVE";

    if (!Number.isInteger(targetCompanyId) || targetCompanyId <= 0 || !code) {
      client.release();
      return res
        .status(400)
        .json({ message: "Company and department code are required." });
    }

    if (!/^[A-Z0-9_-]{2,20}$/.test(code)) {
      client.release();
      return res.status(400).json({
        message:
          "Department code must be 2-20 characters using letters, numbers, hyphens, or underscores.",
      });
    }

    await client.query("BEGIN");

    const compRes = await client.query(
      `SELECT company_id, name, code, status, license_status
       FROM company
       WHERE company_id = $1
         AND (owner_user_id = $2 OR created_by = $2 OR company_id = $3)
       LIMIT 1`,
      [targetCompanyId, req.user.userId, req.user.companyId]
    );

    if (compRes.rows.length === 0) {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(404)
        .json({ message: "Selected company was not found." });
    }

    const comp = compRes.rows[0];
    if (
      comp.license_status !== "APPROVED" ||
      String(comp.status).toUpperCase() !== "ACTIVE"
    ) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(400).json({
        message: `Cannot add departments to '${comp.name}' while its status is ${comp.license_status}.`,
      });
    }

    const dupRes = await client.query(
      `SELECT department_id
       FROM department
       WHERE company_id = $1 AND UPPER(code) = $2
       LIMIT 1`,
      [targetCompanyId, code]
    );
    if (dupRes.rows.length > 0) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(409).json({
        message: `Department code '${code}' already exists in ${comp.name}.`,
      });
    }

    const insertRes = await client.query(
      `INSERT INTO department (company_id, code, status, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING department_id, company_id, code, status, created_at`,
      [targetCompanyId, code, status, req.user.userId]
    );

    const actionRes = await client.query(
      "SELECT action_id FROM actions WHERE action_code = 'DEPARTMENT_CREATE' LIMIT 1"
    );
    if (actionRes.rows.length > 0) {
      await client.query(
        `INSERT INTO audit_log (company_id, user_id, action_id, entity_type, entity_id)
         VALUES ($1, $2, $3, 'department', $4)`,
        [
          targetCompanyId,
          req.user.userId,
          actionRes.rows[0].action_id,
          insertRes.rows[0].department_id,
        ]
      );
    }

    await client.query("COMMIT");
    client.release();

    return res.status(201).json({
      message: "Department created successfully.",
      department: {
        ...insertRes.rows[0],
        company_name: comp.name,
        company_code: comp.code,
      },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("createDepartment error:", err);
    return res.status(500).json({ message: "Failed to create department." });
  }
}

async function updateDepartment(req, res) {
  const client = await pool.connect();
  try {
    const departmentId = Number(req.params.id);
    if (!Number.isInteger(departmentId) || departmentId <= 0) {
      client.release();
      return res.status(400).json({ message: "Invalid department ID." });
    }

    const existingRes = await client.query(
      `SELECT d.department_id, d.company_id, d.code, d.status
       FROM department d
       JOIN company c ON c.company_id = d.company_id
       WHERE d.department_id = $1
         AND (c.owner_user_id = $2 OR c.created_by = $2 OR c.company_id = $3)
       LIMIT 1`,
      [departmentId, req.user.userId, req.user.companyId]
    );

    if (existingRes.rows.length === 0) {
      client.release();
      return res.status(404).json({ message: "Department not found." });
    }

    const current = existingRes.rows[0];
    const nextCode = String(req.body?.code ?? current.code)
      .trim()
      .toUpperCase();
    const rawStatus = req.body?.status
      ? String(req.body.status).trim().toUpperCase()
      : current.status;
    const nextStatus =
      rawStatus === "ACTIVE" || rawStatus === "INACTIVE"
        ? rawStatus
        : current.status;

    if (!nextCode || !/^[A-Z0-9_-]{2,20}$/.test(nextCode)) {
      client.release();
      return res.status(400).json({
        message:
          "Department code must be 2-20 characters using letters, numbers, hyphens, or underscores.",
      });
    }

    const dupRes = await client.query(
      `SELECT department_id
       FROM department
       WHERE company_id = $1 AND UPPER(code) = $2 AND department_id <> $3
       LIMIT 1`,
      [current.company_id, nextCode, departmentId]
    );
    if (dupRes.rows.length > 0) {
      client.release();
      return res.status(409).json({
        message: `Department code '${nextCode}' is already used in this company.`,
      });
    }

    await client.query("BEGIN");

    const updatedRes = await client.query(
      `UPDATE department
       SET code = $1, status = $2
       WHERE department_id = $3
       RETURNING department_id, company_id, code, status, created_at`,
      [nextCode, nextStatus, departmentId]
    );

    await client.query("COMMIT");
    client.release();

    return res.json({
      message: "Department updated successfully.",
      department: updatedRes.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("updateDepartment error:", err);
    return res.status(500).json({ message: "Failed to update department." });
  }
}

module.exports = {
  listDepartments,
  createDepartment,
  updateDepartment,
};