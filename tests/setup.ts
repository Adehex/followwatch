// Test-only environment values so modules that read process.env at import
// time (session signing key, token encryption key) don't throw during tests.
process.env.SESSION_SECRET = "test-session-secret-do-not-use-in-production";
process.env.TOKEN_ENCRYPTION_KEY = "test-token-encryption-key-do-not-use";
process.env.X_PROVIDER = "mock";
