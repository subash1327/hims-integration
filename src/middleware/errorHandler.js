function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || err.response?.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || "Internal server error",
    ...(err.upstream ? { upstream: err.upstream } : {}),
  });
}

module.exports = { errorHandler };
