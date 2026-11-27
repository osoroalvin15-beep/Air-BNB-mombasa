const siteUrl = (
  process.env.NEXTAUTH_URL || "https://airbnb-mombasa-api.onrender.com"
).replace(/\/$/, "");

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
