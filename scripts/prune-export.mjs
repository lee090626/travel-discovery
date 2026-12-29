// `next build`가 만든 out/에서 아무도 요청하지 않는 파일을 지운다.
// Cloudflare Pages 무료 요금제는 배포 하나에 파일 2만 개까지만 받는다.
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(process.cwd(), "out");
const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());

const unused = files.filter(({ name, parentPath }) => {
  // 장소 페이지의 __next.* 조각은 링크를 미리 받을 때만 쓰는데, 장소 링크는 미리 받지 않는다(components/site-client.tsx의 IntentLink).
  // 장소가 수천 곳이라 조각을 남기면 파일 수 한도를 금방 넘는다. 이동할 때는 <페이지>.txt를 받는다.
  if (name.startsWith("__next.") && /^(en[\\/])?places[\\/]/.test(relative(root, parentPath))) return true;
  // __next._full.txt는 페이지 옆의 <페이지>.txt와 같은 내용이고, 브라우저는 <페이지>.txt만 받는다.
  // Next.js가 바뀌어 내용이 달라지면 지우지 않는다.
  const pageData = parentPath === root ? join(root, "index.txt") : parentPath + ".txt";
  return name === "__next._full.txt" && existsSync(pageData) && readFileSync(join(parentPath, name)).equals(readFileSync(pageData));
});
for (const { name, parentPath } of unused) rmSync(join(parentPath, name));

const kept = files.length - unused.length;
console.log("out/ 파일 " + kept + "개 (안 쓰는 파일 " + unused.length + "개 삭제, 한도 20000개)");
if (kept > 18000) console.warn("⚠ 파일 수가 배포 한도에 가깝습니다. 한도를 넘으면 Cloudflare Pages 배포가 실패합니다.");
