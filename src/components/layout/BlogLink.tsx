"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getBlogHref } from "@/lib/blog-href";

export default function BlogLink({ studioBlogs, className }: { studioBlogs: string[]; className?: string }) {
  return (
    <Link className={className} href={getBlogHref(usePathname(), studioBlogs)}>
      Blog
    </Link>
  );
}
