const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/auth.middleware");
const {
  listRoles,
  createRole,
  updateRole,
  toggleRoleStatus,
  listActions,
  createAction,
  listRoleAssignments,
  assignActionToRole,
  toggleRoleAssignment,
} = require("../controllers/roles.controller");

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRoles("Admin"));

router.get("/", listRoles);
router.post("/", createRole);
router.put("/:id", updateRole);
router.patch("/:id/status", toggleRoleStatus);
router.get("/actions", listActions);
router.post("/actions", createAction);
router.get("/assignments", listRoleAssignments);
router.post("/assignments", assignActionToRole);
router.patch("/assignments/:id/toggle", toggleRoleAssignment);

module.exports = router;