const pool = require("../config/db");

function getRoleNames(reqUser) {
  const list = [];
  if (Array.isArray(reqUser?.roles)) {
    for (const r of reqUser.roles) {
      if (r) list.push(String(r).trim().toLowerCase());
    }
  }
  if (reqUser?.role) list.push(String(reqUser.role).trim().toLowerCase());
  if (reqUser?.roleName) list.push(String(reqUser.roleName).trim().toLowerCase());
  return [...new Set(list)];
}

function hasRole(reqUser, ...candidates) {
  const roles = getRoleNames(reqUser);
  return candidates.some((c) => roles.includes(String(c).trim().toLowerCase()));
}

function isAdminUser(reqUser) {
  return hasRole(reqUser, "admin", "system administrator");
}

function isSupervisorUser(reqUser) {
  return hasRole(reqUser, "supervisor", "department supervisor");
}

function isApproverUser(reqUser) {
  return hasRole(reqUser, "approver");
}

async function getUserDepartmentId(client, reqUser) {
  if (reqUser?.departmentId) return Number(reqUser.departmentId);
  if (reqUser?.department_id) return Number(reqUser.department_id);
  const res = await client.query(
    `SELECT department_id FROM users WHERE user_id = $1 LIMIT 1`,
    [reqUser.userId]
  );
  return res.rows[0]?.department_id ? Number(res.rows[0].department_id) : null;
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
    return "APPROVE";
  }
  if (cleaned === "REJECT" || cleaned === "REJECTED") {
    return "REJECT";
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

async function buildScopeFilter(client, reqUser, paramStartIndex = 2) {
  if (isAdminUser(reqUser)) {
    return { clause: "", params: [] };
  }

  if (isApproverUser(reqUser)) {
    return {
      clause: ` AND UPPER(pcr.status) IN ('SUPERVISOR_APPROVED', 'APPROVED', 'PAID', 'SETTLED', 'REJECTED')`,
      params: [],
    };
  }

  if (isSupervisorUser(reqUser)) {
    const deptId = await getUserDepartmentId(client, reqUser);
    if (deptId) {
      return {
        clause: ` AND (pcr.department_id = $${paramStartIndex} OR pcr.requested_by = $${
          paramStartIndex + 1
        } OR pcr.user_id = $${paramStartIndex + 1})`,
        params: [deptId, reqUser.userId],
      };
    }
  }

  return {
    clause: ` AND (pcr.requested_by = $${paramStartIndex} OR pcr.user_id = $${paramStartIndex})`,
    params: [reqUser.userId],
  };
}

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

    const scope = await buildScopeFilter(client, req.user, 2);
    const reqQuery = `${REQUEST_SELECT}
       WHERE pcr.company_id = ANY($1::bigint[])${scope.clause}
       ORDER BY pcr.created_at DESC, pcr.request_id DESC`;

    const [reqRes, deptRes, catRes, userRes] = await Promise.all([
      client.query(reqQuery, [companyIds, ...scope.params]),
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

    const scope = await buildScopeFilter(client, req.user, 4);
    const reqRes = await client.query(
      `${REQUEST_SELECT}
       WHERE pcr.request_id = $1
         AND (c.owner_user_id = $2 OR c.created_by = $2 OR c.company_id = $3)${scope.clause}
       LIMIT 1`,
      [requestId, req.user.userId, req.user.companyId, ...scope.params]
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

    // If a Supervisor submits a request, bypass the supervisor stage and send straight to Approver
    const creatorIsSupervisorOnly =
      isSupervisorUser(req.user) &&
      !isAdminUser(req.user) &&
      !isApproverUser(req.user);

    const initialStatus = creatorIsSupervisorOnly
      ? "SUPERVISOR_APPROVED"
      : "PENDING";

    const insertRes = await client.query(
      `INSERT INTO petty_cash_request (
         company_id, department_id, requested_by, category_id, user_id,
         request_type, amount, purpose, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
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
        initialStatus,
      ]
    );

    const created = insertRes.rows[0];

    if (creatorIsSupervisorOnly) {
      await client.query(
        `INSERT INTO approval_action (request_id, approver_id, action, reason)
         VALUES ($1, $2, 'SUPERVISOR_APPROVED', 'Submitted by department supervisor')`,
        [created.request_id, enteredByUserId]
      );
    }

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
      message: creatorIsSupervisorOnly
        ? "Request submitted and sent to Approver."
        : "Request submitted successfully.",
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
    const decisionAction = normalizeDecision(
      req.body?.decision ?? req.body?.action
    );
    const reason = String(req.body?.reason ?? "").trim() || null;

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({ message: "Invalid request ID." });
    }
    if (!decisionAction) {
      return res
        .status(400)
        .json({ message: "Decision must be APPROVE or REJECT." });
    }

    const admin = isAdminUser(req.user);
    const supervisor = isSupervisorUser(req.user);
    const approver = isApproverUser(req.user);

    await client.query("BEGIN");
    inTransaction = true;

    const reqRes = await client.query(
      `SELECT pcr.request_id, pcr.company_id, pcr.department_id, pcr.requested_by, pcr.user_id, pcr.status
       FROM petty_cash_request pcr
       JOIN company c ON c.company_id = pcr.company_id
       WHERE pcr.request_id = $1
         AND (c.owner_user_id = $2 OR c.created_by = $2 OR c.company_id = $3)
       FOR UPDATE OF pcr`,
      [requestId, req.user.userId, req.user.companyId]
    );

    if (reqRes.rows.length === 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(404).json({ message: "Request not found." });
    }

    const row = reqRes.rows[0];
    const currentStatus = String(row.status || "").toUpperCase();

    if (supervisor && !admin && !approver) {
      if (
        Number(row.requested_by) === Number(req.user.userId) ||
        Number(row.user_id) === Number(req.user.userId)
      ) {
        await client.query("ROLLBACK");
        inTransaction = false;
        return res.status(403).json({
          message:
            "You cannot approve your own request. Another supervisor in your department must review it.",
        });
      }

      const supDeptId = await getUserDepartmentId(client, req.user);
      if (!supDeptId || Number(row.department_id) !== supDeptId) {
        await client.query("ROLLBACK");
        inTransaction = false;
        return res.status(403).json({
          message:
            "Supervisors can only review requests from their own department.",
        });
      }

      if (currentStatus !== "PENDING") {
        await client.query("ROLLBACK");
        inTransaction = false;
        return res.status(409).json({
          message: `Supervisor can only review PENDING requests (current status: '${row.status}').`,
        });
      }
    } else if (approver && !admin) {
      if (currentStatus !== "SUPERVISOR_APPROVED") {
        await client.query("ROLLBACK");
        inTransaction = false;
        return res.status(409).json({
          message: `Approver can only review SUPERVISOR_APPROVED requests (current status: '${row.status}').`,
        });
      }
    } else if (!admin) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(403).json({
        message:
          "Only Supervisor, Approver, or Admin can make approval decisions.",
      });
    }

    let nextStatus;
    let recordedAction;

    if (decisionAction === "REJECT") {
      nextStatus = "REJECTED";
      recordedAction = "REJECTED";
    } else if (supervisor && !admin && !approver) {
      nextStatus = "SUPERVISOR_APPROVED";
      recordedAction = "SUPERVISOR_APPROVED";
    } else {
      // Approver approving SUPERVISOR_APPROVED (or Admin) moves straight to APPROVED for Finance
      nextStatus = "APPROVED";
      recordedAction = "APPROVED";
    }

    const updatedRes = await client.query(
      `UPDATE petty_cash_request
       SET status = $1
       WHERE request_id = $2
       RETURNING request_id, company_id, department_id, requested_by, category_id,
                 user_id, request_type, amount, purpose, status, created_at`,
      [nextStatus, requestId]
    );

    await client.query(
      `INSERT INTO approval_action (request_id, approver_id, action, reason)
       VALUES ($1, $2, $3, $4)`,
      [requestId, req.user.userId, recordedAction, reason]
    );

    await writeAudit(
      client,
      row.company_id,
      req.user.userId,
      decisionAction === "APPROVE" ? "REQUEST_APPROVE" : "REQUEST_REJECT",
      requestId
    );

    await client.query("COMMIT");
    inTransaction = false;

    return res.json({
      message: `Request updated to ${nextStatus.toLowerCase()}.`,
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