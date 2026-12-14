/**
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

export const JOURNAL_POSTS: JournalPost[] = [
  {
    id: "bedding-comfort",
    slug: "we-spend-a-third-of-our-lives-in-bed",
    topic: "Buying Guide",
    title:
      "We Spend Nearly a Third of Our Lives in Bed. Why Do We Give It So Little Thought?",
    sub:
      "The importance of investing in everyday comfort.",
    read: "2 min read",
    image: { src: "/media/journal/bed-comfort.webp", alt: "A bed dressed in soft cream Sarom bedding beside a wooden nightstand" },
    extra: [
      { src: "/media/journal/bed-knitscape.webp", alt: "A textured Sarom bedspread on a made bed, lamps lit either side" },
    ],
    body: [
      { kind: "p", text: "Perhaps it's time we paid a little more attention to the place where every day begins and ends." },
      { kind: "p", text: "Think about how much time we spend choosing an outfit, finding the perfect sofa or deciding what colour to paint our walls. Now, think about the last time you gave that same attention to your bedsheets." },
      { kind: "p", text: "If we sleep for eight hours a night, that's nearly 2,920 hours a year spent in bed. Yet, bedding is often something we buy simply because we like the colour or because it matches the room." },
      { kind: "p", text: "Shouldn't something we spend so much time with deserve a little more consideration?" },
      { kind: "h", text: "Comfort goes beyond appearances" },
      { kind: "p", text: "A beautifully styled bed is inviting, but how it feels when you slip into it is what really matters." },
      { kind: "p", text: "The softness of the fabric against your skin, the breathability of a bedsheet on a warm night, the lightness of a quilt and the comfort of a well-layered bed these are little details that make a noticeable difference to your everyday experience." },
      { kind: "p", text: "Good bedding is something you appreciate even when the lights are off." },
      { kind: "h", text: "It's worth knowing what you're sleeping on" },
      { kind: "p", text: "When shopping for bedding, it's easy to get caught up in thread counts, colours and patterns. But the quality of the fibres, the way the fabric is woven and its finish are equally important." },
      { kind: "p", text: "A crisp cotton percale bedsheet offers a beautifully fresh feel, while soft, textured fabrics bring a sense of warmth and cosiness. Choosing bedding that suits your personal preferences and the changing seasons can make your bed a far more comfortable place to be." },
      { kind: "h", text: "A luxury you get to enjoy every day" },
      { kind: "p", text: "There's something particularly satisfying about coming home after a long day, changing into comfortable clothes and slipping into a freshly made bed." },
      { kind: "p", text: "It's a simple pleasure, but one that's entirely your own." },
      { kind: "p", text: "At Beds & More by SAROM, we believe bedding should feel just as beautiful as it looks. Our collections bring together thoughtfully selected fabrics, distinctive textures and timeless designs, keeping everyday comfort at the heart of it all." },
      { kind: "p", text: "After all, if nearly a third of your life is spent in bed, isn't it worth making that part a little more beautiful?" },
    ],
  },
  {
    id: "fabric-changes-everything",
    slug: "the-fabric-you-choose-changes-everything",
    topic: "Design Tips",
    title:
      "The Fabric You Choose Changes Everything",
    sub:
      "A beautiful space catches your eye. The right fabric makes you want to stay.",
    read: "2 min read",
    image: { src: "/media/journal/fabric-drape.webp", alt: "A length of natural Sarom drapery falling beside a stack of books" },
    extra: [
      { src: "/media/journal/fabric-folds.webp", alt: "Folded lengths of Sarom upholstery fabric showing the weave" },
      { src: "/media/journal/fabric-stack.webp", alt: "Stacked Sarom fabrics in patterned and plain weaves" },
    ],
    body: [
      { kind: "p", text: "Think about your favourite corner at home. The sofa you settle into after a long day, the curtains that let in just enough morning light, or the armchair you always find yourself returning to." },
      { kind: "p", text: "What makes these spaces special isn't always the furniture or the décor. Often, it's how they make you feel." },
      { kind: "h", text: "The Beauty Is in the Details" },
      { kind: "p", text: "A velvet sofa brings a certain richness. Chenille adds warmth and softness. Bouclé introduces texture that makes even a simple piece of furniture stand out." },
      { kind: "p", text: "And curtains? They can change the mood of a room without moving a single piece of furniture." },
      { kind: "p", text: "It's these choices that give a space its character." },
      { kind: "h", text: "A Home Is Meant to Be Lived In" },
      { kind: "p", text: "The best interiors aren't just beautiful in photographs. They're the ones that feel just as good on an ordinary day." },
      { kind: "p", text: "Fabrics play an important role here. From comfort and durability to ease of maintenance, choosing the right material makes everyday living that much better." },
      { kind: "h", text: "Every Space Has Its Own Story" },
      { kind: "p", text: "Some homes are warm and inviting. Others are understated and elegant. No two spaces are quite the same, and their fabrics shouldn't have to be either." },
      { kind: "p", text: "At SAROM, we bring together a wide selection of upholstery and curtain fabrics, giving you the freedom to find what feels right for your space." },
      { kind: "p", text: "Because a home isn't just about how beautifully it's designed. It's about how much you love being there." },
      { kind: "cta", text: "Explore SAROM's collections and find your nearest retail partner." },
    ],
  },
  {
    id: "how-a-legacy-was-born",
    slug: "sarom-how-a-legacy-was-born",
    topic: "Designer Diaries",
    title:
      "SAROM: How a Legacy Was Born",
    sub:
      "Every brand has a story behind its name. For us, it's a story that begins with family.",
    read: "2 min read",
    image: { src: "/media/founders/group.webp", alt: "The six directors of Sarom Fab photographed together" },
    extra: [],
    body: [
      { kind: "p", text: "S — Shantilal\nA — Amarshi\nRO — Rohit\nM — Manish & Milin" },
      { kind: "p", text: "That's how the name SAROM came into existence. While these five names gave the brand its identity, its journey has also been shaped by Mr. Deepak Nishar, whose vision and contribution continue to strengthen the family legacy." },
      { kind: "p", text: "Founded in 2005 by Mr. Amarshi Shah and Mr. Shantilal Shah, SAROM began with the entrepreneurial spirit of a Gujarati family, a deep understanding of textiles and a desire to build something that would last beyond their generation." },
      { kind: "h", text: "Three generations under one roof" },
      { kind: "p", text: "What makes SAROM's story particularly special is that even today, three generations of the family come to the same office, work alongside one another and contribute to building the brand." },
      { kind: "p", text: "Imagine three generations sitting across the same table, discussing everything from fabrics and designs to business decisions and future plans. Each generation has its own way of thinking, its own experiences and its own understanding of how the business should move forward." },
      { kind: "p", text: "The older generation brings decades of experience, an understanding of people and the importance of maintaining relationships. The younger generations bring fresh perspectives, an eye for evolving design trends and the ambition to explore new possibilities." },
      { kind: "p", text: "Not every idea has to be agreed upon, and not every decision comes easily. But that's perhaps the beauty of a family-run business. There is always something to learn from one another." },
      { kind: "h", text: "A name that means a little more" },
      { kind: "p", text: "Over two decades later, SAROM continues to evolve with changing lifestyles, design preferences and the needs of modern homes. Yet, the family values on which it was founded remain an important part of its identity." },
      { kind: "p", text: "For the family, SAROM is not simply a business that has been passed down through generations. It is a business that three generations are still building together.And that is what makes the five letters of SAROM so meaningful." },
    ],
  },
];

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
};
