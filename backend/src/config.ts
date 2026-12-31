export const config = {
  port: Number(process.env.PORT || 8081),
  jwtSecret: process.env.JWT_SECRET || "kaswarga-dev-jwt-secret-change-in-prod",
  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  databaseUrl: process.env.DATABASE_URL || "",
  bmkgCacheTtlMs: 30 * 60 * 1000, // 30 minutes
  maxReceiptBytes: 1024 * 1024, // 1 MB
};
