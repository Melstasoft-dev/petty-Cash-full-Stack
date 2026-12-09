const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/auth.middleware");
const {
  listDepartments,
  createDepartment,
  updateDepartment,
} = require("../controllers/departments.controller");

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRoles("Admin"));

router.get("/", listDepartments);
router.post("/", createDepartment);
router.put("/:id", updateDepartment);

module.exports = router;