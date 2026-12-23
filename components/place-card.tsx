import { Link } from "@astryxdesign/core/Link";
import Image from "next/image";
import { Icon, type IconName } from "@/components/icons";

export type PlaceCardData = {
  id: string;
  title: string;
  themeSlug: string;
  themeName?: string;
  icon?: IconName;
  regionName?: string;
  period?: string;
  distance?: string;
  photoUrl?: string;
  /** 기본값은 한국어 장소 페이지 */
  href?: string;
};

// 서버 목록과 브라우저 검색 결과가 함께 쓰는 카드. 관광 스냅샷(lib/travel)을 불러오면 번들에 4MB가 섞이므로 여기서 import하지 않는다.
export function PlaceCardView({ id, title, themeSlug, themeName, icon, regionName, period, distance, photoUrl, href }: PlaceCardData) {
  return (
    <article className="place-card">
      <Link className="place-card-link" href={href ?? "/places/" + id}>
        <span className={"place-card-photo theme-" + themeSlug}>
          {photoUrl ? (
            <Image src={photoUrl} alt="" fill sizes="(max-width: 680px) 100vw, 360px" unoptimized />
          ) : (
            <Icon name={icon || "compass"} size={34} />
          )}
        </span>
        <span className="place-card-copy">
          {themeName ? <span className="place-card-theme">{themeName}</span> : null}
          <strong>{title}</strong>
          <span className="place-meta">
            {regionName ? <span>{regionName}</span> : null}
            {period ? <span>{period}</span> : null}
            {distance ? <span>{distance}</span> : null}
          </span>
        </span>
      </Link>
    </article>
  );
}
