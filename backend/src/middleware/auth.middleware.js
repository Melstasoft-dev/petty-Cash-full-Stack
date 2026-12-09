const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const JWT_SECRET =
  process.env.JWT_SECRET || "change_this_to_a_strong_secret_key";

async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (!token) {
    return res
      .status(401)
      .json({ message: "Authentication token is required." });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    // Live check against DB so suspended/rejected companies or users lose access immediately
    const statusRes = await pool.query(
      `SELECT u.status AS user_status,
              c.status AS company_status,
              c.license_status
       FROM users u
       JOIN company c ON c.company_id = u.company_id
       WHERE u.user_id = $1
       LIMIT 1`,
      [decoded.userId]
    );

    if (statusRes.rows.length === 0) {
      return res.status(401).json({ message: "Account no longer exists." });
    }

    const { user_status, company_status, license_status } = statusRes.rows[0];
    const uStat = String(user_status || "").toUpperCase();
    const cStat = String(company_status || "").toUpperCase();
    const lStat = String(license_status || "APPROVED").toUpperCase();

    if (
      uStat === "PENDING" ||
      cStat === "PENDING" ||
      lStat === "PENDING_APPROVAL"
    ) {
      return res.status(403).json({
        message:
          "Your company or administrator account is pending platform approval.",
      });
    }

    if (uStat !== "ACTIVE" || cStat !== "ACTIVE" || lStat !== "APPROVED") {
      return res.status(403).json({
        message:
          "Access is inactive, rejected, or suspended. Contact the platform administrator.",
      });
    }

    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    const userRoles = Array.isArray(req.user?.roles) ? req.user.roles : [];
    const hasAccess = userRoles.some((r) => allowedRoles.includes(r));

    if (!hasAccess) {
      return res
        .status(403)
        .json({ message: "Access denied. Insufficient permissions." });
    }
    return next();
  };
}

module.exports = { authenticateToken, authorizeRoles };