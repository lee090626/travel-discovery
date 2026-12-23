import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Breadcrumbs, ThemeCard } from "@/components/travel-ui";
import { getAllTravelItems, getListedThemeGroups } from "@/lib/travel";
import { countLabel } from "@/lib/summary";
import { JsonLd, listingJsonLd, pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const themes = getListedThemeGroups(await getAllTravelItems());
  return pageMetadata(
    "테마별 국내 여행지",
    themes.map(({ theme, items }) => theme.name + " " + countLabel(items)).join(", ") + ". 관심 있는 테마로 국내 여행지를 찾아보세요.",
    "/themes",
  );
}

export default async function ThemesPage() {
  const items = await getAllTravelItems();
  const themes = getListedThemeGroups(items);
  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd({ name: "테마별", entries: themes.map(({ theme }) => ({ name: theme.name, path: "/themes/" + theme.slug })), crumbs: [{ name: "테마별", path: "/themes" }] })} />
      <Breadcrumbs items={[{ label: "테마별" }]} />
      <header className="page-intro">
        <img className="intro-mascot" src="/images/mascot-camera.webp" alt="카메라를 든 뽈뽈이" width={160} height={160} />
        <Heading level={1}>지금 끌리는<br />테마부터 찾아봐요.</Heading>
        <Text as="p">한국관광공사 분류 가운데 장소가 충분한 {themes.length}개 테마만 열어 두었어요.</Text>
      </header>
      <section className="content-section last-section" aria-label="테마 목록">
        <div className="theme-grid theme-grid-large">
          {themes.map(({ theme, items: themeItems }) => (
            <ThemeCard
              key={theme.slug}
              theme={theme}
              count={themeItems.length}
              regionCount={new Set(themeItems.map((item) => item.regionSlug)).size}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
