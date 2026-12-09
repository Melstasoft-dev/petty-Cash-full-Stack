const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/auth.middleware");
const { listPayments, createPayment } = require("../controllers/payments.controller");

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRoles("Admin"));

router.get("/", listPayments);
router.post("/", createPayment);

module.exports = router;