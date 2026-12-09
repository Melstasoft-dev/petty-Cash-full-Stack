const pool = require("../config/db");

function isAdminUser(reqUser) {
  const role = String(reqUser?.role || reqUser?.roleName || "")
    .trim()
    .toLowerCase();
  return role === "admin" || role === "system administrator";
}

async function getAccessibleCompanies(client, reqUser) {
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

function normalizeRequestType(raw) {
  const cleaned = String(raw ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
  if (cleaned === "PETTY_CASH" || cleaned === "IOU") return cleaned;
  return null;
}

function normalizeDecision(raw) {
  const cleaned = String(raw ?? "").trim().toUpperCase();
  if (cleaned === "APPROVE" || cleaned === "APPROVED") {
    return { action: "APPROVED", nextStatus: "APPROVED" };
  }
  if (cleaned === "REJECT" || cleaned === "REJECTED") {
    return { action: "REJECTED", nextStatus: "REJECTED" };
  }
  return null;
}

function parsePositiveAmount(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Number(num.toFixed(2));
}

async function writeAudit(client, companyId, userId, actionCode, entityId) {
  const actionRes = await client.query(
    "SELECT action_id FROM actions WHERE action_code = $1 LIMIT 1",
    [actionCode]
  );
  if (actionRes.rows.length > 0) {
    await client.query(
      `INSERT INTO audit_log (company_id, user_id, action_id, entity_type, entity_id)
       VALUES ($1, $2, $3, 'petty_cash_request', $4)`,
      [companyId, userId, actionRes.rows[0].action_id, entityId]
    );
  }
}

const REQUEST_SELECT = `
  SELECT
    pcr.request_id,
    pcr.company_id,
    pcr.department_id,
    pcr.requested_by,
    pcr.category_id,
    pcr.user_id,
    pcr.request_type,
    pcr.amount,
    pcr.purpose,
    pcr.status,
    pcr.created_at,
    c.name AS company_name,
    c.code AS company_code,
    d.code AS department_code,
    cat.name AS category_name,
    req_user.full_name AS requested_by_name,
    req_user.email AS requested_by_email,
    sub_user.full_name AS entered_by_name,
    sub_user.email AS entered_by_email
  FROM petty_cash_request pcr
  JOIN company c ON c.company_id = pcr.company_id
  JOIN department d ON d.department_id = pcr.department_id
  JOIN category cat ON cat.category_id = pcr.category_id
  JOIN users req_user ON req_user.user_id = pcr.requested_by
  JOIN users sub_user ON sub_user.user_id = pcr.user_id
`;

async function listRequests(req, res) {
  const client = await pool.connect();
  try {
    const companies = await getAccessibleCompanies(client, req.user);
    const companyIds = companies.map((c) => Number(c.company_id));

    if (!companyIds.length) {
      return res.json({
        requests: [],
        companies: [],
        departments: [],
        categories: [],
        users: [],
      });
    }

    const admin = isAdminUser(req.user);
    const reqQuery = admin
      ? `${REQUEST_SELECT}
         WHERE pcr.company_id = ANY($1::bigint[])
         ORDER BY pcr.created_at DESC, pcr.request_id DESC`
      : `${REQUEST_SELECT}
         WHERE pcr.company_id = ANY($1::bigint[])
           AND (pcr.requested_by = $2 OR pcr.user_id = $2)
         ORDER BY pcr.created_at DESC, pcr.request_id DESC`;

    const reqParams = admin ? [companyIds] : [companyIds, req.user.userId];

    const [reqRes, deptRes, catRes, userRes] = await Promise.all([
      client.query(reqQuery, reqParams),
      client.query(
        `SELECT department_id, company_id, code, status
         FROM department
         WHERE company_id = ANY($1::bigint[])
         ORDER BY code ASC`,
        [companyIds]
      ),
      client.query(
        `SELECT category_id, company_id, name, cost_element_code, status
         FROM category
         WHERE company_id = ANY($1::bigint[])
         ORDER BY name ASC`,
        [companyIds]
      ),
      client.query(
        `SELECT user_id, company_id, department_id, full_name, email, status
         FROM users
         WHERE company_id = ANY($1::bigint[])
           AND UPPER(status) = 'ACTIVE'
         ORDER BY full_name ASC`,
        [companyIds]
      ),
    ]);

    return res.json({
      requests: reqRes.rows,
      companies,
      departments: deptRes.rows,
      categories: catRes.rows,
      users: userRes.rows,
    });
  } catch (err) {
    console.error("listRequests error:", err);
    return res.status(500).json({ message: "Failed to load requests." });
  } finally {
    client.release();
  }
}

async function getRequestById(req, res) {
  const client = await pool.connect();
  try {
    const requestId = Number(req.params.id);
    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({ message: "Invalid request ID." });
    }

    const admin = isAdminUser(req.user);
    const ownerFilter = admin
      ? ""
      : " AND (pcr.requested_by = $2 OR pcr.user_id = $2)";

    const reqRes = await client.query(
      `${REQUEST_SELECT}
       WHERE pcr.request_id = $1
         AND (c.owner_user_id = $2 OR c.created_by = $2 OR c.company_id = $3)${ownerFilter}
       LIMIT 1`,
      [requestId, req.user.userId, req.user.companyId]
    );

    if (reqRes.rows.length === 0) {
      return res.status(404).json({ message: "Request not found." });
    }

    const [approvalsRes, receiptsRes] = await Promise.all([
      client.query(
        `SELECT aa.approval_id, aa.request_id, aa.approver_id, aa.action, aa.reason, aa.action_at,
                u.full_name AS approver_name
         FROM approval_action aa
         JOIN users u ON u.user_id = aa.approver_id
         WHERE aa.request_id = $1
         ORDER BY aa.action_at ASC, aa.approval_id ASC`,
        [requestId]
      ),
      client.query(
        `SELECT r.receipt_id, r.request_id, r.uploaded_by, r.file_path,
                r.receipt_label, r.uploaded_at, r.remarks,
                u.full_name AS uploaded_by_name
         FROM receipt r
         JOIN users u ON u.user_id = r.uploaded_by
         WHERE r.request_id = $1
         ORDER BY r.uploaded_at ASC, r.receipt_id ASC`,
        [requestId]
      ),
    ]);

    return res.json({
      request: reqRes.rows[0],
      approvals: approvalsRes.rows,
      receipts: receiptsRes.rows,
    });
  } catch (err) {
    console.error("getRequestById error:", err);
    return res.status(500).json({ message: "Failed to load request details." });
  } finally {
    client.release();
  }
}

async function createRequest(req, res) {
  const client = await pool.connect();
  let inTransaction = false;
  try {
    const enteredByUserId = Number(req.user.userId);
    const requestedById = Number(
      req.body?.requested_by ?? req.body?.requestedBy ?? enteredByUserId
    );
    const categoryId = Number(req.body?.category_id ?? req.body?.categoryId);
    const amount = parsePositiveAmount(req.body?.amount);
    const purpose = String(req.body?.purpose ?? "").trim();
    const requestType = normalizeRequestType(
      req.body?.request_type ?? req.body?.requestType ?? "PETTY_CASH"
    );

    if (!Number.isInteger(requestedById) || requestedById <= 0) {
      return res.status(400).json({ message: "Request By user is required." });
    }
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({ message: "Expense category is required." });
    }
    if (!requestType) {
      return res
        .status(400)
        .json({ message: "Request type must be PETTY_CASH or IOU." });
    }
    if (amount === null) {
      return res
        .status(400)
        .json({ message: "Amount must be greater than 0." });
    }
    if (!purpose) {
      return res.status(400).json({ message: "Purpose is required." });
    }

    await client.query("BEGIN");
    inTransaction = true;

    const reqUserRes = await client.query(
      `SELECT u.user_id, u.company_id, u.department_id, u.full_name, u.status,
              c.name AS company_name, c.code AS company_code,
              c.status AS company_status, c.license_status
       FROM users u
       JOIN company c ON c.company_id = u.company_id
       WHERE u.user_id = $1
         AND (c.owner_user_id = $2 OR c.created_by = $2 OR c.company_id = $3)
       LIMIT 1`,
      [requestedById, req.user.userId, req.user.companyId]
    );

    if (reqUserRes.rows.length === 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res
        .status(404)
        .json({ message: "Selected 'Request By' user was not found." });
    }

    const targetUser = reqUserRes.rows[0];
    const companyId = Number(
      req.body?.company_id ?? req.body?.companyId ?? targetUser.company_id
    );
    const departmentId = Number(
      req.body?.department_id ??
        req.body?.departmentId ??
        targetUser.department_id
    );

    if (!Number.isInteger(companyId) || companyId <= 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(400).json({ message: "Company is required." });
    }
    if (!Number.isInteger(departmentId) || departmentId <= 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(400).json({
        message: "Department is required for the selected user.",
      });
    }

    const [deptRes, catRes] = await Promise.all([
      client.query(
        `SELECT department_id, code, status
         FROM department
         WHERE department_id = $1 AND company_id = $2
         LIMIT 1`,
        [departmentId, companyId]
      ),
      client.query(
        `SELECT category_id, name, status
         FROM category
         WHERE category_id = $1 AND company_id = $2
         LIMIT 1`,
        [categoryId, companyId]
      ),
    ]);

    if (deptRes.rows.length === 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res
        .status(400)
        .json({ message: "Department does not belong to the selected company." });
    }
    if (catRes.rows.length === 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res
        .status(400)
        .json({ message: "Category does not belong to the selected company." });
    }

    const insertRes = await client.query(
      `INSERT INTO petty_cash_request (
         company_id, department_id, requested_by, category_id, user_id,
         request_type, amount, purpose, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'PENDING')
       RETURNING request_id, company_id, department_id, requested_by, category_id,
                 user_id, request_type, amount, purpose, status, created_at`,
      [
        companyId,
        departmentId,
        requestedById,
        categoryId,
        enteredByUserId,
        requestType,
        amount,
        purpose,
      ]
    );

    const created = insertRes.rows[0];
    await writeAudit(
      client,
      companyId,
      enteredByUserId,
      "REQUEST_CREATE",
      created.request_id
    );

    await client.query("COMMIT");
    inTransaction = false;

    return res.status(201).json({
      message: "Request submitted successfully.",
      request: {
        ...created,
        company_name: targetUser.company_name,
        company_code: targetUser.company_code,
        department_code: deptRes.rows[0].code,
        category_name: catRes.rows[0].name,
        requested_by_name: targetUser.full_name,
      },
    });
  } catch (err) {
    if (inTransaction) await client.query("ROLLBACK");
    console.error("createRequest error:", err);
    return res.status(500).json({ message: "Failed to submit request." });
  } finally {
    client.release();
  }
}

async function decideRequest(req, res) {
  const client = await pool.connect();
  let inTransaction = false;
  try {
    const requestId = Number(req.params.id);
    const decision = normalizeDecision(req.body?.decision ?? req.body?.action);
    const reason = String(req.body?.reason ?? "").trim() || null;

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({ message: "Invalid request ID." });
    }
    if (!decision) {
      return res
        .status(400)
        .json({ message: "Decision must be APPROVE or REJECT." });
    }

    await client.query("BEGIN");
    inTransaction = true;

    const reqRes = await client.query(
      `SELECT pcr.request_id, pcr.company_id, pcr.status
       FROM petty_cash_request pcr
       JOIN company c ON c.company_id = pcr.company_id
       WHERE pcr.request_id = $1
         AND (c.owner_user_id = $2 OR c.created_by = $2 OR c.company_id = $3)
       FOR UPDATE`,
      [requestId, req.user.userId, req.user.companyId]
    );

    if (reqRes.rows.length === 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(404).json({ message: "Request not found." });
    }

    const row = reqRes.rows[0];
    if (String(row.status).toUpperCase() !== "PENDING") {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(409).json({
        message: `Cannot review request with status '${row.status}'.`,
      });
    }

    const updatedRes = await client.query(
      `UPDATE petty_cash_request
       SET status = $1
       WHERE request_id = $2
       RETURNING request_id, company_id, department_id, requested_by, category_id,
                 user_id, request_type, amount, purpose, status, created_at`,
      [decision.nextStatus, requestId]
    );

    await client.query(
      `INSERT INTO approval_action (request_id, approver_id, action, reason)
       VALUES ($1, $2, $3, $4)`,
      [requestId, req.user.userId, decision.action, reason]
    );

    await writeAudit(
      client,
      row.company_id,
      req.user.userId,
      decision.action === "APPROVED" ? "REQUEST_APPROVE" : "REQUEST_REJECT",
      requestId
    );

    await client.query("COMMIT");
    inTransaction = false;

    return res.json({
      message: `Request ${decision.action.toLowerCase()} successfully.`,
      request: updatedRes.rows[0],
    });
  } catch (err) {
    if (inTransaction) await client.query("ROLLBACK");
    console.error("decideRequest error:", err);
    return res
      .status(500)
      .json({ message: "Failed to record approval decision." });
  } finally {
    client.release();
  }
}

module.exports = {
  listRequests,
  getRequestById,
  createRequest,
  decideRequest,
};