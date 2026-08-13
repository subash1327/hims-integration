const { loginWithCredentials } = require("../services/hims.service");

async function login(req, res) {
  const { username, password, salt } = req.body || {};
  const result = await loginWithCredentials({ username, password, salt });

  if (!result.success) {
    return res.status(401).json(result);
  }

  return res.json(result);
}

module.exports = { login };
