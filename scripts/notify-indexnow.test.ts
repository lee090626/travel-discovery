import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const SITE = "https://example.com";
const page = (path: string, lastmod = "2026-01-01") => `<url>\n<loc>${SITE}${path}</loc>\n<image:image>\n<image:loc>https://img.example/a.jpg</image:loc>\n</image:image>\n<lastmod>${lastmod}</lastmod>\n</url>\n`;
const OLD = page("/kept") + page("/edited") + page("/ended");
const NEW = page("/kept") + page("/edited", "2026-01-02") + page("/added");

let dir = "";
afterEach(() => rmSync(dir, { recursive: true, force: true }));

// 가짜 사이트와 IndexNow를 상대로 스크립트를 돌린다. replies는 사이트맵 응답이고, 마지막 것이 되풀이된다.
function run(before: string, replies: { status?: number; body?: string }[], status = 200) {
  dir = mkdtempSync(join(tmpdir(), "indexnow-"));
  writeFileSync(join(dir, "before.xml"), before);
  writeFileSync(join(dir, "sent.json"), "[]");
  writeFileSync(join(dir, "fake.mjs"), `
    import { readFileSync, writeFileSync } from "node:fs";
    const replies = ${JSON.stringify(replies)};
    const sent = ${JSON.stringify(join(dir, "sent.json"))};
    globalThis.setTimeout = (callback) => setImmediate(callback);
    globalThis.fetch = async (url, options) => {
      if (String(url).startsWith("${SITE}/sitemap.xml")) {
        const { status = 200, body = "" } = replies.length > 1 ? replies.shift() : replies[0];
        if (!status) throw new TypeError("fetch failed");
        return new Response(body, { status });
      }
      writeFileSync(sent, JSON.stringify([...JSON.parse(readFileSync(sent, "utf8")), { url, ...JSON.parse(options.body) }]));
      return new Response("", { status: ${status} });
    };
  `);
  const result = spawnSync(process.execPath, ["--import", join(dir, "fake.mjs"), resolve("scripts/notify-indexnow.mjs"), join(dir, "before.xml")], { encoding: "utf8", env: { ...process.env, SITE_URL: SITE } });
  return { status: result.status, output: result.stdout + result.stderr, sent: JSON.parse(readFileSync(join(dir, "sent.json"), "utf8")) };
}

describe("notify-indexnow", () => {
  it("waits for the deploy, then sends only added, edited and removed pages with the published key", () => {
    const { status, output, sent } = run(OLD, [{ body: OLD }, { status: 503 }, { status: 0 }, { body: "" }, { body: NEW }]);
    expect(status, output).toBe(0);
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe("https://api.indexnow.org/indexnow");
    expect(sent[0].host).toBe("example.com");
    expect(sent[0].urlList.sort()).toEqual(["/added", "/edited", "/ended"].map((path) => SITE + path));
    expect(readdirSync("public")).toContain(sent[0].key + ".txt");
    expect(readFileSync("public/" + sent[0].key + ".txt", "utf8")).toBe(sent[0].key);
  });

  it("sends nothing when no page changed or the sitemap stays unreadable or belongs to another site", () => {
    for (const reply of [{ body: OLD }, { status: 500 }, { body: "" }, { body: NEW.replaceAll(SITE, "https://moved.example") }]) {
      const { status, output, sent } = run(OLD, [reply]);
      expect(status, output).toBe(0);
      expect(sent).toEqual([]);
    }
  });

  it("fails when the saved sitemap is empty or IndexNow refuses", () => {
    expect(run("", [{ body: NEW }])).toMatchObject({ status: 1, sent: [] });
    expect(run(OLD, [{ body: NEW }], 403)).toMatchObject({ status: 1 });
  });
});
