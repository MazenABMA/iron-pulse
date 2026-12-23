import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env, isProd, paths } from './config/env';
import { loadUser } from './middleware/auth';
import { originCheck } from './middleware/csrf';
import { apiLimiter } from './middleware/rateLimit';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { router } from './routes';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (env.TRUST_PROXY) app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'same-site' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          scriptSrc: ["'self'"],
          connectSrc: ["'self'"],
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
          upgradeInsecureRequests: isProd ? [] : null,
        },
      },
    }),
  );
  app.use(cors({ origin: new URL(env.FRONTEND_URL).origin, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // Product images / logo are public. Uploaded files are served with nosniff and never executed.
  app.use(
    '/uploads',
    express.static(paths.uploads, {
      index: false,
      dotfiles: 'deny',
      maxAge: isProd ? '7d' : 0,
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    }),
  );
  // Seeded demo images (bundled with the backend).
  app.use('/static', express.static(path.join(paths.root, 'static'), { index: false, maxAge: isProd ? '7d' : 0 }));

  app.use('/api', apiLimiter, originCheck, loadUser, router);
  app.use('/api', notFoundHandler);

  // Serve the built React app from the same origin. In production the default is ../frontend/dist,
  // so a single service (e.g. on Render) works without extra settings; FRONTEND_DIST overrides it.
  const distSetting = env.FRONTEND_DIST || (isProd ? '../frontend/dist' : '');
  if (distSetting) {
    const dist = path.resolve(paths.root, distSetting);
    if (fs.existsSync(path.join(dist, 'index.html'))) {
      app.use(express.static(dist, { index: false, maxAge: isProd ? '1h' : 0 }));
      app.get(/^\/(?!api|uploads|static).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
      console.log(`[app] serving website from ${dist}`);
    } else {
      console.warn(`[app] website build not found at ${dist}/index.html — run the frontend build`);
    }
  }

  app.use(errorHandler);
  return app;
}
