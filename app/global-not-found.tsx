import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import type { Metadata } from "next";
import { RootDocument } from "@/components/site";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "페이지를 찾을 수 없어요 | 뽈뽈", robots: NOINDEX };

/** 루트 레이아웃이 언어별로 둘이라, 없는 주소의 404 화면은 <html>까지 직접 그린다. */
export default function GlobalNotFound() {
  return (
    <RootDocument locale="ko">
      <div className="page-container not-found-page">
        <img className="not-found-mascot" src="/images/mascot-lost.webp" alt="지도를 들고 길을 잃은 뽈뽈이" width={200} height={200} />
        <span className="not-found-code">404</span>
        <Heading level={1}>앗, 뽈뽈이가 길을 잃었어요!</Heading>
        <Text as="p">찾으시는 페이지가 없거나 옮겨졌어요. 다른 여행지로 같이 뽈뽈 가볼까요?</Text>
        <p lang="en">Page not found. <a className="text-link" href="/en">Go to the English home page</a></p>
        <div className="not-found-links">
          <Link className="button button-primary" href="/regions">지역 둘러보기</Link>
          <Link className="button" href="/search">다시 검색하기</Link>
        </div>
      </div>
    </RootDocument>
  );
}
