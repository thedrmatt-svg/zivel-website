/**
 * Production builds on preview hosts must remain out of search results.
 * Vercel supplies VERCEL_ENV; other production hosts use NODE_ENV.
 */
export function isPublicProduction(
  environment: { NODE_ENV?: string; VERCEL_ENV?: string } = process.env,
): boolean {
  return environment.NODE_ENV === "production"
    && (!environment.VERCEL_ENV || environment.VERCEL_ENV === "production");
}
