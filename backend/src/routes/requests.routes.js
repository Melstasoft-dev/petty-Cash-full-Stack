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

router.get("/", authorizeRoles("Admin", "Company User"), listRequests);
router.get("/:id", authorizeRoles("Admin", "Company User"), getRequestById);
router.post("/", authorizeRoles("Admin", "Company User"), createRequest);
router.post("/:id/decision", authorizeRoles("Admin"), decideRequest);

module.exports = router;