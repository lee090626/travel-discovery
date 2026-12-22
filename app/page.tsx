import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { SearchForm } from "@/components/astryx-search-form";
import { RecentVisits } from "@/components/recent-visits";
import { CollectionCard, FeaturedPlace, PlaceList, RegionCard, SectionHeading, ThemePill } from "@/components/travel-ui";
import { getCollections } from "@/lib/collections";
import { getAllTravelItems, getAvailableRegions, getListedThemeGroups, groupEventsByDate } from "@/lib/travel";
import { JsonLd, homeJsonLd, pageMetadata } from "@/lib/seo";

const HOME_TITLE = "뽈뽈 | 국내 여행지 추천과 이번 주말 축제";

export async function generateMetadata(): Promise<Metadata> {
  const [regions, items] = await Promise.all([getAvailableRegions(), getAllTravelItems()]);
  const events = items.filter((item) => item.contentTypeId === "15").length;
  const metadata = pageMetadata(
    HOME_TITLE,
    "전국 " + regions.length + "개 시·도의 국내 여행지 " + (items.length - events).toLocaleString("ko-KR") + "곳과 진행 중이거나 예정된 축제·행사 " + events + "개를 지역과 테마로 찾아보세요. 한국관광공사 정보를 매일 새로 받아요.",
    "/",
  );
  return { ...metadata, title: { absolute: HOME_TITLE } };
}

export default async function HomePage() {
  const [regions, items, collections] = await Promise.all([getAvailableRegions(), getAllTravelItems(), getCollections()]);
  const weekendEvents = groupEventsByDate(items).weekend;
  const placeCount = items.filter((item) => item.contentTypeId !== "15").length;
  const themes = getListedThemeGroups(items);
  const recommendation = items.find((item) => item.id === "anmok-beach")
    || items.find((item) => item.themeSlug === "nature")
    || items[0];

  return (
    <div className="page-container home-page">
      <JsonLd data={homeJsonLd()} />
      <section className="hero">
        <div className="hero-copy">
          <img className="hero-mascot" src="/images/mascot.webp" alt="여행 가방을 멘 마스코트 뽈뽈이" width={96} height={96} />
          <Heading level={1}>이번 주말,<br />어디로 뽈뽈 가볼까요?</Heading>
          <Text as="p" className="hero-description">관광지 {placeCount.toLocaleString("ko-KR")}곳과 축제 일정을 모았어요.</Text>
          <SearchForm variant="hero" />
          {/* 처음 온 사람이 첫 화면에서 이 사이트로 할 수 있는 일을 전부 보게 한다. */}
          <nav className="hero-doors" aria-label="둘러보기">
            {weekendEvents.length ? <ThemePill href="/events" label={"이번 주말 축제 " + weekendEvents.length + "개"} /> : null}
            <ThemePill href="/regions" label={regions.length + "개 지역별로"} />
            {themes.length ? <ThemePill href="/themes" label={themes.length + "가지 테마별로"} /> : null}
            {collections.length ? <ThemePill href="/collections" label={"골라 둔 모음 " + collections.length + "개"} /> : null}
          </nav>
        </div>
        {recommendation ? <FeaturedPlace item={recommendation} /> : null}
      </section>

      <RecentVisits />

      {weekendEvents.length ? (
        <section className="content-section rail">
          <SectionHeading title="이번 주말 축제·행사" href="/events" linkLabel={weekendEvents.length + "개 모두 보기"} />
          <PlaceList items={weekendEvents.slice(0, 4)} hideTheme />
        </section>
      ) : null}

      {collections.length ? (
        <section className="content-section">
          <SectionHeading title="뽈뽈이가 고른 모음" href="/collections" linkLabel="모음 전체" />
          <div className="region-grid collection-grid">
            {collections.slice(0, 4).map(({ collection, items: collectionItems }, index) => (
              <CollectionCard key={collection.slug} index={index} slug={collection.slug} title={collection.title} summary={collection.summary} count={collectionItems.length} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="content-section">
        <SectionHeading title="어느 지역으로 갈까요?" />
        <div className="region-grid">
          {regions.map((region, index) => (
            <RegionCard
              key={region.slug}
              index={index}
              region={region}
              count={items.filter((item) => item.regionSlug === region.slug).length}
            />
          ))}
        </div>
      </section>

      {themes.length ? (
        <section className="content-section">
          <SectionHeading title="어떤 여행이 끌려요?" />
          <div className="theme-pills">
            {themes.map(({ theme }) => (
              <ThemePill key={theme.slug} theme={theme} href={"/themes/" + theme.slug} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
