import type { BlogPost } from "@/types/blog";
import type { LocalBlogVersion } from "@/types/local-blog";
import { getEditorSourcePosts, getPublicationStatus } from "@/lib/data/blog";
import { parseBlogMarkdown } from "@/lib/blog-markdown";

export function sourcePost(id: string) {
  const post = getEditorSourcePosts().find((post) => post.slug === id);
  if (!post) throw new Error("Main post not found.");
  return post;
}

export function isLocalVersionPublished(version: LocalBlogVersion, now = Date.now()) {
  const parent = sourcePost(version.parentPostId);
  return getPublicationStatus(parent, now) === "published" &&
    getPublicationStatus({ ...parent, status: version.status, publishAt: version.publishAt }, now) === "published" &&
    Date.parse(version.publishAt) >= Date.parse(parent.publishAt ?? `${parent.publishDate}T00:00:00-06:00`);
}

export function localVersionToPost(version: LocalBlogVersion): BlogPost & { localVersion: LocalBlogVersion } {
  return {
    ...sourcePost(version.parentPostId), slug: version.slug, title: version.title,
    description: version.description, seoTitle: version.title, status: version.status,
    publishAt: version.publishAt,
    publishDate: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(version.publishAt)),
    content: [
      ...(version.localIntro ? [{ type: "paragraph" as const, text: version.localIntro }] : []),
      ...parseBlogMarkdown(version.body),
      ...(version.localClosing ? [{ type: "paragraph" as const, text: version.localClosing }] : []),
    ],
    localVersion: version,
  };
}
