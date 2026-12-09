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

async function getManagedDepartments(client, managedCompanyIds) {
  if (!managedCompanyIds.length) return [];
  const res = await client.query(
    `SELECT d.department_id, d.company_id, d.code, d.status,
            c.name AS company_name, c.code AS company_code, c.license_status
     FROM department d
     JOIN company c ON c.company_id = d.company_id
     WHERE d.company_id = ANY($1::bigint[])
     ORDER BY c.name ASC, d.code ASC`,
    [managedCompanyIds]
  );
  return res.rows;
}

function parseNonNegativeAmount(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return null;
  return Number(num.toFixed(2));
}

function parsePositiveAmount(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Number(num.toFixed(2));
}

function cleanOptional(value, maxLen) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  return maxLen ? text.slice(0, maxLen) : text;
}

async function writeAudit(client, companyId, userId, actionCode, accountId) {
  const actionRes = await client.query(
    "SELECT action_id FROM actions WHERE action_code = $1 LIMIT 1",
    [actionCode]
  );
  if (actionRes.rows.length > 0) {
    await client.query(
      `INSERT INTO audit_log (company_id, user_id, action_id, entity_type, entity_id)
       VALUES ($1, $2, $3, 'petty_cash_account', $4)`,
      [companyId, userId, actionRes.rows[0].action_id, accountId]
    );
  }
}

const ACCOUNT_SELECT = `
  SELECT
    pca.account_id,
    pca.department_id,
    pca.opening_balance,
    pca.current_balance,
    pca.created_at,
    d.code AS department_code,
    d.status AS department_status,
    c.company_id,
    c.name AS company_name,
    c.code AS company_code
  FROM petty_cash_account pca
  JOIN department d ON d.department_id = pca.department_id
  JOIN company c ON c.company_id = d.company_id
`;

async function listAccounts(req, res) {
  const client = await pool.connect();
  try {
    const companyFilterId = req.query.company_id
      ? Number(req.query.company_id)
      : null;

    const managedCompanies = await getManagedCompanies(client, req.user);
    const managedCompanyIds = managedCompanies.map((c) => Number(c.company_id));

    if (!managedCompanyIds.length) {
      return res.json({
        accounts: [],
        companies: [],
        departments: [],
        summary: {
          accountCount: 0,
          totalOpeningBalance: 0,
          totalCurrentBalance: 0,
        },
      });
    }

    const departments = await getManagedDepartments(client, managedCompanyIds);

    const params = [managedCompanyIds];
    let whereExtra = "";
    if (
      companyFilterId &&
      Number.isInteger(companyFilterId) &&
      companyFilterId > 0
    ) {
      params.push(companyFilterId);
      whereExtra = " AND c.company_id = $2";
    }

    const accRes = await client.query(
      `${ACCOUNT_SELECT}
       WHERE c.company_id = ANY($1::bigint[])${whereExtra}
       ORDER BY c.name ASC, d.code ASC, pca.account_id ASC`,
      params
    );

    const accounts = accRes.rows;
    const totalOpeningBalance = accounts.reduce(
      (sum, row) => sum + Number(row.opening_balance || 0),
      0
    );
    const totalCurrentBalance = accounts.reduce(
      (sum, row) => sum + Number(row.current_balance || 0),
      0
    );

    return res.json({
      accounts,
      companies: managedCompanies,
      departments,
      summary: {
        accountCount: accounts.length,
        totalOpeningBalance: Number(totalOpeningBalance.toFixed(2)),
        totalCurrentBalance: Number(totalCurrentBalance.toFixed(2)),
      },
    });
  } catch (err) {
    console.error("listAccounts error:", err);
    return res
      .status(500)
      .json({ message: "Failed to load petty cash accounts." });
  } finally {
    client.release();
  }
}

async function createAccount(req, res) {
  const client = await pool.connect();
  let inTransaction = false;
  try {
    const departmentId = Number(
      req.body?.department_id ?? req.body?.departmentId
    );
    const openingBalance = parseNonNegativeAmount(
      req.body?.opening_balance ?? req.body?.openingBalance ?? 0
    );
    const referenceNo = cleanOptional(
      req.body?.reference_no ?? req.body?.referenceNo,
      80
    );
    const remarks = cleanOptional(req.body?.remarks);

    if (!Number.isInteger(departmentId) || departmentId <= 0) {
      return res.status(400).json({ message: "Department is required." });
    }
    if (openingBalance === null) {
      return res
        .status(400)
        .json({ message: "Opening balance must be 0 or greater." });
    }

    await client.query("BEGIN");
    inTransaction = true;

    const deptRes = await client.query(
      `SELECT d.department_id, d.company_id, d.code, d.status,
              c.name AS company_name, c.code AS company_code,
              c.status AS company_status, c.license_status
       FROM department d
       JOIN company c ON c.company_id = d.company_id
       WHERE d.department_id = $1
         AND (c.owner_user_id = $2 OR c.created_by = $2 OR c.company_id = $3)
       LIMIT 1`,
      [departmentId, req.user.userId, req.user.companyId]
    );

    if (deptRes.rows.length === 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res
        .status(404)
        .json({ message: "Selected department was not found." });
    }

    const dept = deptRes.rows[0];
    if (
      String(dept.license_status || "APPROVED").toUpperCase() !== "APPROVED" ||
      String(dept.company_status || "").toUpperCase() !== "ACTIVE" ||
      String(dept.status || "").toUpperCase() !== "ACTIVE"
    ) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(400).json({
        message:
          "Cannot create a petty cash account for an inactive company or department.",
      });
    }

    const existingAcc = await client.query(
      "SELECT account_id FROM petty_cash_account WHERE department_id = $1 LIMIT 1",
      [departmentId]
    );
    if (existingAcc.rows.length > 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(409).json({
        message: `A petty cash account already exists for department '${dept.code}'.`,
      });
    }

    const insertRes = await client.query(
      `INSERT INTO petty_cash_account (department_id, opening_balance, current_balance)
       VALUES ($1, $2, $2)
       RETURNING account_id, department_id, opening_balance, current_balance, created_at`,
      [departmentId, openingBalance]
    );

    const createdAccount = insertRes.rows[0];

    if (openingBalance > 0) {
      await client.query(
        `INSERT INTO cash_ledger (account_id, transaction_type, amount, reference_no, remarks, created_by)
         VALUES ($1, 'OPENING', $2, $3, $4, $5)`,
        [
          createdAccount.account_id,
          openingBalance,
          referenceNo || `OPEN-${createdAccount.account_id}`,
          remarks || `Opening float for ${dept.code}`,
          req.user.userId,
        ]
      );
    }

    await writeAudit(
      client,
      dept.company_id,
      req.user.userId,
      "ACCOUNT_CREATE",
      createdAccount.account_id
    );

    await client.query("COMMIT");
    inTransaction = false;

    return res.status(201).json({
      message: "Petty cash account created successfully.",
      account: {
        ...createdAccount,
        department_code: dept.code,
        company_id: dept.company_id,
        company_name: dept.company_name,
        company_code: dept.company_code,
      },
    });
  } catch (err) {
    if (inTransaction) await client.query("ROLLBACK");
    console.error("createAccount error:", err);
    return res
      .status(500)
      .json({ message: "Failed to create petty cash account." });
  } finally {
    client.release();
  }
}

async function topUpAccount(req, res) {
  const client = await pool.connect();
  let inTransaction = false;
  try {
    const accountId = Number(req.params.id);
    const amount = parsePositiveAmount(req.body?.amount);
    const referenceNo = cleanOptional(
      req.body?.reference_no ?? req.body?.referenceNo,
      80
    );
    const remarks = cleanOptional(req.body?.remarks);

    if (!Number.isInteger(accountId) || accountId <= 0) {
      return res.status(400).json({ message: "Invalid account ID." });
    }
    if (amount === null) {
      return res
        .status(400)
        .json({ message: "Top-up amount must be greater than 0." });
    }

    await client.query("BEGIN");
    inTransaction = true;

    const accRes = await client.query(
      `SELECT pca.account_id, pca.department_id, pca.opening_balance, pca.current_balance,
              d.code AS department_code, c.company_id, c.name AS company_name, c.code AS company_code
       FROM petty_cash_account pca
       JOIN department d ON d.department_id = pca.department_id
       JOIN company c ON c.company_id = d.company_id
       WHERE pca.account_id = $1
         AND (c.owner_user_id = $2 OR c.created_by = $2 OR c.company_id = $3)
       LIMIT 1`,
      [accountId, req.user.userId, req.user.companyId]
    );

    if (accRes.rows.length === 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(404).json({ message: "Petty cash account not found." });
    }

    const currentRow = accRes.rows[0];
    const nextBalance = Number(
      (Number(currentRow.current_balance || 0) + amount).toFixed(2)
    );

    const updatedRes = await client.query(
      `UPDATE petty_cash_account
       SET current_balance = $1
       WHERE account_id = $2
       RETURNING account_id, department_id, opening_balance, current_balance, created_at`,
      [nextBalance, accountId]
    );

    await client.query(
      `INSERT INTO cash_ledger (account_id, transaction_type, amount, reference_no, remarks, created_by)
       VALUES ($1, 'TOPUP', $2, $3, $4, $5)`,
      [
        accountId,
        amount,
        referenceNo || `TOPUP-${accountId}-${Date.now()}`,
        remarks || `Float top-up for ${currentRow.department_code}`,
        req.user.userId,
      ]
    );

    await writeAudit(
      client,
      currentRow.company_id,
      req.user.userId,
      "ACCOUNT_TOPUP",
      accountId
    );

    await client.query("COMMIT");
    inTransaction = false;

    return res.json({
      message: "Float topped up successfully.",
      account: {
        ...updatedRes.rows[0],
        department_code: currentRow.department_code,
        company_id: currentRow.company_id,
        company_name: currentRow.company_name,
        company_code: currentRow.company_code,
      },
    });
  } catch (err) {
    if (inTransaction) await client.query("ROLLBACK");
    console.error("topUpAccount error:", err);
    return res.status(500).json({ message: "Failed to top up account." });
  } finally {
    client.release();
  }
}

module.exports = {
  listAccounts,
  createAccount,
  topUpAccount,
};