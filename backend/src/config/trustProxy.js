/**
 * Configure Express proxy trust without blindly trusting every forwarded hop.
 * The bundled Docker deployment has one trusted reverse proxy (Nginx).
 */
export function getTrustProxySetting(env = process.env) {
  const raw = env.TRUST_PROXY_HOPS;
  if (raw === undefined || raw === '') return env.NODE_ENV === 'production' ? 1 : 0;
  const hops = Number(raw);
  if (!Number.isInteger(hops) || hops < 0 || hops > 10) {
    throw new Error('TRUST_PROXY_HOPS must be an integer between 0 and 10.');
  }
  return hops;
}
