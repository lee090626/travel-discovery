// 목록 페이지처럼 대표 사진이 없는 페이지를 공유할 때 쓰는 미리보기 이미지(1200x630)를 만든다.
// 실행: node scripts/make-share-image.mjs (macOS 기본 글꼴을 쓰고, sharp는 next가 함께 설치한다.)
import sharp from "sharp";

const WIDTH = 1200;
const HEIGHT = 630;
const text = `
<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="#e8f1fb"/>
  <circle cx="1010" cy="120" r="260" fill="#d6e7f8"/>
  <text x="96" y="250" font-family="Apple SD Gothic Neo, sans-serif" font-weight="800" font-size="120" fill="#1d3557">뽈뽈</text>
  <text x="100" y="350" font-family="Apple SD Gothic Neo, sans-serif" font-weight="700" font-size="52" fill="#1d3557">이번 주말, 어디로 가볼까요?</text>
  <text x="100" y="430" font-family="Apple SD Gothic Neo, sans-serif" font-weight="500" font-size="34" fill="#4a5d75">국내 여행지와 축제를 지역·테마로 둘러보세요</text>
</svg>`;

const mascot = await sharp("public/images/mascot.webp").resize(400, 400).png().toBuffer();

await sharp(Buffer.from(text))
  .composite([{ input: mascot, left: 760, top: 160 }])
  .png({ compressionLevel: 9, palette: true })
  .toFile("public/images/share.png");
