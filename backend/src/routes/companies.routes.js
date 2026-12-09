const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/auth.middleware");
const {
  listCompanies,
  createCompany,
  updateCompany,
} = require("../controllers/companies.controller");

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRoles("Admin"));

router.get("/", listCompanies);
router.post("/", createCompany);
router.put("/:id", updateCompany);

module.exports = router;