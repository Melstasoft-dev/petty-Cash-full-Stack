const pool = require("../config/db");

async function listCompanies(req, res) {
  try {
    const result = await pool.query(
      `SELECT
         c.company_id,
         c.name,
         c.code,
         c.status,
         c.license_status,
         c.rejection_reason,
         c.created_at,
         c.approved_at,
         c.owner_user_id,
         u.full_name AS owner_name,
         u.email AS owner_email,
         (
           SELECT COUNT(*)::int
           FROM department d
           WHERE d.company_id = c.company_id
         ) AS department_count,
         (
           SELECT COUNT(*)::int
           FROM users usr
           WHERE usr.company_id = c.company_id
         ) AS user_count
       FROM company c
       LEFT JOIN users u ON u.user_id = c.owner_user_id
       WHERE c.owner_user_id = $1
          OR c.created_by = $1
          OR c.company_id = $2
       ORDER BY c.created_at DESC, c.company_id DESC`,
      [req.user.userId, req.user.companyId]
    );

    const companies = result.rows;
    const counts = {
      total: companies.length,
      approved: companies.filter(
        (c) => c.license_status === "APPROVED" && c.status === "ACTIVE"
      ).length,
      pending: companies.filter(
        (c) =>
          c.license_status === "PENDING_APPROVAL" || c.status === "PENDING"
      ).length,
      inactiveOrBlocked: companies.filter(
        (c) =>
          c.status === "INACTIVE" ||
          c.license_status === "REJECTED" ||
          c.license_status === "SUSPENDED"
      ).length,
    };

    return res.json({ companies, counts });
  } catch (err) {
    console.error("listCompanies error:", err);
    return res.status(500).json({ message: "Failed to load companies." });
  }
}

async function createCompany(req, res) {
  const client = await pool.connect();
  try {
    const name = String(req.body?.name || "").trim();
    const code = String(req.body?.code || "")
      .trim()
      .toUpperCase();
    const initialDepartmentCode =
      String(req.body?.initial_department_code || req.body?.department_code || "HQ")
        .trim()
        .toUpperCase() || "HQ";

    if (!name || !code) {
      client.release();
      return res
        .status(400)
        .json({ message: "Company name and company code are required." });
    }

    if (!/^[A-Z0-9_-]{2,20}$/.test(code)) {
      client.release();
      return res.status(400).json({
        message:
          "Company code must be 2-20 characters using letters, numbers, hyphens, or underscores.",
      });
    }

    await client.query("BEGIN");

    const dupCheck = await client.query(
      "SELECT company_id FROM company WHERE UPPER(code) = $1 LIMIT 1",
      [code]
    );
    if (dupCheck.rows.length > 0) {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(409)
        .json({ message: `Company code '${code}' is already in use.` });
    }

    // Additional companies created by an Admin start in PENDING_APPROVAL for platform owner review
    const insertRes = await client.query(
      `INSERT INTO company (name, code, status, license_status, created_by, owner_user_id)
       VALUES ($1, $2, 'PENDING', 'PENDING_APPROVAL', $3, $3)
       RETURNING company_id, name, code, status, license_status, created_at`,
      [name, code, req.user.userId]
    );
    const createdCompany = insertRes.rows[0];

    // Create default/initial department for the new company
    await client.query(
      `INSERT INTO department (company_id, code, status, created_by)
       VALUES ($1, $2, 'ACTIVE', $3)`,
      [createdCompany.company_id, initialDepartmentCode, req.user.userId]
    );

    const actionRes = await client.query(
      "SELECT action_id FROM actions WHERE action_code = 'COMPANY_CREATE' LIMIT 1"
    );
    if (actionRes.rows.length > 0) {
      await client.query(
        `INSERT INTO audit_log (company_id, user_id, action_id, entity_type, entity_id)
         VALUES ($1, $2, $3, 'company', $4)`,
        [
          createdCompany.company_id,
          req.user.userId,
          actionRes.rows[0].action_id,
          createdCompany.company_id,
        ]
      );
    }

    await client.query("COMMIT");
    client.release();

    return res.status(201).json({
      message:
        "Company submitted and queued for platform approval before activation.",
      company: createdCompany,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("createCompany error:", err);
    return res.status(500).json({ message: "Failed to create company." });
  }
}

async function updateCompany(req, res) {
  const client = await pool.connect();
  try {
    const companyId = Number(req.params.id);
    if (!Number.isInteger(companyId) || companyId <= 0) {
      client.release();
      return res.status(400).json({ message: "Invalid company ID." });
    }

    const existingRes = await client.query(
      `SELECT company_id, name, code, status, license_status
       FROM company
       WHERE company_id = $1
         AND (owner_user_id = $2 OR created_by = $2 OR company_id = $3)
       LIMIT 1`,
      [companyId, req.user.userId, req.user.companyId]
    );

    if (existingRes.rows.length === 0) {
      client.release();
      return res.status(404).json({ message: "Company not found." });
    }

    const current = existingRes.rows[0];
    const nextName = String(req.body?.name ?? current.name).trim();
    const nextCode = String(req.body?.code ?? current.code)
      .trim()
      .toUpperCase();

    if (!nextName || !nextCode) {
      client.release();
      return res
        .status(400)
        .json({ message: "Company name and code are required." });
    }

    if (!/^[A-Z0-9_-]{2,20}$/.test(nextCode)) {
      client.release();
      return res.status(400).json({
        message:
          "Company code must be 2-20 characters using letters, numbers, hyphens, or underscores.",
      });
    }

    const dupCheck = await client.query(
      "SELECT company_id FROM company WHERE UPPER(code) = $1 AND company_id <> $2 LIMIT 1",
      [nextCode, companyId]
    );
    if (dupCheck.rows.length > 0) {
      client.release();
      return res
        .status(409)
        .json({ message: `Company code '${nextCode}' is already in use.` });
    }

    // Only allow toggling ACTIVE/INACTIVE if the company is already APPROVED
    let nextStatus = current.status;
    if (req.body?.status !== undefined) {
      const requestedStatus = String(req.body.status).trim().toUpperCase();
      if (
        current.license_status === "APPROVED" &&
        (requestedStatus === "ACTIVE" || requestedStatus === "INACTIVE")
      ) {
        nextStatus = requestedStatus;
      }
    }

    await client.query("BEGIN");

    const updatedRes = await client.query(
      `UPDATE company
       SET name = $1, code = $2, status = $3
       WHERE company_id = $4
       RETURNING company_id, name, code, status, license_status, rejection_reason, created_at`,
      [nextName, nextCode, nextStatus, companyId]
    );

    await client.query("COMMIT");
    client.release();

    return res.json({
      message: "Company updated successfully.",
      company: updatedRes.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("updateCompany error:", err);
    return res.status(500).json({ message: "Failed to update company." });
  }
}

module.exports = {
  listCompanies,
  createCompany,
  updateCompany,
};