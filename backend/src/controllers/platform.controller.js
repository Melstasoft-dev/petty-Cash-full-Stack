const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { sendPlatformOtpEmail } = require("../utils/mailer");

const PLATFORM_JWT_SECRET =
  process.env.PLATFORM_JWT_SECRET ||
  process.env.JWT_SECRET ||
  "change_this_platform_secret";

function hashOtp(email, code) {
  return crypto
    .createHash("sha256")
    .update(`${String(email).trim().toLowerCase()}:${String(code).trim()}`)
    .digest("hex");
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function authenticatePlatformSession(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (!token) {
    return res
      .status(401)
      .json({ message: "Platform session token is required." });
  }

  try {
    const decoded = jwt.verify(token, PLATFORM_JWT_SECRET);
    if (decoded?.scope !== "platform_approver" || !decoded?.email) {
      return res.status(403).json({ message: "Invalid platform token scope." });
    }
    req.platformApprover = decoded;
    return next();
  } catch (err) {
    return res
      .status(401)
      .json({ message: "Platform session expired or invalid." });
  }
}

async function requestOtp(req, res) {
  try {
    const email = String(req.body?.email || "")
      .trim()
      .toLowerCase();

    if (!email) {
      return res.status(400).json({ message: "Approver email is required." });
    }

    const approverRes = await pool.query(
      `SELECT approver_id, email, full_name, is_active
       FROM platform_approver
       WHERE LOWER(email) = $1
       LIMIT 1`,
      [email]
    );

    if (approverRes.rows.length === 0 || !approverRes.rows[0].is_active) {
      return res.status(403).json({
        message: "This email is not registered as an active platform approver.",
      });
    }

    // Simple 45-second cooldown to avoid accidental duplicate OTP floods
    const recentRes = await pool.query(
      `SELECT otp_id
       FROM platform_otp_code
       WHERE LOWER(email) = $1
         AND used_at IS NULL
         AND created_at > NOW() - INTERVAL '45 seconds'
       LIMIT 1`,
      [email]
    );

    if (recentRes.rows.length > 0) {
      return res.status(429).json({
        message:
          "A code was just sent. Please wait a moment before requesting another.",
      });
    }

    const allActiveRes = await pool.query(
      `SELECT email FROM platform_approver WHERE is_active = TRUE ORDER BY approver_id ASC`
    );
    const recipientEmails = allActiveRes.rows.map((r) => r.email);

    const code = generateSixDigitOtp();
    const codeHash = hashOtp(email, code);

    await pool.query(
      `INSERT INTO platform_otp_code (email, code_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '10 minutes')`,
      [email, codeHash]
    );

    const mailResult = await sendPlatformOtpEmail({
      recipients: recipientEmails,
      code,
      requestedBy: email,
    });

    return res.json({
      message: `One-time code sent to ${recipientEmails.length} active approver email(s). Valid for 10 minutes.`,
      deliveryMode: mailResult.mode,
    });
  } catch (err) {
    console.error("requestOtp error:", err);
    return res
      .status(500)
      .json({ message: "Failed to send verification code." });
  }
}

async function verifyOtp(req, res) {
  try {
    const email = String(req.body?.email || "")
      .trim()
      .toLowerCase();
    const code = String(req.body?.code || "").trim();

    if (!email || !code) {
      return res
        .status(400)
        .json({ message: "Email and 6-digit code are required." });
    }

    const approverRes = await pool.query(
      `SELECT approver_id, email, full_name, is_active
       FROM platform_approver
       WHERE LOWER(email) = $1 AND is_active = TRUE
       LIMIT 1`,
      [email]
    );

    if (approverRes.rows.length === 0) {
      return res
        .status(403)
        .json({ message: "Approver account is not active." });
    }

    const targetHash = hashOtp(email, code);

    const otpRes = await pool.query(
      `SELECT otp_id
       FROM platform_otp_code
       WHERE LOWER(email) = $1
         AND code_hash = $2
         AND used_at IS NULL
         AND expires_at > NOW()
       ORDER BY otp_id DESC
       LIMIT 1`,
      [email, targetHash]
    );

    if (otpRes.rows.length === 0) {
      return res
        .status(401)
        .json({ message: "Invalid or expired verification code." });
    }

    await pool.query(
      `UPDATE platform_otp_code SET used_at = NOW() WHERE otp_id = $1`,
      [otpRes.rows[0].otp_id]
    );

    const approver = approverRes.rows[0];
    const platformToken = jwt.sign(
      {
        scope: "platform_approver",
        approverId: approver.approver_id,
        email: approver.email,
        fullName: approver.full_name || approver.email,
      },
      PLATFORM_JWT_SECRET,
      { expiresIn: "4h" }
    );

    return res.json({
      message: "Platform console unlocked.",
      token: platformToken,
      approver: {
        email: approver.email,
        fullName: approver.full_name || approver.email,
      },
    });
  } catch (err) {
    console.error("verifyOtp error:", err);
    return res
      .status(500)
      .json({ message: "Failed to verify code." });
  }
}

async function getOverview(req, res) {
  try {
    const [companiesRes, pendingAdminsRes, countsRes] = await Promise.all([
      pool.query(
        `SELECT
           c.company_id,
           c.name AS company_name,
           c.code AS company_code,
           c.status AS company_status,
           c.license_status,
           c.rejection_reason,
           c.created_at,
           c.approved_at,
           c.rejected_at,
           c.suspended_at,
           u.user_id AS admin_user_id,
           u.full_name AS admin_name,
           u.email AS admin_email,
           u.contact_no AS admin_contact,
           u.status AS admin_status
         FROM company c
         LEFT JOIN users u ON u.user_id = c.owner_user_id
         ORDER BY c.created_at DESC, c.company_id DESC`
      ),
      pool.query(
        `SELECT
           u.user_id,
           u.full_name,
           u.email,
           u.epf_no,
           u.contact_no,
           u.status AS user_status,
           u.created_at,
           c.company_id,
           c.name AS company_name,
           c.code AS company_code,
           c.license_status,
           r.role_name
         FROM users u
         JOIN company c ON c.company_id = u.company_id
         JOIN user_role ur ON ur.user_id = u.user_id
         JOIN roles r ON r.role_id = ur.role_id
         WHERE u.status = 'PENDING' AND r.role_name = 'Admin'
         ORDER BY u.created_at DESC, u.user_id DESC`
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE license_status = 'PENDING_APPROVAL' OR status = 'PENDING') AS pending_companies,
           COUNT(*) FILTER (WHERE license_status = 'APPROVED' AND status = 'ACTIVE') AS approved_companies,
           COUNT(*) FILTER (WHERE license_status = 'REJECTED') AS rejected_companies,
           COUNT(*) FILTER (WHERE license_status = 'SUSPENDED') AS suspended_companies
         FROM company`
      ),
    ]);

    const row = countsRes.rows[0] || {};

    return res.json({
      counts: {
        pendingCompanies: Number(row.pending_companies || 0),
        approvedCompanies: Number(row.approved_companies || 0),
        rejectedCompanies: Number(row.rejected_companies || 0),
        suspendedCompanies: Number(row.suspended_companies || 0),
        pendingAdmins: pendingAdminsRes.rows.length,
      },
      companies: companiesRes.rows,
      pendingAdmins: pendingAdminsRes.rows,
    });
  } catch (err) {
    console.error("getOverview error:", err);
    return res
      .status(500)
      .json({ message: "Failed to load platform overview." });
  }
}

async function approveCompany(req, res) {
  const client = await pool.connect();
  try {
    const companyId = Number(req.params.id);
    if (!Number.isInteger(companyId) || companyId <= 0) {
      client.release();
      return res.status(400).json({ message: "Invalid company ID." });
    }

    await client.query("BEGIN");

    const compRes = await client.query(
      `UPDATE company
       SET status = 'ACTIVE',
           license_status = 'APPROVED',
           rejection_reason = NULL,
           approved_at = NOW(),
           suspended_at = NULL
       WHERE company_id = $1
       RETURNING company_id, name, code, status, license_status`,
      [companyId]
    );

    if (compRes.rows.length === 0) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(404).json({ message: "Company not found." });
    }

    await client.query(
      `UPDATE users
       SET status = 'ACTIVE', rejection_reason = NULL
       WHERE company_id = $1 AND status = 'PENDING'`,
      [companyId]
    );

    await client.query("COMMIT");
    client.release();

    return res.json({
      message: `Company '${compRes.rows[0].name}' approved and activated.`,
      company: compRes.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("approveCompany error:", err);
    return res.status(500).json({ message: "Failed to approve company." });
  }
}

async function rejectCompany(req, res) {
  const client = await pool.connect();
  try {
    const companyId = Number(req.params.id);
    const reason =
      String(req.body?.reason || "").trim() ||
      "Registration not approved by platform administrator.";

    if (!Number.isInteger(companyId) || companyId <= 0) {
      client.release();
      return res.status(400).json({ message: "Invalid company ID." });
    }

    await client.query("BEGIN");

    const compRes = await client.query(
      `UPDATE company
       SET status = 'INACTIVE',
           license_status = 'REJECTED',
           rejection_reason = $2,
           rejected_at = NOW()
       WHERE company_id = $1
       RETURNING company_id, name, code, status, license_status, rejection_reason`,
      [companyId, reason]
    );

    if (compRes.rows.length === 0) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(404).json({ message: "Company not found." });
    }

    await client.query(
      `UPDATE users
       SET status = 'REJECTED', rejection_reason = $2
       WHERE company_id = $1 AND status = 'PENDING'`,
      [companyId, reason]
    );

    await client.query("COMMIT");
    client.release();

    return res.json({
      message: `Company '${compRes.rows[0].name}' has been rejected.`,
      company: compRes.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("rejectCompany error:", err);
    return res.status(500).json({ message: "Failed to reject company." });
  }
}

async function suspendCompany(req, res) {
  try {
    const companyId = Number(req.params.id);
    if (!Number.isInteger(companyId) || companyId <= 0) {
      return res.status(400).json({ message: "Invalid company ID." });
    }

    const compRes = await pool.query(
      `UPDATE company
       SET status = 'INACTIVE',
           license_status = 'SUSPENDED',
           suspended_at = NOW()
       WHERE company_id = $1
       RETURNING company_id, name, code, status, license_status`,
      [companyId]
    );

    if (compRes.rows.length === 0) {
      return res.status(404).json({ message: "Company not found." });
    }

    return res.json({
      message: `Company '${compRes.rows[0].name}' suspended immediately.`,
      company: compRes.rows[0],
    });
  } catch (err) {
    console.error("suspendCompany error:", err);
    return res.status(500).json({ message: "Failed to suspend company." });
  }
}

async function approveAdminUser(req, res) {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const result = await pool.query(
      `UPDATE users
       SET status = 'ACTIVE', rejection_reason = NULL
       WHERE user_id = $1
       RETURNING user_id, full_name, email, status`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.json({
      message: `Admin user '${result.rows[0].full_name}' approved.`,
      user: result.rows[0],
    });
  } catch (err) {
    console.error("approveAdminUser error:", err);
    return res.status(500).json({ message: "Failed to approve admin user." });
  }
}

async function rejectAdminUser(req, res) {
  try {
    const userId = Number(req.params.id);
    const reason =
      String(req.body?.reason || "").trim() ||
      "Admin assignment rejected by platform administrator.";

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const result = await pool.query(
      `UPDATE users
       SET status = 'REJECTED', rejection_reason = $2
       WHERE user_id = $1
       RETURNING user_id, full_name, email, status`,
      [userId, reason]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.json({
      message: `Admin user '${result.rows[0].full_name}' rejected.`,
      user: result.rows[0],
    });
  } catch (err) {
    console.error("rejectAdminUser error:", err);
    return res.status(500).json({ message: "Failed to reject admin user." });
  }
}

module.exports = {
  authenticatePlatformSession,
  requestOtp,
  verifyOtp,
  getOverview,
  approveCompany,
  rejectCompany,
  suspendCompany,
  approveAdminUser,
  rejectAdminUser,
};