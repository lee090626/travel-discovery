// `next build`가 만든 정적 export(out/)를 smoke 테스트용으로 띄운다.
// Next.js 정적 export 문서의 nginx 예시(try_files $uri $uri.html $uri/)처럼 /events → out/events.html로 찾는다.
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const root = join(process.cwd(), "out");
const port = Number(process.argv[2] || 4174);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function findFile(pathname) {
  let base;
  try {
    base = join(root, normalize(decodeURIComponent(pathname)));
  } catch {
    return undefined;
  }
  if (!base.startsWith(root)) return undefined;
  for (const candidate of [base, base + ".html", join(base, "index.html")]) {
    try {
      if (statSync(candidate).isFile()) return candidate;
    } catch {}
  }
  return undefined;
}

createServer((req, res) => {
  const file = findFile(new URL(req.url, "http://localhost").pathname);
  const status = file ? 200 : 404;
  const path = file || join(root, "404.html");
  res.writeHead(status, { "content-type": types[extname(path)] || "application/octet-stream" });
  createReadStream(path)
    .on("error", () => res.end())
    .pipe(res);
}).listen(port, "127.0.0.1", () => console.log("serving out/ on http://127.0.0.1:" + port));
