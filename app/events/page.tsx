import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { AffiliateLink, Breadcrumbs, RegionStayLinks, PlaceList, SectionHeading, ThemePill } from "@/components/travel-ui";
import { getAllTravelItems, getListedEventMonths, groupEventsByDate, monthLabel } from "@/lib/travel";
import { JsonLd, listingJsonLd, pageMetadata } from "@/lib/seo";
import { ShareButton } from "@/components/share-button";

function shortDate(dateKey: string) {
  return Number(dateKey.slice(4, 6)) + "월 " + Number(dateKey.slice(6, 8)) + "일";
}

export function generateMetadata(): Metadata {
  const { saturday, sunday } = groupEventsByDate([]);
  return pageMetadata(
    "이번 주말 축제 (" + shortDate(saturday) + "–" + shortDate(sunday) + ") · 전국 행사 일정",
    "이번 주말에 열리는 전국 축제와 행사, 앞으로 한 달 안에 시작하는 행사를 날짜순으로 모았어요.",
    "/events",
  );
}

export default async function EventsPage() {
  const items = await getAllTravelItems();
  const { saturday, sunday, weekend, nextMonth } = groupEventsByDate(items);
  const months = getListedEventMonths(items);
  const weekendRegions = [...new Map(weekend.map((item) => [item.regionSlug, { slug: item.regionSlug, name: item.regionName }])).values()];

  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd("이번 주말 축제·행사", [...weekend, ...nextMonth], [{ name: "이번 주말 행사", path: "/events" }])} />
      <Breadcrumbs items={[{ label: "이번 주말 행사" }]} />
      <header className="page-intro">
        <img className="intro-mascot" src="/images/mascot.webp" alt="뽈뽈이" width={160} height={160} />
        <Heading level={1}>이번 주말엔<br />어디서 축제가 열릴까요?</Heading>
        <Text as="p">한국관광공사 행사 정보를 매일 새로 받아 날짜순으로 정리해요.</Text>
        <ShareButton title="이번 주말 축제·행사" />
      </header>
      {months.length ? (
        <nav className="content-section" aria-label="월별 행사">
          <SectionHeading title="월별 일정" />
          <div className="theme-pills">
            {months.map(({ month, items: monthItems }) => (
              <ThemePill key={month} href={"/events/" + month} label={monthLabel(month) + " · " + monthItems.length + "개"} />
            ))}
          </div>
        </nav>
      ) : null}
      <section className="content-section">
        <SectionHeading title={shortDate(saturday) + "–" + shortDate(sunday)} description={weekend.length + "개"} />
        {weekend.length ? <PlaceList items={weekend} listId="weekend" hideTheme /> : <Text as="p">이 날짜에 열리는 행사가 아직 없어요.</Text>}
        <RegionStayLinks regions={weekendRegions} />
      </section>
      <AffiliateLink showStay={!weekendRegions.length} />
      <section className="content-section last-section">
        <SectionHeading title="한 달 안에 시작" description={nextMonth.length + "개"} />
        {nextMonth.length ? <PlaceList items={nextMonth} listId="next-month" hideTheme /> : <Text as="p">새로 시작하는 행사가 아직 없어요.</Text>}
      </section>
    </div>
  );
}
