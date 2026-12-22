import express, { Router } from 'express';
import { existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/** The built web app in this repository, or null when it was not built. */
export function findWebApp(): string | null {
  const folder = join(dirname(fileURLToPath(import.meta.url)), '../../../client/dist');
  return existsSync(join(folder, 'index.html')) ? folder : null;
}

export function createWebAppRoutes(folder: string): Router {
  const router = Router();
  router.use(express.static(folder));
  // The web app has its own routes, so any other page address gets index.html.
  router.get('*', (req, res, next) => {
    if (/^\/(api|socket\.io)(\/|$)/.test(req.path)) return next();
    res.sendFile(join(folder, 'index.html'));
  });
  return router;
}
