import type { MetadataRoute } from "next";
import type { Page } from "@/components/page";
import { englishPages } from "@/components/pages-en";
import { koreanPages } from "@/components/pages-ko";
import { type Locale, localPath } from "@/lib/format";
import { getSiteOrigin } from "@/lib/site-origin";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteOrigin();
  if (!origin) return [];
  const entries = (pages: Page[], locale: Locale) => pages.flatMap(({ path, sitemap: entry }) => (entry ? { url: origin + localPath(path, locale).replace(/^\/$/, ""), ...entry } : []));
  return [...entries(koreanPages, "ko"), ...entries(englishPages, "en")];
}
