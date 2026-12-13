import { env } from './env.js';

/**
 * Decides whether a browser Origin may call the API.
 * Allowed: the configured list (CORS_ORIGINS / CLIENT_URL) and ANY request whose Origin host equals the Host the
 * request was sent to (true same-origin). Without the second rule, visiting the site through another valid address
 * (www vs apex, a custom domain next to the platform domain, an IP address) made every POST fail with 403.
 */
export function isOriginAllowed(origin, host) {
  if (!origin) return true; // same-origin GETs and server-to-server calls send no Origin header
  if (env.corsOrigins.includes(origin)) return true;
  try {
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}
