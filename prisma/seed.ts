import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

const connectionString = process.env.DATABASE_URL;
const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const adminName = process.env.ADMIN_NAME?.trim() || "Admin";

if (!connectionString) throw new Error("DATABASE_URL is not set");
if (!adminEmail) throw new Error("ADMIN_EMAIL is not set in .env");

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString }),
});

const categories = [
  { name: "General", slug: "general", description: "Everything else." },
  { name: "Technology", slug: "technology", description: "Software, tools and ideas." },
  { name: "Culture", slug: "culture", description: "Society, art and life." },
];

async function main() {
  const admin = await prisma.user.upsert({
    where: { email: adminEmail! },
    update: { role: "ADMIN", isActive: true },
    create: {
      email: adminEmail!,
      name: adminName,
      role: "ADMIN",
      emailVerified: new Date(),
    },
  });
  console.log(`Admin ready: ${admin.email} (${admin.role})`);

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
  }
  console.log(`Categories ready: ${categories.length}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });   