import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { isOriginAllowed } from './config/cors.js';
import { Roadmap } from './models/index.js';
import { isDbReady } from './config/db.js';
import { requestId, requestLogger } from './middleware/requestContext.js';
import { sanitizeInput } from './middleware/sanitize.js';
import { loadShedding, requestTimeout } from './middleware/resilience.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import healthRoutes from './modules/health/health.routes.js';
import v1 from './routes/index.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY); // correct client IPs behind Hostinger / Nginx proxy
  app.set('query parser', 'simple');

  app.use(requestId);
  app.use(requestLogger);

  // ---- Security headers (strict CSP — the SPA ships no inline scripts) ----
  const jitsi = `https://${env.JITSI_DOMAIN}`;
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'", jitsi],
          'style-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:', 'blob:'],
          'font-src': ["'self'", 'data:'],
          'connect-src': ["'self'", 'ws:', 'wss:'],
          'frame-src': ["'self'", jitsi],
          'frame-ancestors': ["'none'"],
          'form-action': ["'self'"],
          'object-src': ["'none'"],
          'upgrade-insecure-requests': env.isProd ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      hsts: env.isProd ? { maxAge: 31536000, includeSubDomains: true } : false,
    }),
  );
  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(self "https://' + env.JITSI_DOMAIN + '"), microphone=(self "https://' + env.JITSI_DOMAIN + '"), geolocation=(), payment=()');
    next();
  });

  app.use(
    cors((req, cb) =>
      cb(null, {
        origin(origin, done) {
          if (isOriginAllowed(origin, req.get('host'))) return done(null, true);
          return done(new Error('CORS_NOT_ALLOWED'));
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id'],
        exposedHeaders: ['X-Request-Id', 'Content-Disposition'],
        maxAge: 600,
      }),
    ),
  );

  app.use(compression());
  app.use(express.json({ limit: '200kb' }));
  app.use(express.urlencoded({ extended: false, limit: '50kb' }));
  app.use(cookieParser());
  app.use(sanitizeInput);

  // Health checks bypass load shedding and the DB guard so monitors always get an answer.
  app.use('/api/health', healthRoutes);

  app.use('/api', loadShedding, requestTimeout(30_000), apiLimiter);
  app.use('/api/v1', v1);
  app.use('/api', notFound);

  // ---- SEO: robots.txt and a sitemap that always lists the published roadmaps ----
  const siteUrl = env.CLIENT_URL.replace(/\/$/, '');
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(
      ['User-agent: *', 'Allow: /', 'Disallow: /app', 'Disallow: /mentor', 'Disallow: /admin', 'Disallow: /meet', 'Disallow: /api/', '', `Sitemap: ${siteUrl}/sitemap.xml`, ''].join('\n'),
    );
  });
  app.get('/sitemap.xml', async (_req, res) => {
    const pages = ['', '/roadmaps', '/faq', '/contact', '/privacy', '/terms', '/cookies'].map((p) => ({ loc: `${siteUrl}${p}` }));
    if (isDbReady()) {
      const roadmaps = await Roadmap.find({ isPublished: true, owner: null }).select('slug updatedAt').lean().catch(() => []);
      for (const r of roadmaps) pages.push({ loc: `${siteUrl}/roadmaps/${r.slug}`, lastmod: r.updatedAt?.toISOString().slice(0, 10) });
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
      .map((p) => `  <url><loc>${p.loc}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}</url>`)
      .join('\n')}\n</urlset>\n`;
    res.set('Cache-Control', 'public, max-age=3600').type('application/xml').send(xml);
  });

  // ---- Serve the built React app (single-origin deployment on Hostinger) ----
  const indexHtml = path.join(env.paths.clientDist, 'index.html');
  if (env.SERVE_CLIENT && fs.existsSync(indexHtml)) {
    app.use(
      express.static(env.paths.clientDist, {
        index: false,
        maxAge: '1y',
        immutable: true,
        setHeaders(res, file) {
          if (!file.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=300');
        },
      }),
    );
    // SPA fallback: unknown paths render the app, whose router shows the custom 404 page.
    app.get('/{*splat}', (req, res) => {
      // A missing file (e.g. an old hashed /assets/*.js after a redeploy) must be a real 404. Answering it with
      // index.html (200) makes browsers try to run HTML as JavaScript and leaves visitors on a blank page.
      if (path.extname(req.path)) return res.status(404).type('text/plain').send('Not found');
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtml);
    });
  } else {
    app.get('/', (_req, res) => res.json({ name: 'CareerSaathi API', docs: '/api/health', client: env.CLIENT_URL }));
  }

  app.use(errorHandler);
  return app;
}
