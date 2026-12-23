// `next build`가 만든 out/에서 아무도 요청하지 않는 파일을 지운다.
// Cloudflare Pages 무료 요금제는 배포 하나에 파일 2만 개까지만 받는다.
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { join, sep } from "node:path";

const root = join(process.cwd(), "out");
const places = [join(root, "places") + sep, join(root, "en", "places") + sep];
const FILE_LIMIT = 20000;
const WARN_AT = 18000;

function isCopyOfPageData(file, directory) {
  const pageData = directory === root ? join(root, "index.txt") : directory + ".txt";
  try {
    return readFileSync(file).equals(readFileSync(pageData));
  } catch {
    return false;
  }
}

let kept = 0;
let removed = 0;
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  // 장소 페이지의 __next.* 조각은 링크를 미리 받을 때만 쓰는데, 장소 링크는 미리 받지 않는다(components/intent-link.tsx).
  // 장소가 수천 곳이라 조각을 남기면 파일 수 한도를 금방 넘는다. 이동할 때는 <페이지>.txt를 받는다.
  const isPlaceSegment = places.some((directory) => file.startsWith(directory)) && entry.name.startsWith("__next.");
  // __next._full.txt는 페이지 옆의 <페이지>.txt와 같은 내용이고, 브라우저는 <페이지>.txt만 받는다.
  // Next.js가 바뀌어 내용이 달라지면 지우지 않는다.
  if (isPlaceSegment || (entry.name === "__next._full.txt" && isCopyOfPageData(file, entry.parentPath))) {
    rmSync(file);
    removed += 1;
  } else {
    kept += 1;
  }
}

console.log("out/ 파일 " + kept + "개 (안 쓰는 파일 " + removed + "개 삭제, 한도 " + FILE_LIMIT + "개)");
if (kept > WARN_AT) console.warn("⚠ 파일 수가 배포 한도에 가깝습니다. 한도를 넘으면 Cloudflare Pages 배포가 실패합니다.");
