// Collects TourAPI data into data/kto-snapshot.json so builds never call the API.
//
//   npm run data:fetch            (reads KTO_SERVICE_KEY from .env.local)
//   DETAIL_LIMIT=500 npm run data:fetch
//
// List data is refreshed on every run. Detail data (the description the list API
// lacks) is fetched incrementally, at most DETAIL_LIMIT places per run, so the
// daily API quota is never exhausted. The file is only written if every list
// request succeeded.
import { readFile, writeFile } from "node:fs/promises";

const BASE_URL = "https://apis.data.go.kr/B551011/KorService2";
const SNAPSHOT_FILE = new URL("../data/kto-snapshot.json", import.meta.url);
// Must match the areaCode values of REGIONS in lib/travel.ts.
const AREA_CODES = ["1", "2", "3", "4", "5", "6", "7", "8", "31", "32", "33", "34", "35", "36", "37", "38", "39"];
const LIST_CONTENT_TYPES = ["12", "14", "25", "39"];
// Location: mapx/mapy are WGS84 longitude/latitude; lDongRegnCd + lDongSignguCd is the legal-dong si-gun-gu code.
const LOCATION_FIELDS = ["lDongRegnCd", "lDongSignguCd", "mapx", "mapy"];
const LIST_FIELDS = ["addr1", "areacode", "cat1", "contentid", "contenttypeid", "cpyrhtDivCd", "eventenddate", "eventstartdate", "firstimage", "firstimage2", "modifiedtime", "tel", "title", ...LOCATION_FIELDS];
const DETAIL_FIELDS = ["homepage", "overview", "tel", ...LOCATION_FIELDS];
const DETAIL_LIMIT = Number(process.env.DETAIL_LIMIT || 900);
const CONCURRENCY = 3;
const REQUEST_TIMEOUT_MS = 30000;
// Seconds to wait before each retry. One failed list request aborts the whole run, so lists
// wait out a short TourAPI outage (about 8 minutes); a missed detail is fetched the next day.
const LIST_RETRY_DELAYS = [5, 15, 30, 60, 120, 240];
const DETAIL_RETRY_DELAYS = [1, 2];

const serviceKey = process.env.KTO_SERVICE_KEY;
if (!serviceKey) {
  console.error("KTO_SERVICE_KEY is not set.");
  process.exit(1);
}

function koreaDateKey(offsetDays = 0) {
  const timestamp = Date.now() + offsetDays * 86400000 + 9 * 3600000;
  return new Date(timestamp).toISOString().slice(0, 10).replace(/-/g, "");
}

function pick(record, fields) {
  return Object.fromEntries(fields.filter((key) => record[key] !== undefined && record[key] !== "").map((key) => [key, record[key]]));
}

// fetch() only says "fetch failed"; the reason (timeout, DNS, refused) is in the cause.
function errorReason(error) {
  const cause = error.cause?.code || error.cause?.message;
  return cause ? `${error.message} (${cause})` : error.message;
}

async function request(endpoint, params, retryDelays = LIST_RETRY_DELAYS) {
  for (let attempt = 0; ; attempt++) {
    try {
      const url = new URL(`${BASE_URL}/${endpoint}`);
      url.searchParams.set("serviceKey", serviceKey);
      url.searchParams.set("MobileOS", "ETC");
      url.searchParams.set("MobileApp", "TravelDiscovery");
      url.searchParams.set("_type", "json");
      for (const [key, item] of Object.entries(params)) url.searchParams.set(key, item);

      const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      const code = payload?.response?.header?.resultCode ?? payload?.resultCode;
      if (code !== "0000") throw new Error(`resultCode ${code}`);
      const item = payload?.response?.body?.items?.item;
      return Array.isArray(item) ? item : item && typeof item === "object" ? [item] : [];
    } catch (error) {
      const reason = `${endpoint} ${JSON.stringify(params)} failed: ${errorReason(error)}`;
      if (attempt >= retryDelays.length) throw new Error(reason);
      console.warn(`${reason}; retrying in ${retryDelays[attempt]}s`);
      await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt] * 1000));
    }
  }
}

async function mapLimit(items, task) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index]);
    }
  }));
  return results;
}

// searchFestival2 ignores areaCode (it returns nothing) and leaves areacode empty,
// so festivals are fetched once nationwide and assigned by legal-dong code (lDongRegnCd).
const LDONG_TO_AREA = {
  "11": "1", "28": "2", "30": "3", "27": "4", "29": "5", "26": "6", "31": "7", "36110": "8",
  "41": "31", "42": "32", "51": "32", "43": "33", "44": "34", "47": "35", "48": "36",
  "45": "37", "52": "37", "46": "38", "50": "39",
};

async function fetchFestivals() {
  const records = await request("searchFestival2", {
    eventStartDate: koreaDateKey(-30),
    eventEndDate: koreaDateKey(180),
    numOfRows: "1000",
    pageNo: "1",
  });
  return records.map((record) => ({ ...record, contenttypeid: "15", areacode: LDONG_TO_AREA[record.lDongRegnCd] }));
}

async function fetchRegion(areaCode, allFestivals) {
  const lists = await Promise.all(LIST_CONTENT_TYPES.map((contentTypeId) =>
    request("areaBasedList2", { areaCode, contentTypeId, numOfRows: "40", pageNo: "1" })));
  const festivals = allFestivals.filter((record) => record.areacode === areaCode);
  const seen = new Set();
  return [...lists.flat(), ...festivals]
    .filter((record) => record.contentid && !seen.has(record.contentid) && seen.add(record.contentid))
    .map((record) => pick(record, LIST_FIELDS))
    .sort((a, b) => String(a.contentid).localeCompare(String(b.contentid)));
}

const previous = JSON.parse(await readFile(SNAPSHOT_FILE, "utf8"));

// 1. Lists: any failure aborts the run before anything is written.
const festivals = await fetchFestivals();
const unmapped = festivals.filter((record) => !record.areacode);
if (unmapped.length) console.warn(`festivals: ${unmapped.length} with unknown lDongRegnCd (${[...new Set(unmapped.map((record) => record.lDongRegnCd))].join(", ")})`);
console.log(`festivals: ${festivals.length - unmapped.length} assigned to regions`);
const regionRecords = await mapLimit(AREA_CODES, (areaCode) => fetchRegion(areaCode, festivals));
// The list APIs return a shifting window, so keep records from earlier runs instead of
// letting them drop off the site. Events stay too: once they end (or the festival API
// drops them) their URLs remain as noindex pages marked ended instead of turning 404.
const regions = Object.fromEntries(AREA_CODES.map((code, index) => {
  const fresh = regionRecords[index];
  const freshIds = new Set(fresh.map((record) => String(record.contentid)));
  const kept = (previous.regions?.[code] || []).filter((record) => !freshIds.has(String(record.contentid)));
  return [code, [...fresh, ...kept].sort((a, b) => String(a.contentid).localeCompare(String(b.contentid)))];
}));
const records = Object.values(regions).flat();
console.log(`lists: ${records.length} places in ${AREA_CODES.length} regions`);

// 2. Details: only new or modified places, capped per run. Stale entries are dropped.
const currentIds = new Set(records.map((record) => String(record.contentid)));
const details = Object.fromEntries(Object.entries(previous.details || {}).filter(([id]) => currentIds.has(id)));
// Details saved before location fields were collected have no `located` flag; refetch them
// once, after new and modified places so those are never starved by the backfill.
const changed = records.filter((record) => details[record.contentid]?.modifiedtime !== record.modifiedtime);
const backfill = records.filter((record) => details[record.contentid]?.modifiedtime === record.modifiedtime && details[record.contentid] && !details[record.contentid].located);
const pending = [...changed, ...backfill];
const batch = pending.slice(0, DETAIL_LIMIT);
let fetched = 0;
let empty = 0;
let failed = 0;
await mapLimit(batch, async (record) => {
  try {
    const [common] = await request("detailCommon2", { contentId: record.contentid }, DETAIL_RETRY_DELAYS);
    // TourAPI answers normally but with no item for places it has withdrawn.
    if (!common) {
      empty++;
      return;
    }
    details[record.contentid] = { ...pick(common, DETAIL_FIELDS), modifiedtime: record.modifiedtime, located: true };
    fetched++;
  } catch (error) {
    failed++;
    console.warn(`detail ${record.contentid}: ${error.message}`);
  }
});
console.log(`details: fetched ${fetched}, empty ${empty}, failed ${failed}, still pending ${pending.length - fetched}`);
// Lifecycle summary (see docs/glossary.md): places without an overview get no page.
const withOverview = records.filter((record) => details[record.contentid]?.overview).length;
const noDetail = records.filter((record) => !details[record.contentid]).length;
console.log(`status: ${withOverview} with overview, ${records.length - withOverview - noDetail} hidden (no overview), ${noDetail} awaiting detail`);
const located = records.filter((record) => (record.mapx || details[record.contentid]?.mapx) && (record.lDongRegnCd || details[record.contentid]?.lDongRegnCd) && (record.lDongSignguCd || details[record.contentid]?.lDongSignguCd)).length;
console.log(`location: ${located} of ${records.length} with coordinates and si-gun-gu, ${records.filter((record) => details[record.contentid] && !details[record.contentid].located).length} details awaiting location backfill`);
if (failed && !fetched && !empty) {
  console.error("No detail request succeeded (quota or key problem?); snapshot not written.");
  process.exit(1);
}

const sortedDetails = Object.fromEntries(Object.entries(details).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(SNAPSHOT_FILE, JSON.stringify({ regions, details: sortedDetails }, null, 1) + "\n");
console.log("wrote data/kto-snapshot.json");
