export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = error.status || (error.name === "ValidationError" || error.name === "CastError" ? 400 :
    error.code === 11000 ? 409 : error.code === "LIMIT_FILE_SIZE" ? 413 :
      error.name === "MulterError" ? 400 : 500);
  if (status >= 500) console.error(error);
  res.status(status).json({
    message: status >= 500 && process.env.NODE_ENV === "production"
      ? "An unexpected server error occurred"
      : error.message,
    ...(error.name === "ValidationError" && { details: Object.values(error.errors).map(({ message }) => message) })
  });
}
