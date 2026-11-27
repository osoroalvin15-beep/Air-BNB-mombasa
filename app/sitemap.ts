import prisma from "./libs/prismadb";

export const dynamic = "force-dynamic";

const siteUrl = (
  process.env.NEXTAUTH_URL || "https://airbnb-mombasa-api.onrender.com"
).replace(/\/$/, "");

// Lists the home page and every listing so Google can find them.
export default async function sitemap() {
  const pages: { url: string; lastModified: Date }[] = [
    { url: siteUrl, lastModified: new Date() },
  ];

  try {
    const listings = await prisma.listing.findMany({
      select: { id: true, createdAt: true },
    });
    for (const l of listings) {
      pages.push({ url: `${siteUrl}/rooms/${l.id}`, lastModified: l.createdAt });
    }
  } catch (error) {
    console.error("Sitemap: could not load listings", error);
  }

  return pages;
}
