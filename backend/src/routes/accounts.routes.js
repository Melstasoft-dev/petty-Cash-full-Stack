const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/auth.middleware");
const {
  listAccounts,
  createAccount,
  topUpAccount,
} = require("../controllers/accounts.controller");

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRoles("Admin"));

router.get("/", listAccounts);
router.post("/", createAccount);
router.patch("/:id/topup", topUpAccount);

module.exports = router;