// Collects TourAPI data into data/kto-snapshot.json so builds never call the API.
//
//   npm run data:fetch            (reads KTO_SERVICE_KEY from the local env file)
//   DETAIL_LIMIT=500 npm run data:fetch
//
// Lists are refreshed on every run; any list failure aborts before anything is written.
// Details (the description the list API lacks) are fetched only for new or modified
// places, at most DETAIL_LIMIT per run, so the daily API quota is never exhausted.
import { readFile, writeFile } from "node:fs/promises";

const SNAPSHOT_FILE = new URL("../data/kto-snapshot.json", import.meta.url);
const LIST_CONTENT_TYPES = ["12", "14", "25", "39"];
// mapx/mapy are WGS84 longitude/latitude; lDongRegnCd + lDongSignguCd is the legal-dong si-gun-gu code.
const LOCATION_FIELDS = ["lDongRegnCd", "lDongSignguCd", "mapx", "mapy"];
const LIST_FIELDS = ["addr1", "areacode", "cat1", "contentid", "contenttypeid", "cpyrhtDivCd", "eventenddate", "eventstartdate", "firstimage", "firstimage2", "modifiedtime", "tel", "title", ...LOCATION_FIELDS];
const DETAIL_FIELDS = ["homepage", "overview", "tel", ...LOCATION_FIELDS];
const DETAIL_LIMIT = Number(process.env.DETAIL_LIMIT || 900);
const CONCURRENCY = 3;
// Seconds to wait before each retry. Lists wait out a short TourAPI outage (about 8 minutes);
// a missed detail is fetched the next day.
const LIST_RETRY_DELAYS = [5, 15, 30, 60, 120, 240];
const DETAIL_RETRY_DELAYS = [1, 2];
// searchFestival2 ignores areaCode (it returns nothing) and leaves areacode empty, so festivals
// are fetched once nationwide and assigned by legal-dong code (lDongRegnCd).
// The values are the areaCode values in data/regions.json.
const LDONG_TO_AREA = { 11: "1", 28: "2", 30: "3", 27: "4", 29: "5", 26: "6", 31: "7", 36110: "8", 41: "31", 42: "32", 51: "32", 43: "33", 44: "34", 47: "35", 48: "36", 45: "37", 52: "37", 46: "38", 50: "39" };
const AREA_CODES = [...new Set(Object.values(LDONG_TO_AREA))].sort((a, b) => a - b);

const serviceKey = process.env.KTO_SERVICE_KEY;
if (!serviceKey) {
  console.error("KTO_SERVICE_KEY is not set.");
  process.exit(1);
}

const koreaDateKey = (offsetDays) => new Date(Date.now() + offsetDays * 86400000 + 9 * 3600000).toISOString().slice(0, 10).replaceAll("-", "");
const pick = (record, fields) => Object.fromEntries(fields.filter((key) => (record[key] ?? "") !== "").map((key) => [key, record[key]]));
const byId = (a, b) => a.contentid.localeCompare(b.contentid);

async function request(endpoint, params, retryDelays = LIST_RETRY_DELAYS) {
  const url = new URL("https://apis.data.go.kr/B551011/KorService2/" + endpoint);
  url.search = new URLSearchParams({ serviceKey, MobileOS: "ETC", MobileApp: "TravelDiscovery", _type: "json", ...params });
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      const code = payload?.response?.header?.resultCode ?? payload?.resultCode;
      if (code !== "0000") throw new Error(`resultCode ${code}`);
      // One item comes as an object, and no items as an empty string.
      return [payload.response.body?.items?.item || []].flat();
    } catch (error) {
      // fetch() only says "fetch failed"; the reason (timeout, DNS, refused) is in the cause.
      const cause = error.cause?.code || error.cause?.message;
      const reason = `${endpoint} ${JSON.stringify(params)} failed: ${error.message}${cause ? ` (${cause})` : ""}`;
      if (attempt >= retryDelays.length) throw new Error(reason);
      console.warn(`${reason}; retrying in ${retryDelays[attempt]}s`);
      await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt] * 1000));
    }
  }
}

async function runLimited(items, task) {
  const queue = [...items];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) await task(queue.shift());
  }));
}

const { regions: previous = {}, details = {} } = JSON.parse(await readFile(SNAPSHOT_FILE, "utf8"));

const festivals = (await request("searchFestival2", { eventStartDate: koreaDateKey(-30), eventEndDate: koreaDateKey(180), numOfRows: "1000", pageNo: "1" }))
  .map((record) => ({ ...record, contenttypeid: "15", areacode: LDONG_TO_AREA[record.lDongRegnCd] }));
const unmapped = festivals.filter((record) => !record.areacode);
if (unmapped.length) console.warn(`festivals: ${unmapped.length} with unknown lDongRegnCd (${[...new Set(unmapped.map((record) => record.lDongRegnCd))].join(", ")})`);
console.log(`festivals: ${festivals.length - unmapped.length} assigned to regions`);

// The list APIs return a shifting window, so records from earlier runs are kept instead of
// dropping off the site. Events stay too: once they end (or the festival API drops them)
// their URLs remain as noindex pages marked ended instead of turning 404.
const regions = Object.fromEntries(AREA_CODES.map((code) => [code, []]));
await runLimited(AREA_CODES, async (areaCode) => {
  const lists = await Promise.all(LIST_CONTENT_TYPES.map((contentTypeId) => request("areaBasedList2", { areaCode, contentTypeId, numOfRows: "40", pageNo: "1" })));
  const fresh = [...lists.flat(), ...festivals.filter((record) => record.areacode === areaCode)].filter((record) => record.contentid).map((record) => pick(record, LIST_FIELDS));
  // The first record of an id wins.
  regions[areaCode] = [...new Map([...fresh, ...(previous[areaCode] ?? [])].reverse().map((record) => [record.contentid, record])).values()].sort(byId);
});
const records = Object.values(regions).flat();
console.log(`lists: ${records.length} places in ${AREA_CODES.length} regions`);

const pending = records.filter((record) => details[record.contentid]?.modifiedtime !== record.modifiedtime);
const count = { fetched: 0, empty: 0, failed: 0 };
await runLimited(pending.slice(0, DETAIL_LIMIT), async ({ contentid, modifiedtime }) => {
  try {
    const [common] = await request("detailCommon2", { contentId: contentid }, DETAIL_RETRY_DELAYS);
    if (common) details[contentid] = { ...pick(common, DETAIL_FIELDS), modifiedtime };
    // TourAPI answers normally but with no item for places it has withdrawn.
    count[common ? "fetched" : "empty"]++;
  } catch (error) {
    count.failed++;
    console.warn(`detail ${contentid}: ${error.message}`);
  }
});
console.log(`details: fetched ${count.fetched}, empty ${count.empty}, failed ${count.failed}, still pending ${pending.length - count.fetched}`);
// Lifecycle summary (see docs/glossary.md): places without an overview get no page.
const withDetail = records.filter((record) => details[record.contentid]);
const withOverview = withDetail.filter((record) => details[record.contentid].overview);
console.log(`status: ${withOverview.length} with overview, ${withDetail.length - withOverview.length} hidden (no overview), ${records.length - withDetail.length} awaiting detail`);
if (count.failed && !count.fetched && !count.empty) {
  console.error("No detail request succeeded (quota or key problem?); snapshot not written.");
  process.exit(1);
}

await writeFile(SNAPSHOT_FILE, `${JSON.stringify({ regions, details }, null, 1)}\n`);
console.log("wrote data/kto-snapshot.json");
