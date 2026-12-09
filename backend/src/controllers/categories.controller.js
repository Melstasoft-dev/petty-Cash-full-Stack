const pool = require("../config/db");

const NAME_MAX = 120;
const CODE_MAX = 50;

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

function normalizeStatus(raw, fallback = "ACTIVE") {
  const value = String(raw ?? "").trim().toUpperCase();
  return value === "ACTIVE" || value === "INACTIVE" ? value : fallback;
}

function cleanOptional(value, maxLen) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  return maxLen ? text.slice(0, maxLen) : text;
}

async function writeAudit(client, companyId, userId, actionCode, categoryId) {
  const actionRes = await client.query(
    "SELECT action_id FROM actions WHERE action_code = $1 LIMIT 1",
    [actionCode]
  );
  if (actionRes.rows.length > 0) {
    await client.query(
      `INSERT INTO audit_log (company_id, user_id, action_id, entity_type, entity_id)
       VALUES ($1, $2, $3, 'category', $4)`,
      [companyId, userId, actionRes.rows[0].action_id, categoryId]
    );
  }
}

const CATEGORY_SELECT = `
  SELECT
    cat.category_id,
    cat.company_id,
    cat.name,
    cat.cost_element_code,
    cat.description,
    cat.status,
    cat.created_at,
    c.name AS company_name,
    c.code AS company_code
  FROM category cat
  JOIN company c ON c.company_id = cat.company_id
`;

async function listCategories(req, res) {
  const client = await pool.connect();
  try {
    const companyFilterId = req.query.company_id
      ? Number(req.query.company_id)
      : null;

    const managedCompanies = await getManagedCompanies(client, req.user);
    const managedIds = managedCompanies.map((c) => Number(c.company_id));

    if (managedIds.length === 0) {
      return res.json({
        categories: [],
        companies: [],
        counts: { total: 0, active: 0, inactive: 0 },
      });
    }

    const params = [managedIds];
    let whereExtra = "";
    if (companyFilterId && Number.isInteger(companyFilterId) && companyFilterId > 0) {
      params.push(companyFilterId);
      whereExtra = " AND cat.company_id = $2";
    }

    const catRes = await client.query(
      `${CATEGORY_SELECT}
       WHERE cat.company_id = ANY($1::bigint[])${whereExtra}
       ORDER BY c.name ASC, cat.name ASC, cat.category_id ASC`,
      params
    );

    const categories = catRes.rows;
    const counts = {
      total: categories.length,
      active: categories.filter((c) => c.status === "ACTIVE").length,
      inactive: categories.filter((c) => c.status !== "ACTIVE").length,
    };

    return res.json({ categories, companies: managedCompanies, counts });
  } catch (err) {
    console.error("listCategories error:", err);
    return res.status(500).json({ message: "Failed to load categories." });
  } finally {
    client.release();
  }
}

async function getCategory(req, res) {
  const client = await pool.connect();
  try {
    const categoryId = Number(req.params.id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({ message: "Invalid category ID." });
    }

    const result = await client.query(
      `${CATEGORY_SELECT}
       WHERE cat.category_id = $1
         AND (c.owner_user_id = $2 OR c.created_by = $2 OR c.company_id = $3)
       LIMIT 1`,
      [categoryId, req.user.userId, req.user.companyId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Category not found." });
    }

    return res.json({ category: result.rows[0] });
  } catch (err) {
    console.error("getCategory error:", err);
    return res.status(500).json({ message: "Failed to load category." });
  } finally {
    client.release();
  }
}

async function createCategory(req, res) {
  const client = await pool.connect();
  let inTransaction = false;
  try {
    const targetCompanyId = Number(
      req.body?.company_id ?? req.body?.companyId ?? req.user.companyId
    );
    const name = String(req.body?.name || "").trim();
    const costElementCode = cleanOptional(
      req.body?.cost_element_code ?? req.body?.costElementCode,
      CODE_MAX
    );
    const description = cleanOptional(req.body?.description);
    const status = normalizeStatus(req.body?.status);

    if (!Number.isInteger(targetCompanyId) || targetCompanyId <= 0 || !name) {
      return res
        .status(400)
        .json({ message: "Company and category name are required." });
    }

    if (name.length > NAME_MAX) {
      return res.status(400).json({
        message: `Category name must be ${NAME_MAX} characters or fewer.`,
      });
    }

    await client.query("BEGIN");
    inTransaction = true;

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
      inTransaction = false;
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
      inTransaction = false;
      return res.status(400).json({
        message: `Cannot add categories to '${comp.name}' while its status is ${comp.license_status}.`,
      });
    }

    const dupRes = await client.query(
      `SELECT category_id
       FROM category
       WHERE company_id = $1 AND LOWER(name) = LOWER($2)
       LIMIT 1`,
      [targetCompanyId, name]
    );
    if (dupRes.rows.length > 0) {
      await client.query("ROLLBACK");
      inTransaction = false;
      return res.status(409).json({
        message: `Category '${name}' already exists in ${comp.name}.`,
      });
    }

    const insertRes = await client.query(
      `INSERT INTO category (company_id, name, cost_element_code, description, status, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING category_id, company_id, name, cost_element_code, description, status, created_at`,
      [targetCompanyId, name, costElementCode, description, status, req.user.userId]
    );

    await writeAudit(
      client,
      targetCompanyId,
      req.user.userId,
      "CATEGORY_CREATE",
      insertRes.rows[0].category_id
    );

    await client.query("COMMIT");
    inTransaction = false;

    return res.status(201).json({
      message: "Category created successfully.",
      category: {
        ...insertRes.rows[0],
        company_name: comp.name,
        company_code: comp.code,
      },
    });
  } catch (err) {
    if (inTransaction) await client.query("ROLLBACK");
    console.error("createCategory error:", err);
    return res.status(500).json({ message: "Failed to create category." });
  } finally {
    client.release();
  }
}

async function updateCategory(req, res) {
  const client = await pool.connect();
  let inTransaction = false;
  try {
    const categoryId = Number(req.params.id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({ message: "Invalid category ID." });
    }

    const existingRes = await client.query(
  `SELECT cat.category_id, cat.company_id, cat.name, cat.cost_element_code,
          cat.description, cat.status, c.name AS company_name, c.code AS company_code
   FROM category cat
   JOIN company c ON c.company_id = cat.company_id
   WHERE cat.category_id = $1
     AND (c.owner_user_id = $2 OR c.created_by = $2 OR c.company_id = $3)
   LIMIT 1`,
  [categoryId, req.user.userId, req.user.companyId]
);

    if (existingRes.rows.length === 0) {
      return res.status(404).json({ message: "Category not found." });
    }

    const current = existingRes.rows[0];

    const nextName = String(req.body?.name ?? current.name).trim();
    const nextCode =
      req.body?.cost_element_code !== undefined ||
      req.body?.costElementCode !== undefined
        ? cleanOptional(
            req.body?.cost_element_code ?? req.body?.costElementCode,
            CODE_MAX
          )
        : current.cost_element_code;
    const nextDescription =
      req.body?.description !== undefined
        ? cleanOptional(req.body.description)
        : current.description;
    const nextStatus = req.body?.status
      ? normalizeStatus(req.body.status, current.status)
      : current.status;

    if (!nextName) {
      return res.status(400).json({ message: "Category name is required." });
    }
    if (nextName.length > NAME_MAX) {
      return res.status(400).json({
        message: `Category name must be ${NAME_MAX} characters or fewer.`,
      });
    }

    const dupRes = await client.query(
      `SELECT category_id
       FROM category
       WHERE company_id = $1 AND LOWER(name) = LOWER($2) AND category_id <> $3
       LIMIT 1`,
      [current.company_id, nextName, categoryId]
    );
    if (dupRes.rows.length > 0) {
      return res.status(409).json({
        message: `Category '${nextName}' already exists in this company.`,
      });
    }

    await client.query("BEGIN");
    inTransaction = true;

    const updatedRes = await client.query(
      `UPDATE category
       SET name = $1, cost_element_code = $2, description = $3, status = $4
       WHERE category_id = $5
       RETURNING category_id, company_id, name, cost_element_code, description, status, created_at`,
      [nextName, nextCode, nextDescription, nextStatus, categoryId]
    );

    await writeAudit(
      client,
      current.company_id,
      req.user.userId,
      "CATEGORY_UPDATE",
      categoryId
    );

    await client.query("COMMIT");
    inTransaction = false;

   return res.json({
  message: "Category updated successfully.",
  category: {
    ...updatedRes.rows[0],
    company_name: current.company_name,
    company_code: current.company_code,
  },
});
  } catch (err) {
    if (inTransaction) await client.query("ROLLBACK");
    console.error("updateCategory error:", err);
    return res.status(500).json({ message: "Failed to update category." });
  } finally {
    client.release();
  }
}

module.exports = {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
};