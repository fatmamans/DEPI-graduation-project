/** Build a strict CORS allowlist from CLIENT_URL (comma-separated origins). */
export function getAllowedOrigins(env = process.env) {
  const configured = String(env.CLIENT_URL || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  const defaults = env.NODE_ENV === 'production' ? [] : ['http://localhost:5173'];
  const values = configured.length ? configured : defaults;

  return new Set(values.map((value) => {
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)) return null;
      if (url.origin !== value.replace(/\/$/, '')) return null;
      return url.origin;
    } catch {
      return null;
    }
  }).filter(Boolean));
}

export function createCorsOrigin(allowedOrigins) {
  return (origin, callback) => {
    // Requests without an Origin header are non-browser/server-to-server calls.
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  };
}
