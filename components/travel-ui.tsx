import { BreadcrumbItem, Breadcrumbs as AstryxBreadcrumbs } from "@astryxdesign/core/Breadcrumbs";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import Image from "next/image";
import { Icon } from "@/components/icons";
import { PlaceCardView } from "@/components/place-card";
import { ShowMore } from "@/components/show-more";
import type { Region, Theme, TravelItem } from "@/lib/travel";
import { eventPeriod, getTheme, updatedDate } from "@/lib/travel";
import { dateEn, type Locale, localPath, periodEn, THEME_NAMES_EN } from "@/lib/en-labels";
import { RENTAL_URL, stayUrl, tourOffer } from "@/lib/affiliate";
import { ShareButton } from "@/components/share-button";

function publicNuriLabel(license: TravelItem["imageLicense"], locale: Locale = "ko") {
  if (locale === "en") return license === "Type1" ? "KOGL Type 1" : "KOGL Type 3";
  return license === "Type1" ? "공공누리 제1유형" : "공공누리 제3유형";
}

export function FeaturedPlace({ item }: { item: TravelItem }) {
  const theme = getTheme(item.themeSlug);
  const photo = item.imageUrl && item.imageLicense
    ? { url: item.imageUrl, license: item.imageLicense }
    : undefined;
  return (
    <aside className="featured-place" aria-labelledby="featured-place-title">
      <Heading level={2} id="featured-place-title">추천 여행지</Heading>
      {/* 라이선스가 확인된 사진만 쓴다. 사진이 없으면 대신할 이미지를 만들지 않는다. */}
      {photo ? (
        <Link className="featured-image-link featured-image-licensed" href={"/places/" + item.id}>
          <Image
            src={photo.url}
            alt={item.title + " 한국관광공사 대표 사진"}
            fill
            preload
            fetchPriority="high"
            unoptimized
            sizes="(max-width: 900px) 100vw, 52vw"
          />
          <span className="image-disclosure">{"한국관광공사 · " + publicNuriLabel(photo.license)}</span>
        </Link>
      ) : null}
      <div className="featured-place-content">
        <div>
          <Heading level={3}>{item.title}</Heading>
          <Text as="p" className="featured-place-meta">{item.regionName}{theme ? " · " + theme.name : ""}</Text>
        </div>
        <Link className="featured-place-link" href={"/places/" + item.id}>
          <span className="visually-hidden">{item.title} </span>자세히 보기 <Icon name="arrow" size={17} />
        </Link>
      </div>
    </aside>
  );
}

export function SectionHeading({
  title,
  titleHref,
  description,
  href,
  linkLabel = "전체 보기",
}: {
  title: string;
  titleHref?: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <Heading level={2}>{titleHref ? <Link href={titleHref}>{title}</Link> : title}</Heading>
        {description ? <Text as="p">{description}</Text> : null}
      </div>
      {href ? <Link className="text-link" href={href}>{linkLabel}<Icon name="arrow" size={17} /></Link> : null}
    </div>
  );
}

const TINTS = ["tint-pink", "tint-yellow", "tint-mint", "tint-lilac"];

export function RegionCard({ region, count, index = 0 }: { region: Region; count: number; index?: number }) {
  return (
    <Link className="region-card" href={"/regions/" + region.slug}>
      <span className={"region-card-tint " + TINTS[index % TINTS.length]} aria-hidden="true" />
      <span className="region-card-copy">
        <strong>{region.name}</strong>
        <span>{count}곳</span>
      </span>
    </Link>
  );
}

export function CollectionCard({ slug, title, summary, count, index = 0 }: { slug: string; title: string; summary: string; count: number; index?: number }) {
  return (
    <Link className="region-card collection-card" href={"/collections/" + slug}>
      <span className={"region-card-tint " + TINTS[index % TINTS.length]} aria-hidden="true" />
      <span className="region-card-copy">
        <strong>{title}</strong>
        <span>{summary}</span>
        <span>{count}곳</span>
      </span>
    </Link>
  );
}

export function ThemeCard({ theme, count, regionCount }: { theme: Theme; count: number; regionCount: number }) {
  return (
    <Link className={"theme-card theme-" + theme.slug} href={"/themes/" + theme.slug}>
      <span className="theme-icon"><Icon name={theme.icon} size={23} /></span>
      <span className="theme-card-copy">
        <strong>{theme.name}</strong>
        <span>{regionCount}개 지역 · {count}곳</span>
      </span>
      <Icon name="arrow" size={18} />
    </Link>
  );
}

export function RegionStayLinks({ regions }: { regions: { slug: string; name: string }[] }) {
  if (!regions.length) return null;
  return (
    <div className="theme-pills">
      <span className="stay-links-label">광고 · 숙소</span>
      {regions.map((region) => (
        <Link key={region.slug} className="theme-pill" href={stayUrl(region.slug)} target="_blank" rel="sponsored nofollow noopener noreferrer" isExternalLink aria-label={region.name + " 숙소 (광고, 새 탭에서 열림)"}>
          {region.name} 숙소
        </Link>
      ))}
    </div>
  );
}

export function ThemePill({ theme, href, label, current }: { theme?: Theme; href: string; label?: string; current?: boolean }) {
  return (
    <Link className={"theme-pill" + (current ? " is-current" : "")} href={href} aria-current={current ? "page" : undefined}>
      {label || theme?.name}
    </Link>
  );
}

export function RegionBanner({ title, description }: { title: string; description: string }) {
  return (
    <header className="region-banner">
      <div>
        <Heading level={1}>{title}</Heading>
        <Text as="p">{description}</Text>
        <ShareButton title={title + " 여행지"} />
      </div>
      <img className="intro-mascot" src="/images/mascot-map.webp" alt="지도를 펼친 뽈뽈이" width={160} height={160} />
    </header>
  );
}

export function RegionThemeNav({ regionSlug, themes, current }: { regionSlug: string; themes: Theme[]; current?: string }) {
  if (!themes.length) return null;
  return (
    <section className="content-section compact-section" aria-labelledby="region-theme-nav">
      <Heading level={2} id="region-theme-nav" className="small-heading">테마로 좁혀보기</Heading>
      <div className="theme-pills">
        <ThemePill href={"/regions/" + regionSlug} label="전체" current={!current} />
        {themes.map((theme) => (
          <ThemePill key={theme.slug} theme={theme} href={"/regions/" + regionSlug + "/" + theme.slug} current={current === theme.slug} />
        ))}
      </div>
    </section>
  );
}

export function PlaceCard({ item, hideRegion, hideTheme, distance, locale = "ko" }: { item: TravelItem; hideRegion?: boolean; hideTheme?: boolean; distance?: string; locale?: Locale }) {
  const theme = getTheme(item.themeSlug);
  return (
    <PlaceCardView
      id={item.id}
      title={item.title}
      themeSlug={item.themeSlug}
      themeName={hideTheme ? undefined : locale === "en" ? THEME_NAMES_EN[item.themeSlug] : theme?.name}
      icon={theme?.icon}
      regionName={hideRegion ? undefined : item.regionName}
      period={locale === "en" ? periodEn(item) : eventPeriod(item)}
      distance={distance}
      href={locale === "en" ? localPath("/places/" + item.id, locale) : undefined}
      photoUrl={item.imageLicense ? item.imageUrl : undefined}
    />
  );
}

export function PlaceGallery({ item, locale = "ko" }: { item: TravelItem; locale?: Locale }) {
  const en = locale === "en";
  const cover = item.imageUrl && item.imageLicense
    ? { url: item.imageUrl, license: item.imageLicense, name: item.title }
    : undefined;
  const photos = item.photos?.length ? item.photos : cover ? [cover] : [];
  if (!photos.length) return null;
  const licenses = [...new Set(photos.slice(0, 8).map((photo) => publicNuriLabel(photo.license, locale)))].join(", ");

  return (
    <>
    <section className="detail-gallery" aria-label={item.title + (en ? " photos" : " 사진")}>
      {photos.slice(0, 8).map((photo, index) => (
        <figure className="detail-photo" key={photo.url}>
          <div className="detail-photo-image">
            <Image
              src={photo.url}
              alt={en ? item.title : photo.name ? item.title + " 사진: " + photo.name : item.title + " 관광 사진"}
              fill
              sizes="(max-width: 680px) 100vw, (max-width: 1000px) 50vw, 520px"
              // 첫 사진이 상세 페이지에서 가장 크게 보이는 요소라 늦게 불러오면 LCP가 밀린다.
              preload={index === 0}
              fetchPriority={index === 0 ? "high" : undefined}
              unoptimized
            />
          </div>
          {!en && photo.name && photo.name !== item.title ? <figcaption><span>{photo.name}</span></figcaption> : null}
        </figure>
      ))}
    </section>
    <Text as="p" className="gallery-credit">{en ? "Photo: Korea Tourism Organization" : "사진: 한국관광공사"} · {licenses}</Text>
    </>
  );
}

// 페이지나 섹션 제목이 이미 지역·테마를 말하면 hideRegion·hideTheme로 카드마다 반복하지 않는다.
export function PlaceList({ items, listId, hideRegion, hideTheme, locale }: { items: TravelItem[]; listId?: string; hideRegion?: boolean; hideTheme?: boolean; locale?: Locale }) {
  return (
    <ShowMore listId={listId} locale={locale}>
      {items.map((item) => <PlaceCard key={item.id} item={item} hideRegion={hideRegion} hideTheme={hideTheme} locale={locale} />)}
    </ShowMore>
  );
}

export function NearbyList({ entries, locale }: { entries: { item: TravelItem; km: number }[]; locale?: Locale }) {
  return (
    <ShowMore listId="nearby" locale={locale}>
      {entries.map(({ item, km }) => (
        <PlaceCard key={item.id} item={item} hideRegion locale={locale} distance={(locale === "en" ? "" : "직선거리 ") + (km < 1 ? Math.max(10, Math.round(km * 100) * 10) + "m" : km.toFixed(1) + "km") + (locale === "en" ? " away" : "")} />
      ))}
    </ShowMore>
  );
}

export function SourceNote({ item, locale = "ko" }: { item: TravelItem; locale?: Locale }) {
  const en = locale === "en";
  const updated = updatedDate(item);
  return (
    <div className="source-note">
      <span>{en ? "Source" : "정보 출처"}</span>
      <strong>{item.sourceName}</strong>
      {updated ? <span>{en ? "Updated" : "정보 수정일"} <time dateTime={updated.replace(/\./g, "-")}>{en ? dateEn(updated.replace(/\./g, "")) : updated}</time></span> : null}
      <Link href={item.sourceUrl} target="_blank" rel="noreferrer" isExternalLink>
        {en ? "View source" : "원문 확인"} <Icon name="arrow" size={15} />
      </Link>
    </div>
  );
}

// 현재 페이지 이름은 바로 아래 제목에 있으므로, 상위 경로만 보여 준다. 상위 경로가 없으면 그리지 않는다.
export function Breadcrumbs({ items, locale = "ko" }: { items: { label: string; href?: string }[]; locale?: Locale }) {
  const parents = items.filter((item) => item.href);
  if (!parents.length) return null;
  return (
    <AstryxBreadcrumbs className="breadcrumbs" label={locale === "en" ? "Breadcrumb" : "상위 경로"}>
      <BreadcrumbItem href={localPath("/", locale)}>{locale === "en" ? "Home" : "홈"}</BreadcrumbItem>
      {parents.map((item) => (
        <BreadcrumbItem key={item.label} href={item.href} isCurrent={false}>
          {item.label}
        </BreadcrumbItem>
      ))}
    </AstryxBreadcrumbs>
  );
}

export function AffiliateLink({ regionSlug, regionName, showStay = true }: { regionSlug?: string; regionName?: string; showStay?: boolean }) {
  const tour = tourOffer(regionSlug);
  const rel = "sponsored nofollow noopener noreferrer";

  return (
    <aside className="affiliate-note" aria-labelledby="affiliate-title">
      <div className="affiliate-head">
        <img src="/images/mascot-icon.webp" alt="" width={44} height={44} />
        <Heading level={2} id="affiliate-title">뽈뽈이의 여행 준비</Heading>
      </div>
      {showStay ? (
        <Link href={stayUrl(regionSlug)} target="_blank" rel={rel} isExternalLink>
          {regionName ? regionName + " 숙소 찾기" : "숙소 찾기"} <Icon name="arrow" size={17} />
        </Link>
      ) : null}
      {tour ? (
        <Link href={tour.url} target="_blank" rel={rel} isExternalLink>
          {tour.title} <Icon name="arrow" size={17} />
        </Link>
      ) : null}
      <Link href={RENTAL_URL} target="_blank" rel={rel} isExternalLink>
        렌터카 찾기 <Icon name="arrow" size={17} />
      </Link>
      <Text as="p">광고 · 이 링크는 제휴마케팅의 일환으로, 예약 시 사이트가 일정액의 수수료를 제공받습니다.</Text>
    </aside>
  );
}
