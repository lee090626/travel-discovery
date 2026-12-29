import { Link } from "@astryxdesign/core/Link";
import Image from "next/image";
import { Icon, type IconName } from "@/components/icons";

export type PlaceCardData = { href: string; title: string; themeName?: string; icon?: IconName; imageUrl?: string; meta: (string | undefined)[] };

/** 서버 목록과 브라우저 목록이 함께 쓰는 카드. lib/travel을 부르면 번들에 4MB가 섞이므로 여기서 import하지 않는다. */
export function PlaceCard({ href, title, themeName, icon = "compass", imageUrl, meta }: PlaceCardData) {
  return (
    <article className="place-card">
      <Link className="place-card-link" href={href}>
        <span className="place-card-photo">
          {imageUrl ? <Image src={imageUrl} alt="" fill sizes="(max-width: 680px) 100vw, 360px" unoptimized /> : <Icon name={icon} size={34} />}
        </span>
        <span className="place-card-copy">
          {themeName ? <span className="place-card-theme">{themeName}</span> : null}
          <strong>{title}</strong>
          <span className="place-meta">{meta.map((text) => (text ? <span key={text}>{text}</span> : null))}</span>
        </span>
      </Link>
    </article>
  );
}
