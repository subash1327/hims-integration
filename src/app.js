const express = require("express");
const cors = require("cors");
const { config } = require("./config");
const { login } = require("./controllers/auth.controller");
const { callHims } = require("./controllers/hims.controller");
const { savePatient } = require("./controllers/registration.controller");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    service: "hims-integration",
    mode: config.mode,
  });
});

app.post("/api/auth/login", login);
app.post("/HisServicesMobileApp/api/auth/login", login);

app.post("/api/hims/call", callHims);

app.post("/api/patients/register", savePatient);
app.post("/registrationServices/savePatientDetails", savePatient);
app.post(
  "/HisServicesMobileApp/registrationServices/savePatientDetails",
  savePatient
);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use(errorHandler);

module.exports = { app };
