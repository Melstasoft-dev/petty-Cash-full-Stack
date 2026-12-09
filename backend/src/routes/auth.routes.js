const express = require("express");
const {
  getRegisterDepartments,
  register,
  login,
  getCurrentUser,
} = require("../controllers/auth.controller");
const { authenticateToken } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/departments", getRegisterDepartments);
router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticateToken, getCurrentUser);

module.exports = router;