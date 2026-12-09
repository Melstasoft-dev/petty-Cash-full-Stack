const pool = require("../config/db");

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

function parsePositiveAmount(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Number(num.toFixed(2));
}

function normalizePaymentMethod(raw) {
  const cleaned = String(raw ?? "").trim().toUpperCase();
  if (cleaned === "CASH") return "Cash";
  if (cleaned === "BANK TRANSFER" || cleaned === "BANK_TRANSFER") {
    return "Bank Transfer";
  }
  if (cleaned === "CHEQUE" || cleaned === "CHECK") return "Cheque";
  return null;
}

async function writeAudit(client, companyId, userId, actionCode, entityId) {
  const actionRes = await client.query(
    "SELECT action_id FROM actions WHERE action_code = $1 LIMIT 1",
    [actionCode]
  );
  if (actionRes.rows.length > 0) {
    await client.query(
      `INSERT INTO audit_log (company_id, user_id, action_id, entity_type, entity_id)
       VALUES ($1, $2, $3, 'payment', $4)`,
      [companyId, userId, actionRes.rows[0].action_id, entityId]
    );
  }
}

async function listPayments(req, res) {
  const client = await pool.connect();
  try {
    const companies = await getAccessibleCompanies(client, req.user);
    const companyIds = companies.map((c) => Number(c.company_id));

    if (!companyIds.length) {
      return res.json({
        payments: [],
        approvedRequests: [],
        accounts: [],
      });
    }

    const [paymentsRes, approvedRes, accountsRes] = await Promise.all([
      client.query(
        `SELECT
           p.payment_id,
           p.request_id,
           p.account_id,
           p.paid_by,
           p.paid_amount,
           p.payment_method,
           p.paid_at,
           v.voucher_id,
           v.voucher_no,
           v.generated_at AS voucher_generated_at,
           pcr.request_type,
           pcr.amount AS approved_amount,
           pcr.purpose,
           pcr.status AS request_status,
           c.company_id,
           c.name AS company_name,
           c.code AS company_code,
           d.department_id,
           d.code AS department_code,
           req_user.full_name AS payee_name,
           paid_user.full_name AS paid_by_name,
           pca.account_name
         FROM payment p
         JOIN petty_cash_request pcr ON pcr.request_id = p.request_id
         JOIN company c ON c.company_id = pcr.company_id
         JOIN department d ON d.department_id = pcr.department_id
         JOIN users req_user ON req_user.user_id = pcr.requested_by
         JOIN users paid_user ON paid_user.user_id = p.paid_by
         JOIN petty_cash_account pca ON pca.account_id = p.account_id
         LEFT JOIN voucher v ON v.payment_id = p.payment_id
         WHERE pcr.company_id = ANY($1::bigint[])
         ORDER BY p.paid_at DESC, p.payment_id DESC`,
        [companyIds]
      ),
      client.query(
        `SELECT
           pcr.request_id,
           pcr.company_id,
           pcr.department_id,
           pcr.requested_by,
           pcr.category_id,
           pcr.request_type,
           pcr.amount,
           pcr.purpose,
           pcr.status,
           pcr.created_at,
           c.name AS company_name,
           c.code AS company_code,
           d.code AS department_code,
           cat.name AS category_name,
           req_user.full_name AS requester_name
         FROM petty_cash_request pcr
         JOIN company c ON c.company_id = pcr.company_id
         JOIN department d ON d.department_id = pcr.department_id
         JOIN category cat ON cat.category_id = pcr.category_id
         JOIN users req_user ON req_user.user_id = pcr.requested_by
         WHERE pcr.company_id = ANY($1::bigint[])
           AND UPPER(pcr.status) = 'APPROVED'
         ORDER BY pcr.created_at ASC, pcr.request_id ASC`,
        [companyIds]
      ),
      client.query(
        `SELECT
           pca.account_id,
           pca.company_id,
           pca.department_id,
           pca.account_name,
           pca.float_limit,
           pca.current_balance,
           pca.status,
           c.name AS company_name,
           d.code AS department_code
         FROM petty_cash_account pca
         JOIN company c ON c.company_id = pca.company_id
         LEFT JOIN department d ON d.department_id = pca.department_id
         WHERE pca.company_id = ANY($1::bigint[])
           AND UPPER(pca.status) = 'ACTIVE'
         ORDER BY pca.account_name ASC`,
        [companyIds]
      ),
    ]);

    return res.json({
      payments: paymentsRes.rows,
      approvedRequests: approvedRes.rows,
      accounts: accountsRes.rows,
    });
  } catch (err) {
    console.error("listPayments error:", err);
    return res.status(500).json({ message: "Failed to load payment data." });
  } finally {
    client.release();
  }
}

async function createPayment(req, res) {
  const client = await pool.connect();
  let inTransaction = false;
  try {
    const requestId = Number(req.body?.request_id ?? req.body?.requestId);
    const accountId = Number(req.body?.account_id ?? req.body?.accountId);
    const paidAmount = parsePositiveAmount(
      req.body?.paid_amount ?? req.body?.amount
    );
    const paymentMethod = normalizePaymentMethod(
      req.body?.payment_method ?? req.body?.method
    );
    const referenceNo = String(
      req.body?.reference_no ?? req.body?.referenceNo ?? ""
    ).trim();
    const remarks = String(req.body?.remarks ?? "").trim();
    const paidDateInput = String(
      req.body?.payment_date ?? req.body?.paymentDate ?? ""
    ).trim();

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({ message: "Approved request is required." });
    }
    if (!Number.isInteger(accountId) || accountId <= 0) {
      return res
        .status(400)
        .json({ message: "Petty cash account is required." });
    }
    if (paidAmount === null) {
      return res
        .status(400)
        .json({ message: "Payment amount must be greater than 0." });
    }
    if (!paymentMethod) {
      return res.status(400).json({
        message: "Payment method must be Cash, Bank Transfer, or Cheque.",
      });
    }
    if (
      (paymentMethod === "Bank Transfer" || paymentMethod === "Cheque") &&
      !referenceNo
    ) {
      return res.status(400).json({
        message: "Reference number is required for Bank Transfer or Cheque.",
      });
    }

    await client.query("BEGIN");
    inTransaction = true;

    const reqRes = await client.query(
      `SELECT pcr.request_id, pcr.company_id, pcr.department_id, pcr.requested_by,
              pcr.request_type, pcr.amount, pcr.purpose, pcr.status,
              c.name AS company_name, d.code AS department_code,
              u.full_name AS requester_name
       FROM petty_cash_request pcr
       JOIN company c ON c.company_id = pcr.company_id
       JOIN department d ON d.department_id = pcr.department_id
       JOIN users u ON u.user_id = pcr.requested_by
       WHERE pcr.request_id = $1
         AND (c.owner_user_id = $2 OR c.created_by = $2 OR c.company_id = $3)
       FOR UPDATE`,
      [requestId, req.user.userId, req.user.companyId]
    );

    if (reqRes.rows.length === 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(404).json({ message: "Approved request not found." });
    }

    const targetReq = reqRes.rows[0];
    if (String(targetReq.status).toUpperCase() !== "APPROVED") {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(409).json({
        message: `Only APPROVED requests can be paid (current status: ${targetReq.status}).`,
      });
    }

    const approvedAmount = Number(targetReq.amount);
    if (paidAmount > approvedAmount) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(400).json({
        message: "Payment amount cannot exceed the approved request amount.",
      });
    }

    const accRes = await client.query(
      `SELECT account_id, company_id, account_name, current_balance, status
       FROM petty_cash_account
       WHERE account_id = $1 AND company_id = $2
       FOR UPDATE`,
      [accountId, targetReq.company_id]
    );

    if (accRes.rows.length === 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(404).json({
        message: "Petty cash account not found for this company.",
      });
    }

    const account = accRes.rows[0];
    if (String(account.status).toUpperCase() !== "ACTIVE") {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(400).json({
        message: "Selected petty cash account is not active.",
      });
    }

    const currentBalance = Number(account.current_balance);
    if (currentBalance < paidAmount) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(400).json({
        message: `Insufficient account balance (available: LKR ${currentBalance.toFixed(
          2
        )}).`,
      });
    }

    const paidAtValue = /^\d{4}-\d{2}-\d{2}$/.test(paidDateInput)
      ? `${paidDateInput}T12:00:00.000Z`
      : new Date().toISOString();

    const paymentInsert = await client.query(
      `INSERT INTO payment (
         request_id, account_id, paid_by, paid_amount, payment_method, paid_at
       )
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING payment_id, request_id, account_id, paid_by, paid_amount, payment_method, paid_at`,
      [
        requestId,
        accountId,
        req.user.userId,
        paidAmount,
        paymentMethod,
        paidAtValue,
      ]
    );

    const paymentRow = paymentInsert.rows[0];
    const year = new Date().getFullYear();
    const voucherNo = `VCH-${year}-${String(paymentRow.payment_id).padStart(
      5,
      "0"
    )}`;

    const voucherInsert = await client.query(
      `INSERT INTO voucher (payment_id, voucher_no)
       VALUES ($1, $2)
       RETURNING voucher_id, payment_id, voucher_no, generated_at`,
      [paymentRow.payment_id, voucherNo]
    );

    const newBalance = Number((currentBalance - paidAmount).toFixed(2));
    await client.query(
      `UPDATE petty_cash_account
       SET current_balance = $1
       WHERE account_id = $2`,
      [newBalance, accountId]
    );

    const ledgerDesc = [
      `Payment for ${targetReq.request_type} #${requestId} (${targetReq.requester_name})`,
      paymentMethod,
      referenceNo ? `Ref: ${referenceNo}` : "",
      remarks ? `Note: ${remarks}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    await client.query(
      `INSERT INTO cash_ledger (
         account_id, entry_type, amount, reference_type, reference_id, description
       )
       VALUES ($1, 'DISBURSEMENT', $2, 'payment', $3, $4)`,
      [accountId, paidAmount, paymentRow.payment_id, ledgerDesc]
    );

    await client.query(
      `UPDATE petty_cash_request
       SET status = 'PAID'
       WHERE request_id = $1`,
      [requestId]
    );

    await writeAudit(
      client,
      targetReq.company_id,
      req.user.userId,
      "PAYMENT_DISBURSE",
      paymentRow.payment_id
    );

    await client.query("COMMIT");
    inTransaction = false;

    return res.status(201).json({
      message: "Payment recorded and voucher generated.",
      payment: {
        ...paymentRow,
        voucher_no: voucherInsert.rows[0].voucher_no,
        voucher_generated_at: voucherInsert.rows[0].generated_at,
        request_type: targetReq.request_type,
        purpose: targetReq.purpose,
        payee_name: targetReq.requester_name,
        company_name: targetReq.company_name,
        department_code: targetReq.department_code,
        account_name: account.account_name,
        new_account_balance: newBalance,
      },
    });
  } catch (err) {
    if (inTransaction) await client.query("ROLLBACK");
    console.error("createPayment error:", err);
    return res.status(500).json({ message: "Failed to process payment." });
  } finally {
    client.release();
  }
}

module.exports = {
  listPayments,
  createPayment,
};