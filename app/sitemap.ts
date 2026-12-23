import type { MetadataRoute } from "next";
import { getSiteOrigin, latestUpdate, parseUpdatedAt } from "@/lib/seo";
import { getEnglishPages, getEnglishPlace } from "@/lib/en-travel";
import { getCollections } from "@/lib/collections";
import { getAllTravelItems, getAvailableRegions, getListedEventMonths, getRegionItems, getListedThemeGroups } from "@/lib/travel";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getSiteOrigin();
  if (!origin) return [];

  const [regions, items, collections] = await Promise.all([getAvailableRegions(), getAllTravelItems(), getCollections()]);
  const regionGroups = await Promise.all(regions.map(async (region) => ({
    region,
    items: await getRegionItems(region.slug),
  })));
  const routes: MetadataRoute.Sitemap = [
    { url: origin, changeFrequency: "weekly", priority: 1 },
    { url: origin + "/regions", changeFrequency: "weekly", priority: 0.8 },
    { url: origin + "/themes", changeFrequency: "weekly", priority: 0.8 },
    { url: origin + "/collections", changeFrequency: "weekly", priority: 0.8 },
    { url: origin + "/events", changeFrequency: "daily", priority: 0.8 },
    ...collections.map(({ collection, items: collectionItems }) => ({ url: origin + "/collections/" + collection.slug, lastModified: latestUpdate(collectionItems), changeFrequency: "weekly" as const, priority: 0.7 })),
  ];

  for (const { region, items: regionItems } of regionGroups) {
    routes.push({
      url: origin + "/regions/" + region.slug,
      lastModified: latestUpdate(regionItems),
      changeFrequency: "weekly",
      priority: 0.7,
    });

    for (const { theme, items: themeItems } of getListedThemeGroups(regionItems)) {
      routes.push({
        url: origin + "/regions/" + region.slug + "/" + theme.slug,
        lastModified: latestUpdate(themeItems),
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }

  for (const { theme, items: themeItems } of getListedThemeGroups(items)) {
    routes.push({
      url: origin + "/themes/" + theme.slug,
      lastModified: latestUpdate(themeItems),
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  for (const { month, items: monthItems } of getListedEventMonths(items)) {
    routes.push({ url: origin + "/events/" + month, lastModified: latestUpdate(monthItems), changeFrequency: "daily", priority: 0.7 });
  }

  for (const item of items) {
    routes.push({
      url: origin + "/places/" + item.id,
      lastModified: parseUpdatedAt(item.updatedAt),
      images: item.imageUrl && item.imageLicense ? [item.imageUrl] : undefined,
      changeFrequency: "monthly",
      priority: 0.5,
    });
  }

  for (const path of getEnglishPages()) {
    const item = getEnglishPlace(path.replace("/en/places/", ""));
    routes.push(item
      ? { url: origin + path, lastModified: parseUpdatedAt(item.updatedAt), images: item.imageUrl && item.imageLicense ? [item.imageUrl] : undefined, changeFrequency: "monthly", priority: 0.5 }
      : { url: origin + path, changeFrequency: "weekly", priority: 0.7 });
  }

  return routes;
}
