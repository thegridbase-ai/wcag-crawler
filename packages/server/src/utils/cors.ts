import type { CorsOptions, CorsRequest } from 'cors';

type Callback = (error: Error | null, options: CorsOptions) => void;

/**
 * Lets the listed origins in, plus the address the server itself runs on, so a
 * self-hosted copy that serves the web app needs no setting. Requests without
 * an origin (curl, other servers) are not limited by CORS.
 */
export function createCorsOptions(allowedOrigins: string[]) {
  return (req: CorsRequest, callback: Callback): void => {
    const origin = req.headers.origin;
    const allowed = !origin
      || allowedOrigins.includes(origin)
      || allowedOrigins.includes('*')
      || hostOf(origin) === req.headers.host;
    callback(allowed ? null : new Error('Not allowed by CORS'), {
      origin: allowed,
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      credentials: true,
    });
  };
}

function hostOf(origin: string): string | null {
  try {
    return new URL(origin).host;
  } catch {
    return null;
  }
}
