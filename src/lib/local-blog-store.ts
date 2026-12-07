import { Pool } from "pg";
import { cache } from "react";
import type { LocalBlogVersion } from "@/types/local-blog";
import { isLocalVersionPublished, localVersionToPost } from "@/lib/local-blog-model";

const globalDb = globalThis as unknown as { blogPool?: Pool };
function pool() {
  if (!process.env.DATABASE_URL) throw new Error("The blog editor database is not configured.");
  return globalDb.blogPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 3, connectionTimeoutMillis: 5000, allowExitOnIdle: true });
}

export async function listLocalVersions(): Promise<LocalBlogVersion[]> {
  const result = await pool().query("SELECT record FROM local_blog_versions ORDER BY updated_at DESC");
  return result.rows.map((row) => row.record);
}

export const getPublishedEditorPosts = cache(async () => {
  // Preserve existing database-published articles after private editor retirement.
  // Source-controlled blogs also work without an optional database configuration.
  if (!process.env.DATABASE_URL) return [];
  return (await listLocalVersions()).filter((version) => isLocalVersionPublished(version)).map(localVersionToPost);
});
