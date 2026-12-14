"""
.docx -> lib/journal.ts, for the Inspiration articles.

Run from the repo root after editing POSTS below:

    python reference/ingest-journal.py

WHY THIS EXISTS
The client sends articles as Word documents. Retyping them into TypeScript
invites silent drift from what they actually wrote, so the copy is read out of
the documents and the data file is generated. Nothing in `title`, `sub` or
`body` is authored here.

HEADINGS
Word marks the headings bold, but bold alone is not enough: Blog 2 also ends on
a bold full SENTENCE ("Explore SAROM's collections and find your nearest retail
partner."), which is a sign-off, not a section heading. Rendering it as an <h2>
put a heading at the foot of the article with nothing under it. The rule is
therefore: bold AND no terminal punctuation -> heading; bold AND a full stop ->
"cta"; everything else -> paragraph.

IMAGES
Convert separately (see ingest-covers.py for the CMYK/ICC handling) and drop the
results in public/media/journal/. Point `img` and `extra` at them here.
"""
import io
import math
import os
import re
import xml.etree.ElementTree as ET
import zipfile

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

# ---------------------------------------------------------------- the posts
# `doc` is the source .docx. `skip` drops the paragraphs used as title/sub so
# they are not repeated in the body.
POSTS = [
    dict(
        id="bedding-comfort",
        slug="we-spend-a-third-of-our-lives-in-bed",
        topic="Buying Guide",
        doc=r"C:/Users/Lenovo/Downloads/Blog 1/We Spend Nearly a Third of Our Lives in Bed - Bedding Blog (1).docx",
        # Blog 1 packs title AND standfirst into one bold paragraph, split by a
        # line break; everything else keeps them as two paragraphs.
        title_from="split0",
        skip={0},
        img=("/media/journal/bed-comfort.webp",
             "A bed dressed in soft cream Sarom bedding beside a wooden nightstand"),
        extra=[("/media/journal/bed-knitscape.webp",
                "A textured Sarom bedspread on a made bed, lamps lit either side")],
    ),
    dict(
        id="fabric-changes-everything",
        slug="the-fabric-you-choose-changes-everything",
        topic="Design Tips",
        doc=r"C:/Users/Lenovo/Downloads/Blog 2/The Fabric You Choose Changes Everything - Blog (2).docx",
        title_from="two",
        skip={0, 1},
        img=("/media/journal/fabric-drape.webp",
             "A length of natural Sarom drapery falling beside a stack of books"),
        extra=[("/media/journal/fabric-folds.webp",
                "Folded lengths of Sarom upholstery fabric showing the weave"),
               ("/media/journal/fabric-stack.webp",
                "Stacked Sarom fabrics in patterned and plain weaves")],
    ),
    dict(
        id="how-a-legacy-was-born",
        slug="sarom-how-a-legacy-was-born",
        topic="Designer Diaries",
        doc=r"C:/Users/Lenovo/Downloads/Blog 3/SAROM - How a Legacy Was Born.docx",
        title_from="two",
        skip={0, 1},
        # Arrived with no photograph; uses the client's existing founders
        # portrait, which suits a piece about three generations of the family.
        img=("/media/founders/group.webp",
             "The six directors of Sarom Fab photographed together"),
        extra=[],
    ),
]


def read_docx(path):
    """Paragraphs as (text, all_runs_bold). <w:br> becomes a newline, which the
    SAROM acronym block depends on (CSS keeps it with white-space: pre-line)."""
    z = zipfile.ZipFile(path)
    root = ET.fromstring(z.read("word/document.xml"))
    z.close()
    out = []
    for para in root.iter(W + "p"):
        runs = []
        for r in para.iter(W + "r"):
            rpr = r.find(W + "rPr")
            bold = rpr is not None and rpr.find(W + "b") is not None
            txt = ""
            for node in r:
                if node.tag == W + "t":
                    txt += node.text or ""
                elif node.tag == W + "br":
                    txt += "\n"
            if txt:
                runs.append((txt, bold))
        full = "".join(t for t, _ in runs)
        if full.strip():
            out.append((full.strip(), all(b for t, b in runs if t.strip())))
    return out


def kind_of(text, bold):
    if not bold:
        return "p"
    return "cta" if text.rstrip().endswith((".", "!", "?")) else "h"


def esc(s):
    return s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n")


HEAD = '''/**
 * Inspiration — the client's own articles.  GENERATED, do not hand-edit.
 *
 * Regenerate with:  python reference/ingest-journal.py
 *
 * PROVENANCE: every word of `title`, `sub` and `body` is read out of the .docx
 * files the client supplied, never retyped. Headings are the bold paragraphs
 * (see kind_of() in the generator for how a bold sign-off is told from a bold
 * heading). `read` is computed from the real word count at 200 wpm, rounded up.
 *
 * The six placeholder posts that used to live in `lib/content.ts` were invented
 * copy with `href: null`; these replaced them wholesale, so no fabricated
 * article ships.
 */

export type JournalBlock = { kind: "h" | "p" | "cta"; text: string };

export type JournalPost = {
  id: string;
  /** URL segment under /journal. */
  slug: string;
  topic: string;
  title: string;
  /** The standfirst: under the title on the article, the excerpt on the card. */
  sub: string;
  read: string;
  image: { src: string; alt: string };
  /** Further photographs, spaced through the article body. */
  extra: { src: string; alt: string }[];
  body: JournalBlock[];
};

export const JOURNAL_POSTS: JournalPost[] = ['''

TAIL = '''];

/** Lookup for the article route. */
export const postBySlug = (slug: string) =>
  JOURNAL_POSTS.find((p) => p.slug === slug);

/**
 * The filter chips, DERIVED from the posts rather than hard-coded.
 *
 * The old list named seven topics against six posts, so most chips matched a
 * single card — and against three posts four of them would match nothing at
 * all. Deriving it means a chip exists only when something sits behind it.
 */
export const JOURNAL_TOPICS = [
  "All Topics",
  ...Array.from(new Set(JOURNAL_POSTS.map((p) => p.topic))),
];

export const JOURNAL = {
  eyebrow: "Inspiration",
  titleLines: ["Ideas for the"],
  titleEm: "rooms you live in.",
  // editorial
  lead:
    "Styling notes, fabric thinking and the practical questions that come up before a room comes together.",
  posts: JOURNAL_POSTS,
};'''


def main():
    lines = [HEAD]
    for spec in POSTS:
        paras = read_docx(spec["doc"])
        if spec["title_from"] == "split0":
            parts = [x.strip() for x in paras[0][0].split("\n") if x.strip()]
            title, sub = parts[0], parts[1]
        else:
            title, sub = paras[0][0], paras[1][0]

        body = [(kind_of(t, b), t) for i, (t, b) in enumerate(paras)
                if i not in spec["skip"]]
        words = sum(len(t.split()) for t, _ in paras)
        # Round UP: a 1m20s read is not a "1 min read".
        read = max(1, math.ceil(words / 200))

        lines.append("  {")
        lines.append('    id: "%s",' % spec["id"])
        lines.append('    slug: "%s",' % spec["slug"])
        lines.append('    topic: "%s",' % spec["topic"])
        lines.append('    title:\n      "%s",' % esc(title))
        lines.append('    sub:\n      "%s",' % esc(sub))
        lines.append('    read: "%d min read",' % read)
        lines.append('    image: { src: "%s", alt: "%s" },' % (spec["img"][0], esc(spec["img"][1])))
        if spec["extra"]:
            lines.append("    extra: [")
            for src, alt in spec["extra"]:
                lines.append('      { src: "%s", alt: "%s" },' % (src, esc(alt)))
            lines.append("    ],")
        else:
            lines.append("    extra: [],")
        lines.append("    body: [")
        for kind, text in body:
            lines.append('      { kind: "%s", text: "%s" },' % (kind, esc(text)))
        lines.append("    ],")
        lines.append("  },")
        print("  %-42s %-17s %4dw -> %d min, %d blocks"
              % (spec["slug"], spec["topic"], words, read, len(body)))
    lines.append(TAIL)

    io.open("lib/journal.ts", "w", encoding="utf-8", newline="\n").write(
        "\n".join(lines) + "\n")
    print("wrote lib/journal.ts")


if __name__ == "__main__":
    main()
