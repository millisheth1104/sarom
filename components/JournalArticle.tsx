"use client";

import Image from "next/image";
import { MotionProvider, Marquee, Reveal, LineReveal, Arrow } from "@/components/Motion";
import { Preloader, Nav, Cursor, WhatsAppFab } from "@/components/Chrome";
import Footer from "@/components/Footer";
import { MARQUEE_WORDS, SITE } from "@/lib/content";
import { JOURNAL, JOURNAL_POSTS, type JournalPost } from "@/lib/journal";

/**
 * One article from the Inspiration section.
 *
 * The body is a flat list of blocks rather than HTML: the copy comes out of
 * the client's .docx files, so there is no markup to trust and nothing is
 * dangerouslySetInnerHTML'd.
 *
 * Any further photographs are spread through the body at even intervals
 * instead of being stacked at the end — with only one or two per article, a
 * computed position keeps them inside the text without hand-placed markers in
 * the copy, which the client would have to maintain.
 */
export default function JournalArticle({ post }: { post: JournalPost }) {
  /* Where each extra image goes: after the nth paragraph, spaced evenly and
     never before the first block. */
  const slots = new Map<number, (typeof post.extra)[number]>();
  post.extra.forEach((img, n) => {
    const at = Math.floor((post.body.length * (n + 1)) / (post.extra.length + 1));
    slots.set(Math.max(1, at), img);
  });

  const more = JOURNAL_POSTS.filter((p) => p.slug !== post.slug);

  return (
    <MotionProvider>
      <Preloader />
      <Cursor />
      <WhatsAppFab />
      <Nav />

      <main id="main">
        <article className="sect sect--ivory jart" data-nav-tone="light">
          <div className="shell jart__head">
            <Reveal as="p" dir="fade" className="shead__index">
              {post.topic} · {post.read}
            </Reveal>
            <LineReveal
              as="h1"
              className="jart__title tt"
              step={0.08}
              lines={[post.title]}
            />
            <Reveal as="p" dir="up" className="jart__sub" delay={0.1}>
              {post.sub}
            </Reveal>
          </div>

          <Reveal className="shell jart__hero" dir="fade" start="top 88%">
            <Image
              src={post.image.src}
              alt={post.image.alt}
              width={1600}
              height={1067}
              sizes="(max-width: 1100px) 100vw, 1100px"
              priority
              unoptimized
            />
          </Reveal>

          <div className="shell jart__body">
            {post.body.map((block, i) => {
              const img = slots.get(i);
              return (
                <div key={i} className="jart__block">
                  {img && (
                    <Reveal className="jart__figure" dir="fade" start="top 88%">
                      <Image
                        src={img.src}
                        alt={img.alt}
                        width={1600}
                        height={1067}
                        sizes="(max-width: 1100px) 100vw, 1100px"
                        loading="lazy"
                        unoptimized
                      />
                    </Reveal>
                  )}
                  {block.kind === "h" ? (
                    <Reveal as="h2" dir="up" className="jart__h2">
                      {block.text}
                    </Reveal>
                  ) : block.kind === "cta" ? (
                    /* The client's own closing line. Bold in the document, but
                       a full sentence, so it reads as a sign-off rather than a
                       heading with nothing beneath it. */
                    <Reveal as="p" dir="up" className="jart__cta">
                      {block.text}
                    </Reveal>
                  ) : (
                    /* white-space: pre-line in the CSS, because one paragraph
                       (the SAROM acronym) carries real line breaks from the
                       document and must keep them. */
                    <Reveal as="p" dir="up" className="jart__p">
                      {block.text}
                    </Reveal>
                  )}
                </div>
              );
            })}
          </div>

          {/* Back to the section the reader came from. */}
          <div className="shell jart__foot">
            <a className="tlink" href="/#inspiration">
              All articles
              <Arrow />
            </a>
          </div>
        </article>

        {more.length > 0 && (
          <section className="sect sect--linen jart__more" data-nav-tone="light">
            <div className="shell">
              <Reveal as="p" dir="fade" className="shead__index">
                Keep reading
              </Reveal>
              <div className="jart__moreGrid">
                {more.map((p) => (
                  <a className="jart__moreCard" key={p.slug} href={`/journal/${p.slug}`} data-cursor="Read">
                    <span className="jart__moreShot">
                      <Image
                        src={p.image.src}
                        alt={p.image.alt}
                        width={900}
                        height={600}
                        sizes="(max-width: 800px) 100vw, 45vw"
                        loading="lazy"
                        unoptimized
                      />
                    </span>
                    <span className="jart__moreBody">
                      <span className="jart__moreMeta">
                        <b>{p.topic}</b>
                        <i>{p.read}</i>
                      </span>
                      <h3>{p.title}</h3>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}

        <div data-nav-tone="light">
          <Marquee items={MARQUEE_WORDS} duration={52} />
        </div>
      </main>

      <Footer />

      {/* Article schema, so the piece can surface as an article in search. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description: post.sub,
            image: post.image.src,
            articleSection: post.topic,
            publisher: {
              "@type": "Organization",
              name: SITE.legalName,
            },
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": `/journal/${post.slug}`,
            },
            isPartOf: { "@type": "Blog", name: JOURNAL.eyebrow },
          }),
        }}
      />
    </MotionProvider>
  );
}
