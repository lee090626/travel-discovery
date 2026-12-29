import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { Block, listing, type Page, placePage } from "@/components/page";
import { RecentVisits, VisitRecorder } from "@/components/recent-visits";
import { SearchForm, SearchResults } from "@/components/search";
import type { Suggestion } from "@/components/suggest";
import { AffiliateLinks, type CardData, CardGrid, JsonLd, Mascot, Pills, PlaceList, RegionStayLinks, Section } from "@/components/ui";
import collectionList from "@/data/collections.json";
import { homeJsonLd, NOINDEX, pageMetadata, SITE_DESCRIPTION } from "@/lib/seo";
import { countLabel, eventsSummary, regionSummary, regionThemeSummary, themeSummary } from "@/lib/summary";
import { cityName, getAllTravelItems, getEndedEventItems, getListedEventMonths, getListedThemes, getRegion, getTheme, getTravelPage, groupEventsByDate, inRegion, MIN_LISTED, REGIONS, type TravelItem } from "@/lib/travel";

const all = getAllTravelItems();
const places = all.filter((item) => item.contentTypeId !== "15");
const { saturday, sunday, weekend, nextMonth } = groupEventsByDate(all);
const BY_REGION = { name: "지역별", path: "/regions" };
const BY_THEME = { name: "테마별", path: "/themes" };
const EVENTS = { name: "이번 주말 행사", path: "/events" };
const COLLECTIONS = { name: "여행지 모음", path: "/collections" };
const DAILY = " 한국관광공사 정보를 매일 새로 받아요.";

// 페이지, 사이트맵, llms.txt가 함께 쓰는 목록.
export const months = getListedEventMonths(all);
export const themes = getListedThemes(all);
export const regions = REGIONS.map((region) => {
  const items = inRegion(all, region.slug);
  const groups = getListedThemes(items);
  return { region, items, groups, summary: regionSummary(region.name, groups.map(({ theme, items: { length: count } }) => ({ name: theme.name, count })), items) };
}).filter(({ items }) => items.length);
/** 직접 고른 모음. 스냅샷에서 빠진 장소는 자동으로 제외되고, 3곳 미만이면 숨긴다. */
export const collections = collectionList
  .map((collection) => ({ ...collection, items: collection.itemIds.flatMap((id) => all.find((item) => item.id === id) ?? []) }))
  .filter(({ items }) => items.length >= 3);

const regionCards: CardData[] = regions.map(({ region, items }) => ({ href: "/regions/" + region.slug, title: region.name, count: items.length + "곳" }));
const collectionCards: CardData[] = collections.map(({ slug, title, summary, items }) => ({ href: "/collections/" + slug, title, summary, count: items.length + "곳" }));
const regionsOf = (items: TravelItem[]) => [...new Set(items.map((item) => item.regionSlug))].map(getRegion);
/** 장소가 많은 지역부터 묶는다. */
const byRegion = (items: TravelItem[]) => REGIONS.map((region) => ({ region, items: inRegion(items, region.slug) })).filter((group) => group.items.length).sort((a, b) => b.items.length - a.items.length);
const last = (index: number, list: unknown[]) => (index === list.length - 1 ? "last-section" : "");

/** 홈 첫 화면에서 바로 여는 목록. 이번 주말 행사가 없으면 곧 시작하는 행사, 그것도 없으면 여행지. */
const soon = [
  { title: "이번 주말 축제·행사", href: "/events", items: weekend },
  { title: "한 달 안에 시작하는 축제", href: "/events", items: nextMonth },
  { title: "추천 여행지", href: "/themes", items: places },
].find(({ items }) => items.length);

const HOME_TITLE = "뽈뽈 | 국내 여행지 추천과 이번 주말 축제";
const home: Page = {
  path: "/",
  metadata: {
    ...pageMetadata(HOME_TITLE, "전국 " + regions.length + "개 시·도의 국내 여행지 " + places.length.toLocaleString("ko-KR") + "곳과 진행 중이거나 예정된 축제·행사 " + (all.length - places.length) + "개를 지역과 테마로 찾아보세요." + DAILY, "/"),
    title: { absolute: HOME_TITLE },
  },
  sitemap: { changeFrequency: "weekly", priority: 1 },
  body: () => (
    <div className="page-container home-page">
      <JsonLd data={homeJsonLd("ko", SITE_DESCRIPTION)} />
      <section className="hero">
        <div className="hero-copy">
          <header>
            <img className="hero-mascot" src="/images/mascot.webp" alt="여행 가방을 멘 마스코트 뽈뽈이" width={96} height={96} />
            <Heading level={1}>이번 주말,<br />어디로 뽈뽈 가볼까요?</Heading>
          </header>
          <SearchForm hero />
          <RecentVisits />
          {/* 지역과 테마는 목록 화면을 거치지 않고 여기서 바로 고른다. */}
          <nav className="hero-doors" aria-label="둘러보기">
            <Pills links={[
              ...(weekend.length ? [{ href: "/events", label: "이번 주말 축제 " + weekend.length + "개" }] : []),
              { href: "/collections", label: "골라 둔 모음 " + collections.length + "개" },
            ]} />
            <Link className="text-link" href="/regions">{regions.length}개 지역별로<Icon name="arrow" size={15} /></Link>
            <div className="region-picker"><Pills links={regions.map(({ region }) => ({ href: "/regions/" + region.slug, label: region.shortName }))} /></div>
            <Link className="text-link" href="/themes">{themes.length}가지 테마별로<Icon name="arrow" size={15} /></Link>
            <Pills links={themes.map(({ theme }) => ({ href: "/themes/" + theme.slug, label: theme.name }))} />
          </nav>
        </div>
        {soon ? <Section className="hero-panel compact" title={soon.title} href={soon.href} linkLabel="모두 보기"><PlaceList items={soon.items.slice(0, 4)} listId="soon" hideTheme /></Section> : null}
      </section>
      <Section title="뽈뽈이가 고른 모음" href="/collections" linkLabel="모음 전체"><CardGrid cards={collectionCards.slice(0, 4)} /></Section>
    </div>
  ),
};

const search: Page = {
  path: "/search",
  metadata: { title: "여행지 검색", description: "지역이나 여행지 이름으로 국내 관광 정보를 검색해 보세요.", robots: NOINDEX },
  body: () => (
    <div className="page-container listing-page">
      <header className="page-intro">
        <Mascot name="mascot-search" />
        <div>
          <Heading level={1}>어디를 찾고 있나요?</Heading>
          <Text as="p">장소 이름과 주소, 소개글 속 단어까지 찾아요.</Text>
        </div>
      </header>
      {/* 검색어는 브라우저에서 읽으므로, 그 전에도 검색 폼이 HTML과 첫 화면에 보이게 한다. */}
      <Suspense fallback={<SearchForm restoreDraft={false} />}><SearchResults /></Suspense>
      <noscript><Text as="p" className="search-hint">검색은 자바스크립트가 켜져 있어야 동작해요. <a href="/regions">지역</a>이나 <a href="/themes">테마</a>에서 골라 보세요.</Text></noscript>
    </div>
  ),
};

const regionIndex = listing({
  title: "지역별 국내 여행지", name: "지역별", jsonDescription: "", crumbs: [BY_REGION], entries: regions.map(({ region }) => ({ name: region.name, path: "/regions/" + region.slug })),
  description: regions.map(({ region }) => region.shortName).join(", ") + " " + regions.length + "개 시·도의 여행지와 축제·행사 " + all.length.toLocaleString("ko-KR") + "곳을 지역별로 둘러보세요.",
  sitemap: { priority: 0.8 },
  mascot: "mascot-map", heading: <>지역을 고르면,<br />여행이 조금 쉬워져요.</>, lead: regions.length + "개 시·도 가운데 골라 보세요.",
  content: () => <Section label="지역 목록"><CardGrid cards={regionCards} /></Section>,
});

/** 지역 페이지와, 그 지역에서 장소가 충분한 테마마다 한 페이지씩. */
const regionPages = regions.flatMap(({ region, items, groups, summary }) => {
  const path = "/regions/" + region.slug;
  const crumbs = [BY_REGION, { name: region.name, path }];
  const themePills = (current?: string) => (
    <section className="page-tabs" aria-labelledby="region-theme-nav">
      <Heading level={2} id="region-theme-nav" className="visually-hidden">테마로 좁혀보기</Heading>
      <Pills links={[{ href: path, label: "전체", current: !current }, ...groups.map(({ theme }) => ({ href: path + "/" + theme.slug, label: theme.name, current: theme.slug === current }))]} />
    </section>
  );
  const page = (shown: TravelItem[], current?: string) => () => (
    <>
      {themePills(current)}
      <Section className="last-section" label="장소 목록"><PlaceList items={shown} hideRegion hideTheme={Boolean(current)} /></Section>
      <AffiliateLinks region={region} />
    </>
  );
  const name = region.shortName + " 가볼만한 곳";
  const description = (region.summary ? region.summary + " " : "") + summary;
  return [
    listing({
      title: name + " · 여행지 추천", name, crumbs, items, description, about: description,
      banner: true, mascot: "mascot-map", heading: name, share: name + " 여행지", content: page(items),
    }),
    ...groups.map(({ theme, items: themeItems }) => {
      const heading = region.shortName + " " + theme.label;
      const themeDescription = regionThemeSummary(region.name, theme.label, themeItems);
      return listing({
        title: heading + " " + countLabel(themeItems), name: heading, crumbs: [...crumbs, { name: theme.name, path: path + "/" + theme.slug }], items: themeItems, description: themeDescription, about: themeDescription,
        sitemap: { priority: 0.6 }, banner: true, mascot: "mascot-map", heading, share: heading + " 여행지", content: page(themeItems, theme.slug),
      });
    }),
  ];
});

const themeIndex = listing({
  title: "테마별 국내 여행지", name: "테마별", jsonDescription: "", crumbs: [BY_THEME], entries: themes.map(({ theme }) => ({ name: theme.name, path: "/themes/" + theme.slug })),
  description: themes.map(({ theme, items }) => theme.name + " " + countLabel(items)).join(", ") + ". 관심 있는 테마로 국내 여행지를 찾아보세요.",
  sitemap: { priority: 0.8 },
  mascot: "mascot-camera", heading: <>지금 끌리는<br />테마부터 찾아봐요.</>, lead: "한국관광공사 분류 가운데 장소가 충분한 " + themes.length + "개 테마만 열어 두었어요.",
  content: () => (
    <Section className="last-section" label="테마 목록">
      <div className="region-grid">
        {themes.map(({ theme, items }) => (
          <Link key={theme.slug} className="region-card theme-card" href={"/themes/" + theme.slug}>
            <span className="theme-icon"><Icon name={theme.icon} size={23} /></span>
            <span className="region-card-copy"><strong>{theme.name}</strong><span>{regionsOf(items).length}개 지역 · {items.length}곳</span></span>
            <Icon name="arrow" size={18} />
          </Link>
        ))}
      </div>
    </Section>
  ),
});

const themePages = themes.map(({ theme, items }) => {
  // 전국 목록을 한 페이지에 다 실으면 HTML이 3MB까지 커져 검색엔진이 뒷부분을 읽지 않는다.
  // 지역마다 여섯 곳만 보여 주고 나머지는 지역·테마 페이지로 잇는다.
  const sections = byRegion(items).map((section) => ({ ...section, shown: section.items.slice(0, 6) }));
  const description = theme.description + " " + themeSummary(items);
  return listing({
    title: "전국 " + theme.label + " " + countLabel(items), name: "전국 " + theme.label, crumbs: [BY_THEME, { name: theme.name, path: "/themes/" + theme.slug }],
    items, entries: sections.flatMap(({ shown }) => shown.map(({ id, title }) => ({ name: title, path: "/places/" + id }))), description, about: description,
    sitemap: { priority: 0.6 }, mascot: "mascot", heading: <>{theme.name}<br />여행지를 찾아봐요.</>, share: theme.name + " 여행지",
    content: () => sections.map(({ region, items: regionItems, shown }, index) => {
      // 지역·테마 페이지는 장소가 충분할 때만 있으므로, 없으면 링크하지 않는다.
      const href = regionItems.length >= MIN_LISTED ? "/regions/" + region.slug + "/" + theme.slug : undefined;
      return <Section key={region.slug} className={last(index, sections)} title={region.name} titleHref={href} href={href} linkLabel={countLabel(regionItems) + " 모두 보기"}><PlaceList items={shown} listId={region.slug} hideRegion hideTheme /></Section>;
    }),
  });
});

const shortDate = (key: string) => Number(key.slice(4, 6)) + "월 " + Number(key.slice(6, 8)) + "일";
const weekendLabel = shortDate(saturday) + "–" + shortDate(sunday);
const weekendSummary = eventsSummary("이번 주말(" + weekendLabel + ")", weekend);
/** 주말과 달을 한 번에 오가는 탭. 행사 화면 모두의 맨 위에 있다. */
const eventTabs = (current?: string) => (
  <nav className="page-tabs" aria-label="기간별 행사">
    <Pills links={[{ href: "/events", label: "이번 주말 " + weekend.length, current: !current }, ...months.map(({ month, items }) => ({ href: "/events/" + month, label: Number(month.slice(5)) + "월 " + items.length, current: month === current }))]} />
  </nav>
);
const events = listing({
  title: "이번 주말 축제 (" + weekendLabel + ") · 전국 행사 일정", name: "이번 주말 축제·행사", crumbs: [EVENTS], items: [...weekend, ...nextMonth], description: weekendSummary,
  sitemap: { changeFrequency: "daily", priority: 0.8 },
  mascot: "mascot", heading: <>이번 주말엔<br />어디서 축제가 열릴까요?</>, about: weekendSummary + DAILY, share: "이번 주말 축제·행사",
  content: () => (
    <>
      {eventTabs()}
      <Section title={weekendLabel} description={weekend.length + "개"}>
        {weekend.length ? <PlaceList items={weekend} listId="weekend" hideTheme /> : <Text as="p">이 날짜에 열리는 행사가 아직 없어요.</Text>}
        <RegionStayLinks regions={regionsOf(weekend)} />
      </Section>
      <AffiliateLinks stay={!weekend.length} />
      <Section className="last-section" title="한 달 안에 시작" description={nextMonth.length + "개"}>
        {nextMonth.length ? <PlaceList items={nextMonth} listId="next-month" hideTheme /> : <Text as="p">새로 시작하는 행사가 아직 없어요.</Text>}
      </Section>
    </>
  ),
});

const monthPages = months.map(({ month, label, items }) => {
  const summary = eventsSummary(label, items);
  const groups = byRegion(items);
  return listing({
    title: label + " 전국 축제·행사 일정", name: label + " 축제·행사", crumbs: [EVENTS, { name: label, path: "/events/" + month }], items, description: summary,
    sitemap: { changeFrequency: "daily" }, mascot: "mascot", heading: <>{label}<br />축제·행사</>, about: summary + DAILY, share: label + " 축제·행사",
    content: () => (
      <>
        {eventTabs(month)}
        {groups.map(({ region, items: regionItems }, index) => <Section key={region.slug} className={last(index, groups)} title={region.name} titleHref={"/regions/" + region.slug} description={regionItems.length + "개"}><PlaceList items={regionItems} listId={region.slug} hideRegion hideTheme /></Section>)}
        <RegionStayLinks regions={groups.map(({ region }) => region)} />
        <AffiliateLinks stay={false} />
      </>
    ),
  });
});

const collectionIndex = listing({
  title: "뽈뽈이가 고른 여행지 모음", name: "여행지 모음", jsonDescription: "", crumbs: [COLLECTIONS], entries: collections.map(({ title, slug }) => ({ name: title, path: "/collections/" + slug })),
  description: "비 오는 날 갈 만한 곳, 걷기 좋은 역사 산책길처럼 상황별로 골라 둔 국내 여행지 모음이에요.",
  sitemap: { priority: 0.8 },
  mascot: "mascot-map", heading: <>뽈뽈이가 골라 둔<br />여행지 모음이에요.</>, lead: "비 오는 날, 아이와 가는 날처럼 상황에 맞춰 " + collections.length + "가지로 묶었어요.",
  content: () => <Section className="last-section" label="모음 목록"><CardGrid cards={collectionCards} /></Section>,
});

const collectionPages = collections.map(({ slug, title, summary, intro, tip, items }) => listing({
  title, jsonDescription: intro, crumbs: [COLLECTIONS, { name: title, path: "/collections/" + slug }], items, description: summary + " " + items.map((item) => item.title).join(", ") + "까지 " + items.length + "곳이에요.",
  mascot: "mascot", heading: title, lead: intro, about: "뽈뽈이의 팁 · " + tip, share: title,
  content: () => (
    <>
      <Section className="last-section" label={items.length + "곳"}><PlaceList items={items} /></Section>
      <AffiliateLinks region={getRegion(items[0].regionSlug)} />
    </>
  ),
}));

const placePages = [...all, ...getEndedEventItems()].flatMap(({ id }) => {
  const { item, ended } = getTravelPage(id) ?? {};
  if (!item) return [];
  const { title, regionSlug, regionName, themeSlug, imageUrl } = item;
  const theme = getTheme(themeSlug).name;
  const cards = collectionCards.filter((_, index) => collections[index].itemIds.includes(id));
  return placePage({
    item, ended: Boolean(ended), all, isRelated: (other) => other.regionSlug === regionSlug && other.themeSlug === themeSlug, relatedTitle: regionName + "의 다른 " + theme,
    facts: [{ label: "주소", value: item.address }, { label: "문의", value: item.telephone }],
    endedNote: <>이 행사는 끝났어요. <Link href="/events">지금 열리는 행사</Link> 또는 <Link href={"/regions/" + regionSlug}>{regionName}의 다른 여행지</Link>를 둘러보세요.</>,
    actions: [{ kind: "stay", icon: "bed", label: "숙소 · 광고", href: getRegion(regionSlug).stayUrl, ad: true }],
    offers: <AffiliateLinks region={getRegion(regionSlug)} />,
    before: <VisitRecorder visit={{ id, title, regionSlug, regionName, imageUrl, eventEnd: item.eventEndDate || undefined }} />,
    after: cards.length ? <Block title="이 장소가 담긴 모음"><CardGrid cards={cards} /></Block> : null,
  });
});

export const koreanPages: Page[] = [home, search, regionIndex, themeIndex, collectionIndex, events, ...collectionPages, ...regionPages, ...themePages, ...monthPages, ...placePages];

/** 검색창에 입력하는 동안 바로 갈 곳을 보여 주는 목록([이름, 덧붙임, 주소]). 앞에 있을수록 먼저 나온다. */
export const suggestions: Suggestion[] = [
  ...regions.flatMap(({ region, items, groups }) => [
    [region.shortName + " 가볼만한 곳", items.length + "곳", "/regions/" + region.slug] as Suggestion,
    ...groups.map(({ theme, items: { length } }) => [region.shortName + " " + theme.label, length + "곳", "/regions/" + region.slug + "/" + theme.slug] as Suggestion),
  ]),
  ...themes.map(({ theme, items }) => ["전국 " + theme.label, items.length + "곳", "/themes/" + theme.slug] as Suggestion),
  ...collections.map(({ title, slug, items }) => [title, "모음 " + items.length + "곳", "/collections/" + slug] as Suggestion),
  ...all.map((item) => [item.title, [item.regionName, cityName(item)].filter(Boolean).join(" "), "/places/" + item.id] as Suggestion),
];
