import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import slugify from "slugify";
import { PrismaClient } from "../src/generated/prisma/client";
import { calculateReadingTime, extractPlainText } from "../src/lib/tiptap";

const connectionString = process.env.DATABASE_URL;
const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
if (!connectionString) throw new Error("DATABASE_URL is not set");
if (!adminEmail) throw new Error("ADMIN_EMAIL is not set in .env");

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString }),
});

type Block = { h?: string; p?: string; ul?: string[] };

function buildDoc(blocks: Block[]) {
  return {
    type: "doc",
    content: blocks.map((b) => {
      if (b.h) {
        return {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: b.h }],
        };
      }
      if (b.ul) {
        return {
          type: "bulletList",
          content: b.ul.map((text) => ({
            type: "listItem",
            content: [{ type: "paragraph", content: [{ type: "text", text }] }],
          })),
        };
      }
      return {
        type: "paragraph",
        content: [{ type: "text", text: b.p ?? "" }],
      };
    }),
  };
}

const tagNames = ["Next.js", "Design", "Writing", "Productivity", "TypeScript"];

const posts = [
  {
    title: "Designing a calm reading experience",
    excerpt: "Whitespace, rhythm and restraint: the quiet choices that keep readers on the page.",
    category: "culture",
    tags: ["Design", "Writing"],
    views: 540,
    featured: true,
    intro: "A good reading experience is mostly invisible. Readers notice it only when it is missing.",
    points: ["Keep line length near 65 characters", "Give paragraphs generous spacing", "Use one typeface for body text and one for headings"],
    closing: "Small, consistent decisions add up to a page people want to stay on.",
  },
  {
    title: "Server Components, explained plainly",
    excerpt: "What runs on the server, what runs in the browser, and why the split matters.",
    category: "technology",
    tags: ["Next.js", "TypeScript"],
    views: 420,
    featured: true,
    intro: "Server Components render on the server and send finished HTML, so less JavaScript reaches the browser.",
    points: ["Fetch data directly where it is needed", "Keep interactive pieces in small client components", "Never expose secrets in client code"],
    closing: "Start on the server and move to the client only when interaction demands it.",
  },
  {
    title: "Why slow writing beats fast publishing",
    excerpt: "Taking an extra day with a draft usually makes it shorter, clearer and better.",
    category: "culture",
    tags: ["Writing"],
    views: 320,
    featured: false,
    intro: "Speed is tempting, but most drafts improve dramatically after a night away from them.",
    points: ["Write the first draft quickly", "Let it rest before editing", "Cut a third of the words"],
    closing: "Readers reward clarity far more than frequency.",
  },
  {
    title: "A practical guide to typed APIs",
    excerpt: "Share types between server and client and catch whole classes of bugs before they ship.",
    category: "technology",
    tags: ["TypeScript"],
    views: 210,
    featured: false,
    intro: "Types are most useful at the boundaries of a system, where data crosses from one place to another.",
    points: ["Validate input at the edge", "Infer types from schemas", "Return typed results instead of throwing for expected failures"],
    closing: "A schema-first approach keeps the contract honest on both sides.",
  },
  {
    title: "Building a daily writing habit",
    excerpt: "Tiny, repeatable sessions beat occasional marathons.",
    category: "general",
    tags: ["Writing", "Productivity"],
    views: 150,
    featured: false,
    intro: "Consistency is easier when the daily target is almost embarrassingly small.",
    points: ["Pick a fixed time", "Set a floor of fifteen minutes", "Track the streak, not the word count"],
    closing: "The habit matters more than any single session.",
  },
  {
    title: "Typography choices that age well",
    excerpt: "Pairing a serif and a sans-serif is a classic for a reason.",
    category: "culture",
    tags: ["Design"],
    views: 110,
    featured: false,
    intro: "Trends in type come and go, but a few principles stay reliable for years.",
    points: ["Limit yourself to two families", "Choose weights deliberately", "Test on real content, not placeholder text"],
    closing: "Restraint is what makes a typographic system last.",
  },
  {
    title: "Caching strategies for content sites",
    excerpt: "Serve pages fast without ever showing readers stale articles.",
    category: "technology",
    tags: ["Next.js", "Productivity"],
    views: 90,
    featured: false,
    intro: "Content sites are read far more often than they are written, which makes them ideal for caching.",
    points: ["Cache rendered pages", "Revalidate when an article changes", "Keep dynamic data out of cached layouts"],
    closing: "Publishing should refresh exactly the pages that changed and nothing more.",
  },
  {
    title: "Notes on shipping small and often",
    excerpt: "Small releases are easier to review, easier to roll back and easier to learn from.",
    category: "general",
    tags: ["Productivity"],
    views: 40,
    featured: false,
    intro: "Large releases hide problems. Small ones expose them while they are still cheap to fix.",
    points: ["Slice work by outcome", "Release behind a flag when unsure", "Review the result, not just the code"],
    closing: "Momentum comes from finishing things, repeatedly.",
  },
];

async function main() {
  const author = await prisma.user.findUnique({ where: { email: adminEmail! } });
  if (!author) throw new Error("Admin user not found. Run: npx prisma db seed");

  const tagBySlug = new Map<string, string>();
  for (const name of tagNames) {
    const slug = slugify(name, { lower: true, strict: true });
    const tag = await prisma.tag.upsert({
      where: { slug },
      update: {},
      create: { name, slug },
    });
    tagBySlug.set(name, tag.id);
  }

  let index = 0;
  for (const item of posts) {
    const category = await prisma.category.findUnique({
      where: { slug: item.category },
    });
    const content = buildDoc([
      { p: item.intro },
      { h: "Key ideas" },
      { ul: item.points },
      { p: item.closing },
    ]);
    const contentText = extractPlainText(content);
    const slug = slugify(item.title, { lower: true, strict: true });
    const publishedAt = new Date(Date.now() - index * 24 * 60 * 60 * 1000);

    await prisma.post.upsert({
      where: { slug },
      update: {},
      create: {
        title: item.title,
        slug,
        excerpt: item.excerpt,
        content,
        contentText,
        readingTime: calculateReadingTime(contentText),
        status: "PUBLISHED",
        featured: item.featured,
        viewCount: item.views,
        publishedAt,
        authorId: author.id,
        categoryId: category?.id ?? null,
        tags: { connect: item.tags.map((t) => ({ id: tagBySlug.get(t)! })) },
      },
    });
    index++;
  }

  console.log(`Demo content ready: ${posts.length} posts, ${tagNames.length} tags`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });