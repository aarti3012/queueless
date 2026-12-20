export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error.";

  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path || "identifier"} format.`;
  }

  if (err.name === "ValidationError") {
    statusCode = 400;
    const details = Object.values(err.errors || {})
      .map((e) => e.message)
      .filter(Boolean);
    message = (details.join(" ") || "Validation failed.").slice(0, 500);
  }

  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0];
    message = field
      ? `A record with that ${field} already exists.`
      : "Duplicate record already exists.";
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    statusCode = 400;
    message = "Malformed JSON request body.";
  }

  if (statusCode >= 500) {
    console.error("[Server Error]", err);
    message = "Internal server error.";
  }

  return res.status(statusCode).json({ error: message });
}
