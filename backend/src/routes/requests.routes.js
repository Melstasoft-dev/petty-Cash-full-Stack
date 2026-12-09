const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/auth.middleware");
const {
  listRequests,
  getRequestById,
  createRequest,
  decideRequest,
} = require("../controllers/requests.controller");

const router = express.Router();

router.use(authenticateToken);

router.get(
  "/",
  authorizeRoles("Admin", "Company User", "Supervisor", "Approver"),
  listRequests
);
router.get(
  "/:id",
  authorizeRoles("Admin", "Company User", "Supervisor", "Approver"),
  getRequestById
);
router.post(
  "/",
  authorizeRoles("Admin", "Company User", "Supervisor"),
  createRequest
);
router.post(
  "/:id/decision",
  authorizeRoles("Admin", "Supervisor", "Approver"),
  decideRequest
);

module.exports = router;