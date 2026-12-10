import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { Icon } from "@/components/icons";

const navigation = [
  { href: "/regions", label: "지역" },
  { href: "/themes", label: "테마" },
  { href: "/events", label: "축제" },
  { href: "/search", label: "검색" },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" href="/" aria-label="뽈뽈 홈">
          <img className="brand-mascot" src="/images/mascot-icon.webp" alt="" width={36} height={36} /><span>뽈뽈</span>
        </Link>
        <nav className="desktop-nav" aria-label="주 메뉴">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href}>{item.label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <>
      <footer className="site-footer">
        <div className="footer-inner">
          {/* 지역·테마·축제·검색은 상단·하단 메뉴에 있으니, 메뉴에 없는 페이지만 둔다. */}
          <div className="footer-links">
            <Link href="/collections">여행지 모음</Link>
          </div>
          <div className="footer-notes">
            <Text as="p">운영 시간과 일정은 바뀔 수 있으니 출발 전에 공식 안내를 확인해 주세요.</Text>
            <Text as="p">관광 정보: 한국관광공사 TourAPI</Text>
          </div>
        </div>
      </footer>
      <nav className="mobile-nav" aria-label="하단 메뉴">
        <Link href="/"><Icon name="home" size={20} /><span>홈</span></Link>
        <Link href="/regions"><Icon name="pin" size={20} /><span>지역</span></Link>
        <Link href="/themes"><Icon name="compass" size={20} /><span>테마</span></Link>
        <Link href="/events"><Icon name="calendar" size={20} /><span>축제</span></Link>
        <Link href="/search"><Icon name="search" size={20} /><span>검색</span></Link>
      </nav>
    </>
  );
}
