const { tnhimsApiCall } = require("../services/hims.service");

async function callHims(req, res) {
  const result = await tnhimsApiCall(req.body || {});

  if (!result.success && result.message === "URL is required in body") {
    return res.status(400).json(result);
  }

  if (!result.success) {
    return res.status(502).json(result);
  }

  return res.json(result);
}

module.exports = { callHims };
