import type { MetadataRoute } from "next";
import { getCampusPages } from "@/content/campus";
import { courses } from "@/content/courses";
import { posts } from "@/content/posts";
import { services } from "@/content/services";
import { absoluteUrl, languageAlternates } from "@/lib/seo";

type Entry = {
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  lastModified?: string;
};

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: Entry[] = [
    { path: "/", priority: 1, changeFrequency: "weekly" },
    { path: "/about", priority: 0.8, changeFrequency: "monthly" },
    { path: "/services", priority: 0.9, changeFrequency: "monthly" },
    { path: "/courses", priority: 0.9, changeFrequency: "monthly" },
    { path: "/campus", priority: 0.7, changeFrequency: "monthly" },
    { path: "/blog", priority: 0.7, changeFrequency: "weekly" },
    { path: "/contact", priority: 0.8, changeFrequency: "yearly" },
    { path: "/verify", priority: 0.5, changeFrequency: "yearly" },
    { path: "/privacy-policy", priority: 0.2, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
    ...services.map((s) => ({
      path: `/services/${s.slug}`,
      priority: 0.8,
      changeFrequency: "monthly" as const,
    })),
    ...courses.map((c) => ({
      path: `/courses/${c.slug}`,
      priority: 0.8,
      changeFrequency: "monthly" as const,
    })),
    ...getCampusPages("en").map((p) => ({
      path: `/campus/${p.slug}`,
      priority: 0.6,
      changeFrequency: "monthly" as const,
    })),
    ...posts.map((p) => ({
      path: `/blog/${p.slug}`,
      priority: 0.6,
      changeFrequency: "yearly" as const,
      lastModified: p.date,
    })),
  ];

  return entries.map((e) => ({
    url: absoluteUrl("en", e.path),
    ...(e.lastModified ? { lastModified: e.lastModified } : {}),
    changeFrequency: e.changeFrequency,
    priority: e.priority,
    alternates: { languages: languageAlternates(e.path) },
  }));
}
