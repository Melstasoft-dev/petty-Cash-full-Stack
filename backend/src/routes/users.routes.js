const express = require("express");
const {
  getUsersMeta,
  listUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
} = require("../controllers/users.controller");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/auth.middleware");

const router = express.Router();

router.use(authenticateToken, authorizeRoles("Admin"));

router.get("/meta", getUsersMeta);
router.get("/", listUsers);
router.get("/:id", getUserById);
router.post("/", createUser);
router.put("/:id", updateUser);
router.patch("/:id/status", updateUserStatus);

module.exports = router;