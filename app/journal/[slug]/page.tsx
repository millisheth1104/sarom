import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JournalArticle from "@/components/JournalArticle";
import { JOURNAL_POSTS, postBySlug } from "@/lib/journal";
import { SITE } from "@/lib/content";

/* Every article is known at build time, so each one is prerendered as static
   HTML rather than rendered per request. */
export function generateStaticParams() {
  return JOURNAL_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = postBySlug(slug);
  if (!post) return { title: `Not found | ${SITE.name}` };

  return {
    title: `${post.title} | ${SITE.name}`,
    /* The client's own standfirst, so the search snippet is their words. */
    description: post.sub,
    openGraph: {
      title: post.title,
      description: post.sub,
      type: "article",
      siteName: SITE.name,
      images: [{ url: post.image.src }],
    },
    robots: { index: true, follow: true },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = postBySlug(slug);
  /* A slug that is not ours 404s rather than rendering an empty article. */
  if (!post) notFound();

  return <JournalArticle post={post} />;
}
