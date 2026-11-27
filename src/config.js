require("dotenv").config();

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === "") {
    throw new Error(`Missing required env: ${name}`);
  }
  return value;
}

const config = {
  port: Number(process.env.PORT || 3000),
  mode: (process.env.HIMS_MODE || "proxy").toLowerCase(),
  hims: {
    baseUrl: required(
      "HIMS_BASE_URL",
      "https://tnhmis.prd.dcservices.in/HisServicesMobileApp"
    ).replace(/\/$/, ""),
    username: required("HIMS_USERNAME"),
    password: required("HIMS_PASSWORD"),
    salt: required("HIMS_SALT"),
    registrationApiKey: required("HIMS_REGISTRATION_API_KEY"),
  },
  mockJwtSecret: process.env.MOCK_JWT_SECRET || "change-me",
};

if (!["proxy", "mock"].includes(config.mode)) {
  throw new Error(`HIMS_MODE must be "proxy" or "mock", got "${config.mode}"`);
}

module.exports = { config };
