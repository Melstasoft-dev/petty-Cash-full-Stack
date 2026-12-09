const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const authRoutes = require("./routes/auth.routes");
const usersRoutes = require("./routes/users.routes");
const platformRoutes = require("./routes/platform.routes");
const companiesRoutes = require("./routes/companies.routes");
const departmentsRoutes = require("./routes/departments.routes");
const rolesRoutes = require("./routes/roles.routes");
const categoriesRoutes = require("./routes/categories.routes");
const accountsRoutes = require("./routes/accounts.routes");
const requestsRoutes = require("./routes/requests.routes");
const paymentsRoutes = require("./routes/payments.routes");


const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());

app.get("/api/health", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS server_time");
    res.json({
      status: "ok",
      database: "connected",
      serverTime: result.rows[0].server_time,
    });
  } catch (err) {
    console.error("Health check DB error:", err);
    res.status(500).json({ status: "error", database: "disconnected" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/platform", platformRoutes);
app.use("/api/companies", companiesRoutes);
app.use("/api/departments", departmentsRoutes);
app.use("/api/roles", rolesRoutes);
app.use("/api/actions", rolesRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/accounts", accountsRoutes);
app.use("/api/requests", requestsRoutes);
app.use("/api/payments", paymentsRoutes);

module.exports = app;