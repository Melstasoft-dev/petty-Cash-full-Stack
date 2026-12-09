const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const JWT_SECRET =
  process.env.JWT_SECRET || "change_this_to_a_strong_secret_key";

const STRONG_PASSWORD_REGEX =
  /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

async function loadUserRolesAndPermissions(userId, queryable = pool) {
  const rolesRes = await queryable.query(
    `SELECT r.role_id, r.role_name
     FROM user_role ur
     JOIN roles r ON r.role_id = ur.role_id
     WHERE ur.user_id = $1 AND r.status = 'ACTIVE'
     ORDER BY r.role_id ASC`,
    [userId]
  );

  const permsRes = await queryable.query(
    `SELECT DISTINCT a.action_code
     FROM user_role ur
     JOIN roles r ON r.role_id = ur.role_id
     JOIN role_action ra ON ra.role_id = r.role_id
     JOIN actions a ON a.action_id = ra.action_id
     WHERE ur.user_id = $1 AND r.status = 'ACTIVE' AND a.is_active = TRUE
     ORDER BY a.action_code ASC`,
    [userId]
  );

  return {
    roles: rolesRes.rows.map((r) => r.role_name),
    permissions: permsRes.rows.map((p) => p.action_code),
  };
}

async function getRegisterDepartments(req, res) {
  try {
    const companyCode = String(req.query.company_code || "")
      .trim()
      .toUpperCase();

    const queryText = companyCode
      ? `SELECT d.department_id, d.code, d.company_id, c.name AS company_name, c.code AS company_code
         FROM department d
         JOIN company c ON c.company_id = d.company_id
         WHERE d.status = 'ACTIVE' AND c.status = 'ACTIVE' AND c.license_status = 'APPROVED' AND UPPER(c.code) = $1
         ORDER BY d.code ASC`
      : `SELECT d.department_id, d.code, d.company_id, c.name AS company_name, c.code AS company_code
         FROM department d
         JOIN company c ON c.company_id = d.company_id
         WHERE d.status = 'ACTIVE' AND c.status = 'ACTIVE' AND c.license_status = 'APPROVED'
         ORDER BY c.code ASC, d.code ASC`;

    const result = await pool.query(
      queryText,
      companyCode ? [companyCode] : []
    );

    return res.json({ departments: result.rows });
  } catch (err) {
    console.error("Get register departments error:", err);
    return res.status(500).json({ message: "Failed to load departments." });
  }
}

async function register(req, res) {
  const client = await pool.connect();

  try {
    const {
      company_name,
      companyName,
      company_code,
      companyCode,
      department_code,
      departmentCode,
      full_name,
      fullName,
      email,
      password,
      confirm_password,
      confirmPassword,
      epf_no,
      epfNo,
      contact_no,
      contactNo,
    } = req.body || {};

    const resolvedCompanyName = String(company_name ?? companyName ?? "").trim();
    const resolvedCompanyCode = String(company_code ?? companyCode ?? "")
      .trim()
      .toUpperCase();
    const resolvedDepartmentCode =
      String(department_code ?? departmentCode ?? "HQ")
        .trim()
        .toUpperCase() || "HQ";

    const resolvedName = String(full_name ?? fullName ?? "").trim();
    const resolvedEmail = String(email ?? "").trim().toLowerCase();
    const resolvedPassword = String(password ?? "");
    const resolvedConfirmPassword =
      confirm_password !== undefined || confirmPassword !== undefined
        ? String(confirm_password ?? confirmPassword ?? "")
        : null;
    const resolvedEpf = String(epf_no ?? epfNo ?? "").trim() || null;
    const resolvedContact =
      String(contact_no ?? contactNo ?? "").trim() || null;

    if (
      !resolvedCompanyName ||
      !resolvedCompanyCode ||
      !resolvedName ||
      !resolvedEmail ||
      !resolvedPassword
    ) {
      client.release();
      return res.status(400).json({
        message:
          "Company name, company code, full name, email, and password are required.",
      });
    }

    if (
      resolvedConfirmPassword !== null &&
      resolvedPassword !== resolvedConfirmPassword
    ) {
      client.release();
      return res.status(400).json({
        message: "Password and confirm password do not match.",
      });
    }

    if (!STRONG_PASSWORD_REGEX.test(resolvedPassword)) {
      client.release();
      return res.status(400).json({
        message:
          "Password must be at least 8 characters with a mix of letters, numbers, and symbols.",
      });
    }

    await client.query("BEGIN");

    const existingUser = await client.query(
      "SELECT user_id FROM users WHERE LOWER(email) = $1 LIMIT 1",
      [resolvedEmail]
    );
    if (existingUser.rows.length > 0) {
      await client.query("ROLLBACK");
      client.release();
      return res
        .status(409)
        .json({ message: "An account with this email already exists." });
    }

    const existingCompany = await client.query(
      "SELECT company_id FROM company WHERE UPPER(code) = $1 LIMIT 1",
      [resolvedCompanyCode]
    );
    if (existingCompany.rows.length > 0) {
      await client.query("ROLLBACK");
      client.release();
      return res.status(409).json({
        message: `Company code '${resolvedCompanyCode}' is already in use.`,
      });
    }

    // 1. Create Company in PENDING / PENDING_APPROVAL state
    const companyInsert = await client.query(
      `INSERT INTO company (name, code, status, license_status)
       VALUES ($1, $2, 'PENDING', 'PENDING_APPROVAL')
       RETURNING company_id, name, code, status, license_status, created_at`,
      [resolvedCompanyName, resolvedCompanyCode]
    );
    const newCompany = companyInsert.rows[0];

    // 2. Create initial Department/Unit
    const deptInsert = await client.query(
      `INSERT INTO department (company_id, code, status)
       VALUES ($1, $2, 'ACTIVE')
       RETURNING department_id, company_id, code, status`,
      [newCompany.company_id, resolvedDepartmentCode]
    );
    const newDepartment = deptInsert.rows[0];

    // 3. Create System Administrator in PENDING state
    const passwordHash = await bcrypt.hash(resolvedPassword, 10);

    const userInsert = await client.query(
      `INSERT INTO users (
         company_id, department_id, epf_no, contact_no, full_name, email, password, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING')
       RETURNING user_id, company_id, department_id, epf_no, contact_no, full_name, email, status, created_at`,
      [
        newCompany.company_id,
        newDepartment.department_id,
        resolvedEpf,
        resolvedContact,
        resolvedName,
        resolvedEmail,
        passwordHash,
      ]
    );
    const newUser = userInsert.rows[0];

    // 4. Link owner_user_id and created_by
    await client.query(
      `UPDATE company
       SET created_by = $1, owner_user_id = $1
       WHERE company_id = $2`,
      [newUser.user_id, newCompany.company_id]
    );

    await client.query(
      `UPDATE department
       SET created_by = $1
       WHERE department_id = $2`,
      [newUser.user_id, newDepartment.department_id]
    );

    // 5. Assign Admin role
    let roleQuery = await client.query(
      "SELECT role_id FROM roles WHERE role_name = 'Admin' AND status = 'ACTIVE' LIMIT 1"
    );
    if (roleQuery.rows.length === 0) {
      roleQuery = await client.query(
        `INSERT INTO roles (role_name, description, status)
         VALUES ('Admin', 'Company and system administrator', 'ACTIVE')
         RETURNING role_id`
      );
    }

    await client.query(
      `INSERT INTO user_role (user_id, role_id, assigned_by)
       VALUES ($1, $2, $1)
       ON CONFLICT (user_id, role_id) DO NOTHING`,
      [newUser.user_id, roleQuery.rows[0].role_id]
    );

    // 6. Log registration request in audit_log
    const actionsRes = await client.query(
      "SELECT action_id, action_code FROM actions WHERE action_code IN ('COMPANY_CREATE', 'USER_REGISTER')"
    );
    for (const act of actionsRes.rows) {
      const entityType =
        act.action_code === "COMPANY_CREATE" ? "company" : "users";
      const entityId =
        act.action_code === "COMPANY_CREATE"
          ? newCompany.company_id
          : newUser.user_id;

      await client.query(
        `INSERT INTO audit_log (company_id, user_id, action_id, entity_type, entity_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [newCompany.company_id, newUser.user_id, act.action_id, entityType, entityId]
      );
    }

    await client.query("COMMIT");
    client.release();

    // Do NOT return a JWT token yet — account requires platform approval first
    return res.status(201).json({
      pendingApproval: true,
      message:
        "Registration submitted. Your company and administrator account are pending platform approval before you can sign in.",
      company: {
        companyId: newCompany.company_id,
        name: newCompany.name,
        code: newCompany.code,
        status: newCompany.status,
        licenseStatus: newCompany.license_status,
      },
      user: {
        userId: newUser.user_id,
        fullName: newUser.full_name,
        email: newUser.email,
        status: newUser.status,
      },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    client.release();
    console.error("Register error:", err);
    return res
      .status(500)
      .json({ message: "Server error during company registration." });
  }
}

async function login(req, res) {
  try {
    const email = String(req.body?.email || "")
      .trim()
      .toLowerCase();
    const password = String(req.body?.password || "");

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required." });
    }

    const userRes = await pool.query(
      `SELECT u.user_id, u.company_id, u.department_id, u.epf_no, u.contact_no,
              u.full_name, u.email, u.password, u.status AS user_status,
              u.rejection_reason AS user_rejection_reason,
              c.name AS company_name, c.code AS company_code,
              c.status AS company_status, c.license_status,
              c.rejection_reason AS company_rejection_reason,
              d.code AS department_code
       FROM users u
       JOIN company c ON c.company_id = u.company_id
       LEFT JOIN department d ON d.department_id = u.department_id
       WHERE LOWER(u.email) = $1
       LIMIT 1`,
      [email]
    );

    if (userRes.rows.length === 0) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = userRes.rows[0];
    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const uStatus = String(user.user_status || "").toUpperCase();
    const cStatus = String(user.company_status || "").toUpperCase();
    const lStatus = String(user.license_status || "APPROVED").toUpperCase();

    if (lStatus === "REJECTED" || cStatus === "REJECTED" || uStatus === "REJECTED") {
      const reason =
        user.company_rejection_reason || user.user_rejection_reason;
      return res.status(403).json({
        message: reason
          ? `Your registration was declined: ${reason}`
          : "Your company or administrator registration was declined by the platform owner.",
      });
    }

    if (
      uStatus === "PENDING" ||
      cStatus === "PENDING" ||
      lStatus === "PENDING_APPROVAL"
    ) {
      return res.status(403).json({
        message:
          "Your company and administrator account are pending platform approval. Please wait until your access is activated.",
      });
    }

    if (lStatus === "SUSPENDED") {
      return res.status(403).json({
        message:
          "Your company account has been suspended. Please contact the system provider.",
      });
    }

    if (uStatus !== "ACTIVE" || cStatus !== "ACTIVE" || lStatus !== "APPROVED") {
      return res.status(403).json({
        message: "Your account is inactive. Please contact your administrator.",
      });
    }

    const { roles, permissions } = await loadUserRolesAndPermissions(
      user.user_id
    );

    const token = jwt.sign(
      {
        userId: user.user_id,
        companyId: user.company_id,
        departmentId: user.department_id,
        email: user.email,
        roles,
      },
      JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({
      message: "Login successful.",
      token,
      user: {
        userId: user.user_id,
        companyId: user.company_id,
        companyName: user.company_name,
        companyCode: user.company_code,
        departmentId: user.department_id,
        departmentCode: user.department_code,
        epfNo: user.epf_no,
        contactNo: user.contact_no,
        fullName: user.full_name,
        email: user.email,
        roles,
        permissions,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Server error during login." });
  }
}

async function getCurrentUser(req, res) {
  try {
    const userRes = await pool.query(
      `SELECT u.user_id, u.company_id, u.department_id, u.epf_no, u.contact_no,
              u.full_name, u.email, u.status,
              c.name AS company_name, c.code AS company_code,
              d.code AS department_code
       FROM users u
       JOIN company c ON c.company_id = u.company_id
       LEFT JOIN department d ON d.department_id = u.department_id
       WHERE u.user_id = $1
       LIMIT 1`,
      [req.user.userId]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    const u = userRes.rows[0];
    const { roles, permissions } = await loadUserRolesAndPermissions(u.user_id);

    return res.json({
      user: {
        userId: u.user_id,
        companyId: u.company_id,
        companyName: u.company_name,
        companyCode: u.company_code,
        departmentId: u.department_id,
        departmentCode: u.department_code,
        epfNo: u.epf_no,
        contactNo: u.contact_no,
        fullName: u.full_name,
        email: u.email,
        roles,
        permissions,
      },
    });
  } catch (err) {
    console.error("getCurrentUser error:", err);
    return res.status(500).json({ message: "Failed to load current user." });
  }
}

module.exports = {
  getRegisterDepartments,
  register,
  login,
  getCurrentUser,
};