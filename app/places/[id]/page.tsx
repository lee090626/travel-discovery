import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { AffiliateLink, Breadcrumbs, CollectionCard, PlaceGallery, PlaceList, SourceNote } from "@/components/travel-ui";
import { Icon } from "@/components/icons";
import { ShareButton } from "@/components/share-button";
import { getCollections } from "@/lib/collections";
import { eventPeriod, getAllTravelItems, getEndedEventItems, getTheme, getTravelPage } from "@/lib/travel";
import { JsonLd, canonicalUrl, faqJsonLd, pageMetadata, parseUpdatedAt, placeFaq } from "@/lib/seo";

type PageProps = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  const [items, ended] = await Promise.all([getAllTravelItems(), getEndedEventItems()]);
  return [...items, ...ended].map((item) => ({ id: item.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const page = await getTravelPage(id);
  if (!page) return pageMetadata("여행지 정보", "출처가 있는 국내 여행 정보를 확인해 보세요.", "/places");
  const { item, ended } = page;
  const description = item.description || item.address || item.title + "의 관광 정보를 확인해 보세요.";
  const title = item.regionName ? item.title + " - " + item.regionName + " 여행 정보" : item.title;
  const metadata = pageMetadata(ended ? "[종료] " + title : title, description, "/places/" + id, item.imageUrl);
  // 끝난 행사는 404 대신 noindex로 검색 결과에서 자연스럽게 빠지게 한다.
  return ended ? { ...metadata, robots: { index: false, follow: true } } : metadata;
}

export default async function PlacePage({ params }: PageProps) {
  const { id } = await params;
  const page = await getTravelPage(id);
  if (!page) notFound();
  const { item, ended } = page;

  const theme = getTheme(item.themeSlug);
  const [allItems, collections] = await Promise.all([getAllTravelItems(), getCollections()]);
  const inCollections = collections.filter((group) => group.items.some((entry) => entry.id === item.id));
  // 같은 지역·테마 장소를 현재 장소 다음 순서부터 골라, 페이지마다 서로 다른 장소로 링크가 퍼지게 한다.
  const peers = allItems.filter((entry) => entry.regionSlug === item.regionSlug && entry.themeSlug === item.themeSlug);
  const start = peers.findIndex((entry) => entry.id === item.id) + 1;
  const related = [...peers.slice(start), ...peers.slice(0, start)].filter((entry) => entry.id !== item.id).slice(0, 4);
  const period = eventPeriod(item);
  const url = canonicalUrl("/places/" + item.id);
  const isEvent = item.contentTypeId === "15";
  const isoDate = (v?: string) => (v && v.length === 8 ? v.slice(0, 4) + "-" + v.slice(4, 6) + "-" + v.slice(6, 8) : undefined);
  const faq = placeFaq(item, theme?.name, period || undefined);
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": isEvent ? "Event" : "TouristAttraction",
      name: item.title,
      description: item.description,
      image: item.imageUrl,
      url,
      ...(isEvent
        ? { startDate: isoDate(item.eventStartDate), endDate: isoDate(item.eventEndDate), location: { "@type": "Place", name: item.title, address: item.address } }
        : { address: item.address }),
      dateModified: parseUpdatedAt(item.updatedAt)?.toISOString(),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { name: "지역별", path: "/regions" },
        ...(item.regionSlug ? [{ name: item.regionName, path: "/regions/" + item.regionSlug }] : []),
        { name: item.title, path: "/places/" + item.id },
      ].map((crumb, index) => ({ "@type": "ListItem", position: index + 1, name: crumb.name, item: canonicalUrl(crumb.path) })),
    },
    faqJsonLd(faq),
  ];
  return (
    <div className="page-container detail-page">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[
        { label: "지역별", href: "/regions" },
        ...(item.regionSlug ? [{ label: item.regionName, href: "/regions/" + item.regionSlug }] : []),
        { label: item.title },
      ]} />
      <article>
        <header className="detail-heading">
          <div className="detail-tags">
            {item.regionName ? <span className="tag-region">{item.regionName}</span> : null}
            {theme ? <span className="tag-theme">{theme.name}</span> : null}
            {period ? <span>{period}</span> : null}
          </div>
          <Heading level={1}>{item.title}</Heading>
          <ShareButton title={item.title} text={period ? item.title + " (" + period + ")" : undefined} />
        </header>
        {ended ? (
          <div className="planning-note ended-notice" role="status">
            <span className="planning-note-icon"><Icon name="landmark" size={18} /></span>
            <Text as="p">
              이 행사는 끝났어요. <Link href="/events">지금 열리는 행사</Link>
              {item.regionSlug ? <> 또는 <Link href={"/regions/" + item.regionSlug}>{item.regionName}의 다른 여행지</Link></> : null}를 둘러보세요.
            </Text>
          </div>
        ) : null}
        <PlaceGallery item={item} />
        <div className="detail-body">
          {item.description ? <Text as="p" className="detail-description">{item.description}</Text> : null}
          <div className="detail-cards">
          {item.address || item.telephone || item.homepageUrl || item.visitInfo?.length ? (
            <section className="place-facts" aria-labelledby="place-facts-title">
              <Heading level={2} id="place-facts-title">방문 정보</Heading>
              <dl>
                {item.address ? <div><dt>주소</dt><dd>{item.address}</dd></div> : null}
                {item.telephone ? <div><dt>문의</dt><dd>{item.telephone}</dd></div> : null}
                {item.homepageUrl ? (
                  <div>
                    <dt>공식 홈페이지</dt>
                    <dd><Link href={item.homepageUrl} target="_blank" rel="noopener noreferrer" isExternalLink>홈페이지 열기</Link></dd>
                  </div>
                ) : null}
                {item.visitInfo?.map((fact) => (
                  <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>
                ))}
              </dl>
            </section>
          ) : null}
          <section className="place-facts place-faq" aria-labelledby="place-faq-title">
            <Heading level={2} id="place-faq-title">자주 묻는 질문</Heading>
            <dl>
              {faq.map((entry) => (
                <div key={entry.question}><dt>{entry.question}</dt><dd>{entry.answer}</dd></div>
              ))}
            </dl>
          </section>
          </div>
          <AffiliateLink regionSlug={item.regionSlug} regionName={item.regionName} />
          <div className="planning-note">
            <span className="planning-note-icon"><Icon name="landmark" size={18} /></span>
            <Text as="p">방문 시간과 이용 정보는 바뀔 수 있어요. 출발 전에 원문 안내를 확인해 주세요.</Text>
          </div>
          <SourceNote item={item} />
          {inCollections.length ? (
            <section className="content-section" aria-labelledby="place-collections-title">
              <Heading level={2} id="place-collections-title">이 장소가 담긴 모음</Heading>
              <div className="region-grid collection-grid">
                {inCollections.map(({ collection, items }, index) => (
                  <CollectionCard key={collection.slug} slug={collection.slug} title={collection.title} summary={collection.summary} count={items.length} index={index} />
                ))}
              </div>
            </section>
          ) : null}
          {related.length ? (
            <section className="content-section" aria-labelledby="place-related-title">
              <Heading level={2} id="place-related-title">{(item.regionName ? item.regionName + "의 다른 " : "다른 ") + (theme?.name || "여행지")}</Heading>
              <PlaceList items={related} />
            </section>
          ) : null}
        </div>
      </article>
    </div>
  );
}
