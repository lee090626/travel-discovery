import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const korean = {
  regions: { "1": [{ contentid: "10", contenttypeid: "12", title: "경복궁", mapx: "126.977", mapy: "37.579" }, { contentid: "11", contenttypeid: "12", title: "중앙공원", mapx: "126.9", mapy: "37.5" }] },
  details: {},
};
const saved = { places: { "900": { pageId: "e900", title: "Old Place", overview: "Saved", modifiedtime: "1", areacode: "1", contenttypeid: "12" } } };
const palace = { contentid: "500", title: "Gyeongbokgung Palace (경복궁)", mapx: "126.978", mapy: "37.580", modifiedtime: "5", areacode: "1", addr1: "161 Sajik-ro" };
const farPark = { contentid: "501", title: "Central Park (중앙공원)", mapx: "129.0", mapy: "35.1", modifiedtime: "5", areacode: "6", firstimage: "http://x/a.jpg" };

let dir = "";
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function run(reply: string, key = "test-key") {
  dir = mkdtempSync(join(tmpdir(), "english-data-"));
  mkdirSync(join(dir, "scripts"));
  mkdirSync(join(dir, "data"));
  cpSync("scripts/fetch-english-data.mjs", join(dir, "scripts/fetch-english-data.mjs"));
  writeFileSync(join(dir, "data/kto-snapshot.json"), JSON.stringify(korean));
  writeFileSync(join(dir, "data/kto-snapshot-en.json"), JSON.stringify(saved));
  writeFileSync(join(dir, "fake-api.mjs"), `
    const down = () => { throw new TypeError("fetch failed"); };
    const listed = ${JSON.stringify([palace, farPark])};
    const reply = (endpoint, url) => { ${reply} };
    globalThis.setTimeout = (callback) => setImmediate(callback);
    globalThis.fetch = async (url) => {
      const item = reply(url.pathname.split("/").pop(), url);
      return Response.json({ response: { header: { resultCode: "0000" }, body: { items: item.length ? { item } : "" } } });
    };
  `);
  const result = spawnSync(process.execPath, ["--import", join(dir, "fake-api.mjs"), join(dir, "scripts/fetch-english-data.mjs")], {
    encoding: "utf8",
    env: { ...process.env, KTO_SERVICE_KEY: key },
  });
  const data = JSON.parse(readFileSync(join(dir, "data/kto-snapshot-en.json"), "utf8"));
  return { status: result.status, output: result.stdout + result.stderr, data, files: readdirSync(join(dir, "data")) };
}

const LISTS = `if (endpoint === "areaBasedList2") return url.searchParams.get("contentTypeId") === "76" ? listed : []; if (endpoint === "searchFestival2") return [];`;

describe("fetch-english-data", () => {
  it("pairs by Korean name and distance, and keeps earlier places", () => {
    const { status, output, data, files } = run(`${LISTS} return endpoint === "detailCommon2" ? [{ overview: "Text" }] : [{ usetime: "09:00-18:00", restdate: "Tuesdays" }];`);
    expect(status, output).toBe(0);
    expect(data.places["500"]).toMatchObject({ pageId: "10", koId: "10", contenttypeid: "12", overview: "Text", hours: "09:00-18:00", closed: "Tuesdays" });
    // 이름은 같지만 다른 도시에 있는 곳은 잇지 않는다.
    expect(data.places["501"]).toMatchObject({ pageId: "e501" });
    expect(data.places["501"]).not.toHaveProperty("koId");
    expect(data.places["900"]).toEqual(saved.places["900"]);
    expect(files.sort()).toEqual(["kto-snapshot-en.json", "kto-snapshot.json"]);
  });

  it("saves places whose hours cannot be fetched", () => {
    const { data } = run(`${LISTS} if (endpoint === "detailIntro2") down(); return [{ overview: "Text" }];`);
    expect(data.places["500"].overview).toBe("Text");
    expect(data.places["500"].retry).toBe(true);
    expect(data.places["500"]).not.toHaveProperty("hours");
  });

  it.each([["the API is down", "down();", "test-key"], ["every detail fails", `${LISTS} down();`, "test-key"], ["there is no key", "return [];", ""]])("exits 0 and keeps the data when %s", (_name, reply, key) => {
    const { status, output, data } = run(reply, key);
    expect(status, output).toBe(0);
    expect(output).not.toContain("test-key");
    expect(data).toEqual(saved);
  });
});
