/**
 * Blog menu destination: a studio's own blog on any of its pages, otherwise the
 * company-wide blog. `studioBlogs` lists studio paths that have a blog.
 */
export function getBlogHref(pathname: string, studioBlogs: readonly string[]): string {
  const match = pathname.match(/^(?:\/(en|es))?(\/locations\/[^/]+\/[^/]+)(?:\/|$)/);
  if (!match || !studioBlogs.includes(match[2])) return "/blog";
  return `${match[1] === "es" ? "/es" : ""}${match[2]}/blog`;
}
