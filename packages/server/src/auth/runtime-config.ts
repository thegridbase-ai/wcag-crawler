export interface AuthRuntimeConfig {
  googleClientId: string;
  adminEmails: string[];
}

export function resolveAuthRuntimeConfig(
  env: Record<string, string | undefined>,
): AuthRuntimeConfig {
  const googleClientId = env.GOOGLE_CLIENT_ID?.trim() ?? '';
  const adminEmails = (env.ADMIN_EMAILS ?? '')
    .split(',')
    .map(email => email.trim().toLowerCase())
    .filter(Boolean);

  // Neither is set on a self-hosted copy without sign-in. One without the other is a mistake.
  if (env.NODE_ENV === 'production' && Boolean(googleClientId) !== adminEmails.length > 0) {
    throw new Error('Set GOOGLE_CLIENT_ID and ADMIN_EMAILS together, or leave both empty to turn sign-in off');
  }

  return { googleClientId, adminEmails };
}
