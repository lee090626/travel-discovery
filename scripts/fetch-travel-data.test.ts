import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const place = { contentid: "1", contenttypeid: "12", areacode: "1", title: "새 이름", modifiedtime: "2" };
const saved = {
  regions: { "1": [{ ...place, title: "옛 이름", modifiedtime: "1" }] },
  details: { "1": { overview: "소개", modifiedtime: "1", located: true } },
};

let dir = "";
afterEach(() => rmSync(dir, { recursive: true, force: true }));

// Runs a copy of the script against a fake TourAPI, with retry waits skipped.
// `reply(endpoint, call)` is the body of a function returning the items, or throwing.
function run(reply: string) {
  dir = mkdtempSync(join(tmpdir(), "travel-data-"));
  mkdirSync(join(dir, "scripts"));
  mkdirSync(join(dir, "data"));
  cpSync("scripts/fetch-travel-data.mjs", join(dir, "scripts/fetch-travel-data.mjs"));
  const snapshot = join(dir, "data/kto-snapshot.json");
  writeFileSync(snapshot, JSON.stringify(saved));
  writeFileSync(join(dir, "fake-api.mjs"), `
    const place = ${JSON.stringify(place)};
    const calls = {};
    const down = () => { throw new TypeError("fetch failed", { cause: { code: "UND_ERR_CONNECT_TIMEOUT" } }); };
    const reply = (endpoint, call, url) => { ${reply} };
    globalThis.setTimeout = (callback) => setImmediate(callback);
    globalThis.fetch = async (url) => {
      const endpoint = url.pathname.split("/").pop();
      calls[endpoint] = (calls[endpoint] || 0) + 1;
      const item = reply(endpoint, calls[endpoint], url);
      return Response.json({ response: { header: { resultCode: "0000" }, body: { items: item.length ? { item } : "" } } });
    };
  `);
  const result = spawnSync(process.execPath, ["--import", join(dir, "fake-api.mjs"), join(dir, "scripts/fetch-travel-data.mjs")], {
    encoding: "utf8",
    env: { ...process.env, KTO_SERVICE_KEY: "test-key" },
  });
  return { status: result.status, output: result.stdout + result.stderr, data: JSON.parse(readFileSync(snapshot, "utf8")) };
}

const LISTS = `if (endpoint === "areaBasedList2") return url.searchParams.get("areaCode") === "1" && url.searchParams.get("contentTypeId") === "12" ? [place] : [];`;

describe("fetch-travel-data", () => {
  it("waits out a short outage of the list API", () => {
    const { status, output, data } = run(`
      if (endpoint === "searchFestival2" && call <= 5) down();
      ${LISTS}
      return endpoint === "detailCommon2" ? [{ overview: "새 소개" }] : [];`);
    expect(status, output).toBe(0);
    expect(output).toContain("UND_ERR_CONNECT_TIMEOUT");
    expect(output).not.toContain("test-key");
    expect(data.details["1"].overview).toBe("새 소개");
  });

  it("saves the lists when every pending detail is empty, keeping the old detail", () => {
    const { status, output, data } = run(`${LISTS} return [];`);
    expect(status, output).toBe(0);
    expect(data.regions["1"][0].title).toBe("새 이름");
    expect(data.details["1"].overview).toBe("소개");
  });

  it("fails without writing when the list API stays down", () => {
    const { status, data } = run("down();");
    expect(status).toBe(1);
    expect(data).toEqual(saved);
  });

  it("fails without writing when every detail request errors", () => {
    const { status, output, data } = run(`if (endpoint === "detailCommon2") down(); ${LISTS} return [];`);
    expect(status).toBe(1);
    expect(output).toContain("No detail request succeeded");
    expect(data).toEqual(saved);
  });
});
