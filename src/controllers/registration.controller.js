const { savePatientDetails } = require("../services/hims.service");
const { normalizePatient, validatePatient } = require("../utils/patient");

function bearerToken(req) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
}

async function savePatient(req, res, next) {
  try {
    const patient = normalizePatient(req.body);
    const missing = validatePatient(patient);

    if (missing.length) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(", ")}`,
        missing,
      });
    }

    const result = await savePatientDetails(patient, bearerToken(req));
    if (!result.success) {
      return res.status(401).json(result);
    }

    return res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { savePatient };
