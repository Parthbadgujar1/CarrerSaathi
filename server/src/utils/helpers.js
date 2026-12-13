import crypto from 'node:crypto';

/** Escapes user input before using it inside a RegExp (prevents ReDoS / regex injection). */
export const escapeRegex = (s = '') => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Parses ?page & ?limit into safe numbers. */
export function getPagination(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export const paginated = (items, total, { page, limit }) => ({
  items,
  pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
});

export const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');

export const slugify = (s = '') =>
  String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

/** Local calendar day (Asia/Kolkata by default) as YYYY-MM-DD. */
export function dayKey(date = new Date(), timeZone = 'Asia/Kolkata') {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

/** Start of the current calendar day in India (IST), independent of the server's own timezone. */
export const startOfDay = (date = new Date()) => new Date(`${dayKey(date)}T00:00:00+05:30`);

/**
 * Neutralises spreadsheet formula injection: Excel/Sheets run cells that start with = + - @ (or tab/CR).
 * Student-entered text (college, branch, ...) ends up in admin exports, so prefix such cells with an apostrophe.
 */
export const safeCell = (value) => (typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value);

export const addDays = (date, days) => new Date(new Date(date).getTime() + days * 86_400_000);

export const pick = (obj, keys) =>
  keys.reduce((acc, k) => {
    if (obj && obj[k] !== undefined) acc[k] = obj[k];
    return acc;
  }, {});

export const isObjectId = (v) => /^[a-f\d]{24}$/i.test(String(v || ''));
