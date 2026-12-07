export function createOriginGuard(allowedOrigins) {
  return function originGuard(req, res, next) {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      const origin = req.get("origin");
      if (origin && !allowedOrigins.includes(origin)) {
        return res.status(403).json({ message: "Request origin is not allowed" });
      }
    }
    next();
  };
}
