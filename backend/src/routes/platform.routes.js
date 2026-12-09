const express = require("express");
const {
  authenticatePlatformSession,
  requestOtp,
  verifyOtp,
  getOverview,
  approveCompany,
  rejectCompany,
  suspendCompany,
  approveAdminUser,
  rejectAdminUser,
} = require("../controllers/platform.controller");

const router = express.Router();

router.post("/request-otp", requestOtp);
router.post("/verify-otp", verifyOtp);

router.get("/overview", authenticatePlatformSession, getOverview);
router.post("/companies/:id/approve", authenticatePlatformSession, approveCompany);
router.post("/companies/:id/reject", authenticatePlatformSession, rejectCompany);
router.post("/companies/:id/suspend", authenticatePlatformSession, suspendCompany);
router.post("/users/:id/approve", authenticatePlatformSession, approveAdminUser);
router.post("/users/:id/reject", authenticatePlatformSession, rejectAdminUser);

module.exports = router;