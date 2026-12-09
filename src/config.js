function int(env, name, fallback, { min, max }) {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(
      `${name} must be an integer between ${min} and ${max}, got "${raw}"`,
    );
  }
  return value;
}

function url(env, name, fallback) {
  const raw = env[name] || fallback;
  try {
    return new URL(raw).toString().replace(/\/$/, '');
  } catch {
    throw new Error(`${name} must be an absolute URL, got "${raw}"`);
  }
}

/** Reads and validates the configuration from environment variables (see `.env.example`). */
export function loadConfig(env = process.env) {
  const apiVersion = env.INSTAGRAM_API_VERSION || 'v27.0';
  if (!/^v\d{1,3}\.\d$/.test(apiVersion)) {
    throw new Error(
      `INSTAGRAM_API_VERSION must look like "v27.0", got "${apiVersion}"`,
    );
  }
  return {
    nodeEnv: env.NODE_ENV || 'development',
    port: int(env, 'PORT', 5000, { min: 0, max: 65535 }),
    instagramUrl: url(env, 'INSTAGRAM_API_URL', 'https://graph.instagram.com'),
    instagramVersion: apiVersion,
    instagramTimeoutMs: int(env, 'INSTAGRAM_TIMEOUT_MS', 5000, {
      min: 100,
      max: 60000,
    }),
    corsOrigins: (env.CORS_ORIGINS ?? 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    rateLimitPerMinute: int(env, 'RATE_LIMIT_PER_MINUTE', 60, {
      min: 0,
      max: 100000,
    }),
  };
}
