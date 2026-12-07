export const PUBLIC_INDEXING_HOST = "www.zivel.com";
// Next.js host conditions are regular expressions, not URL strings.
export const PUBLIC_INDEXING_HOST_PATTERN = "www\\.zivel\\.com";

export type IndexingEnvironment = {
  NODE_ENV?: string;
  VERCEL?: string;
  VERCEL_ENV?: string;
  VERCEL_TARGET_ENV?: string;
  ZIVEL_INDEXING_MODE?: string;
};

function isVercelProduction(environment: IndexingEnvironment): boolean {
  return environment.NODE_ENV === "production"
    && environment.VERCEL === "1"
    && environment.VERCEL_ENV === "production"
    && (!environment.VERCEL_TARGET_ENV || environment.VERCEL_TARGET_ENV === "production");
}

/**
 * Deployment authorization only. No request, forwarded host, query parameter
 * or browser-supplied Vercel-looking header can authorize indexing.
 *
 * This does NOT by itself authorize every host assigned to the deployment.
 * next.config.ts also restricts indexable responses to PUBLIC_INDEXING_HOST.
 */
export function isPublicProduction(
  environment: IndexingEnvironment = process.env,
): boolean {
  return isVercelProduction(environment)
    && environment.ZIVEL_INDEXING_MODE === "public-production";
}

/**
 * Abort an actual Vercel production build rather than accidentally releasing
 * global noindex headers to the public domain because its opt-in was omitted.
 * Ordinary previews/self-hosted tests remain usable and fail closed.
 */
export function assertProductionIndexingConfiguration(
  environment: IndexingEnvironment = process.env,
): void {
  if (isVercelProduction(environment) && !isPublicProduction(environment)) {
    throw new Error(
      "Production indexing configuration missing: set ZIVEL_INDEXING_MODE=public-production "
      + "in this Vercel project's Production environment only before building. "
      + "Do not set it for Preview, Development or staging.",
    );
  }
}
