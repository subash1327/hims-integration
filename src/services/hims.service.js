const axios = require("axios");
const crypto = require("crypto");
const { config } = require("../config");
const { PATIENT_FIELDS } = require("../utils/patient");

const TOKEN_SKEW_MS = 30_000;

let cachedToken = null;
let cachedExpiresAtMs = 0;

function parseExpiresAt(expiresAt) {
  if (!expiresAt) return Date.now() + 50 * 60 * 1000;
  if (typeof expiresAt === "number") {
    return expiresAt < 1e12 ? expiresAt * 1000 : expiresAt;
  }
  const parsed = Date.parse(expiresAt);
  return Number.isNaN(parsed) ? Date.now() + 50 * 60 * 1000 : parsed;
}

function mockLogin() {
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const token = Buffer.from(
    JSON.stringify({
      sub: config.hims.username,
      exp: expiresAt,
      nonce: crypto.randomBytes(8).toString("hex"),
    })
  ).toString("base64url");

  return {
    success: true,
    token,
    expiresAt,
    message: "Login successful (mock)",
  };
}

function mockSavePatient(patient) {
  const himsId = `HIMS${Date.now().toString().slice(-10)}`;
  return {
    success: true,
    data: {
      himsId,
      crNo: himsId,
      patient,
    },
    message: "HIMS ID Generated successfully",
  };
}

async function loginWithCredentials({ username, password, salt } = {}) {
  if (config.mode === "mock") {
    return mockLogin();
  }

  try {
    const response = await axios.post(
      `${config.hims.baseUrl}/api/auth/login`,
      {
        username: username || config.hims.username,
        password: password || config.hims.password,
        salt: salt || config.hims.salt,
      },
      {
        headers: { "Content-Type": "application/json" },
        timeout: 20_000,
      }
    );

    const token = response.data?.token;
    if (!token) {
      return {
        success: false,
        message: response.data?.message || "Login failed. Token missing in response.",
      };
    }

    return {
      success: true,
      token,
      expiresAt: response.data.expiresAt,
      message: response.data.message || "Login successful",
    };
  } catch (err) {
    return {
      success: false,
      message:
        err.response?.data?.message ||
        "Login failed. Please check your credentials and try again.",
      status: err.response?.status,
    };
  }
}

async function getToken() {
  if (cachedToken && Date.now() < cachedExpiresAtMs - TOKEN_SKEW_MS) {
    return { success: true, token: cachedToken, expiresAt: new Date(cachedExpiresAtMs).toISOString() };
  }

  const result = await loginWithCredentials();
  if (!result.success) return result;

  cachedToken = result.token;
  cachedExpiresAtMs = parseExpiresAt(result.expiresAt);
  return result;
}

function toFormBody(patient) {
  const params = new URLSearchParams();
  for (const field of PATIENT_FIELDS) {
    params.append(field, patient[field] ?? "");
  }
  return params.toString();
}

async function savePatientDetails(patient, tokenOverride) {
  if (config.mode === "mock") {
    return mockSavePatient(patient);
  }

  const tokenResult = tokenOverride
    ? { success: true, token: tokenOverride }
    : await getToken();

  if (!tokenResult.success) {
    return {
      success: false,
      message: tokenResult.message || "Login failed. Please check your credentials and try again.",
    };
  }

  try {
    const response = await axios.post(
      `${config.hims.baseUrl}/registrationServices/savePatientDetails`,
      toFormBody(patient),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "X-API-KEY": config.hims.registrationApiKey,
          Authorization: `Bearer ${tokenResult.token}`,
        },
        timeout: 30_000,
      }
    );

    return {
      success: true,
      data: response.data,
      message: "HIMS ID Generated successfully",
    };
  } catch (err) {
    cachedToken = null;
    cachedExpiresAtMs = 0;

    const status = err.response?.status;
    if (status === 401 && !tokenOverride) {
      const retryLogin = await loginWithCredentials();
      if (retryLogin.success) {
        cachedToken = retryLogin.token;
        cachedExpiresAtMs = parseExpiresAt(retryLogin.expiresAt);
        return savePatientDetails(patient, retryLogin.token);
      }
    }

    const error = new Error(
      err.response?.data?.message || err.message || "Patient registration failed"
    );
    error.status = status || 502;
    error.upstream = err.response?.data;
    throw error;
  }
}

function clearTokenCache() {
  cachedToken = null;
  cachedExpiresAtMs = 0;
}

function toRequestData(body, contentType) {
  if (body == null) return undefined;

  const isForm =
    typeof contentType === "string" &&
    contentType.includes("application/x-www-form-urlencoded");

  if (isForm && typeof body === "object" && !(body instanceof URLSearchParams)) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(body)) {
      params.append(key, value ?? "");
    }
    return params.toString();
  }

  return body;
}

async function tnhimsApiCall(requestJson) {
  try {
    const url = requestJson.url;

    if (!url) {
      return {
        success: false,
        data: null,
        message: "URL is required",
      };
    }

    const contentType = requestJson.contentType || "application/json";
    const headers = {
      "Content-Type": contentType,
      "X-API-KEY": requestJson.apiKey || "REGISTRATION-KEY-2025",
    };

    if (requestJson.token) {
      const tokenResult = await getToken();
      if (!tokenResult.success) {
        return {
          success: false,
          data: tokenResult.message,
          message: "API call failed",
        };
      }
      headers["Authorization"] = `Bearer ${tokenResult.token}`;
    }

    const axiosConfig = { headers };
    const payload = toRequestData(requestJson.body, contentType);

    if (payload != null) {
      axiosConfig.data = payload;
    }

    const response = await axios({
      method: requestJson.method || "POST",
      url,
      ...axiosConfig,
    });

    return {
      success: true,
      data: response.data,
      message: "API call successful",
    };
  } catch (error) {
    return {
      success: false,
      data: error.response?.data || error.message,
      message: "API call failed",
    };
  }
}

module.exports = {
  loginWithCredentials,
  getToken,
  savePatientDetails,
  clearTokenCache,
  tnhimsApiCall,
};
