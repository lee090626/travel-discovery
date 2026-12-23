// Collects English tourism data (TourAPI EngService2) into data/kto-snapshot-en.json.
//
// This is an extra: whatever goes wrong here, the script keeps the previous file and exits 0,
// so neither the Korean refresh nor the build depends on the English API being up or approved.
//
// Lists are read in full on every run (about 15 requests). Details are cached and only fetched
// for new or modified places, at most EN_DETAIL_LIMIT per run.
import { readFile, rename, writeFile } from "node:fs/promises";

const BASE_URL = "https://apis.data.go.kr/B551011/EngService2";
const KOREAN_FILE = new URL("../data/kto-snapshot.json", import.meta.url);
const ENGLISH_FILE = new URL("../data/kto-snapshot-en.json", import.meta.url);
const DETAIL_LIMIT = Number(process.env.EN_DETAIL_LIMIT || 400);
// Each place is two files in out/, and Cloudflare Pages takes 20,000 files per deployment.
const MAX_PLACES = 3000;
// Region pages list every place, so this keeps the largest one about as heavy as its Korean twin.
const MAX_STANDALONE_PER_AREA = 200;
const PAGE_SIZE = 1000;
const MAX_LIST_PAGES = 20;
const CONCURRENCY = 3;
const REQUEST_TIMEOUT_MS = 30000;
const RETRY_DELAYS = [2, 10];
const MAX_FAILURES_IN_A_ROW = 9;
const DETAIL_DEADLINE_MS = 10 * 60000;
const MATCH_KM = 3;

// EngService2 numbers content types differently; the site uses the Korean numbers.
const KOREAN_TYPE = { 75: "28", 76: "12", 78: "14", 82: "39", 85: "15" };
const LIST_TYPES = ["76", "78", "75", "82"];
// Without a Korean page, only places worth a trip on their own are kept (not every restaurant).
const STANDALONE_TYPES = new Set(["12", "14", "15"]);
const LDONG_TO_AREA = {
  "11": "1", "28": "2", "30": "3", "27": "4", "29": "5", "26": "6", "31": "7", "36110": "8",
  "41": "31", "42": "32", "51": "32", "43": "33", "44": "34", "47": "35", "48": "36",
  "45": "37", "52": "37", "46": "38", "50": "39",
};
const LIST_FIELDS = ["addr1", "cat1", "cpyrhtDivCd", "eventenddate", "eventstartdate", "firstimage", "mapx", "mapy", "modifiedtime", "title"];

const serviceKey = process.env.KTO_SERVICE_KEY;

function pick(record, fields) {
  return Object.fromEntries(fields.filter((key) => record[key] !== undefined && record[key] !== "").map((key) => [key, record[key]]));
}

async function request(endpoint, params) {
  for (let attempt = 0; ; attempt++) {
    try {
      const url = new URL(`${BASE_URL}/${endpoint}`);
      for (const [key, item] of Object.entries({ serviceKey, MobileOS: "ETC", MobileApp: "TravelDiscovery", _type: "json", ...params })) url.searchParams.set(key, item);
      const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      // The parser quotes the body in its message, and a gateway error page could echo the key.
      const payload = await response.json().catch(() => { throw new Error("response is not JSON"); });
      const code = payload?.response?.header?.resultCode ?? payload?.resultCode;
      if (code !== "0000") throw new Error(`resultCode ${code}`);
      const item = payload?.response?.body?.items?.item;
      return Array.isArray(item) ? item : item && typeof item === "object" ? [item] : [];
    } catch (error) {
      const cause = error.cause?.code || error.cause?.message;
      if (attempt >= RETRY_DELAYS.length) throw new Error(`${endpoint} ${JSON.stringify(params)} failed: ${error.message}${cause ? ` (${cause})` : ""}`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS[attempt] * 1000));
    }
  }
}

async function requestAll(endpoint, params) {
  const records = [];
  for (let page = 1; page <= MAX_LIST_PAGES; page++) {
    const batch = await request(endpoint, { ...params, numOfRows: String(PAGE_SIZE), pageNo: String(page) });
    records.push(...batch);
    if (batch.length < PAGE_SIZE) break;
  }
  return records;
}

function koreaDateKey(offsetDays) {
  return new Date(Date.now() + offsetDays * 86400000 + 9 * 3600000).toISOString().slice(0, 10).replace(/-/g, "");
}

// The two services share no id. English titles carry the Korean name in parentheses
// ("Gyeongbokgung Palace (경복궁)"), so match on that name and confirm with coordinates.
function koreanName(title) {
  return [...String(title).matchAll(/\(([^()]*[가-힣][^()]*)\)/g)].at(-1)?.[1];
}

function nameKey(name) {
  return String(name).replace(/\[[^\]]*\]|\([^)]*\)/g, "").replace(/[^0-9a-z가-힣]/gi, "").toLowerCase();
}

function distanceKm(a, b) {
  const [lat1, lng1, lat2, lng2] = [a.mapy, a.mapx, b.mapy, b.mapx].map(Number);
  if (![lat1, lng1, lat2, lng2].every((number) => number > 0)) return undefined;
  const x = (lng2 - lng1) * Math.cos((lat1 * Math.PI) / 180);
  return Math.hypot(x, lat2 - lat1) * 111.2;
}

function koreanIndex(korean) {
  const index = new Map();
  for (const [area, records] of Object.entries(korean.regions)) {
    for (const record of records) {
      const key = nameKey(record.title);
      const place = { ...korean.details[record.contentid], ...record, area };
      index.set(key, [...(index.get(key) || []), place]);
    }
  }
  return index;
}

function findKorean(record, index) {
  const name = koreanName(record.title);
  const candidates = (name && index.get(nameKey(name)) || []).filter((place) => (place.contenttypeid === "15") === (record.contenttypeid === "15"));
  const near = candidates.map((place) => ({ place, km: distanceKm(record, place) }));
  const closest = near.filter(({ km }) => km !== undefined && km <= MATCH_KM).sort((a, b) => a.km - b.km)[0];
  if (closest) return closest.place;
  // Without coordinates, trust the name only when it is unique and the region agrees.
  const unlocated = near.filter(({ km }) => km === undefined);
  return candidates.length === 1 && unlocated.length === 1 && candidates[0].area === record.areacode ? candidates[0] : undefined;
}

async function fetchDetail(record) {
  const [common] = await request("detailCommon2", { contentId: record.contentid });
  if (!common) return {};
  // Hours are a bonus: a place is still useful when this second request fails.
  const [intro = {}] = await request("detailIntro2", { contentId: record.contentid, contentTypeId: record.englishType }).catch(() => [{ failed: true }]);
  const first = (...keys) => keys.map((key) => intro[key]).find(Boolean);
  return pick({
    // Ask again next run; modifiedtime alone would leave the hours missing for good.
    retry: intro.failed,
    overview: common.overview,
    homepage: common.homepage,
    tel: common.tel,
    hours: first("usetime", "usetimeculture", "opentimefood", "usetimeleports", "playtime"),
    closed: first("restdate", "restdateculture", "restdatefood", "restdateleports"),
    fee: first("usefee", "usefeeleports", "usetimefestival"),
  }, ["retry", "overview", "homepage", "tel", "hours", "closed", "fee"]);
}

async function refresh() {
  if (!serviceKey) throw new Error("KTO_SERVICE_KEY is not set");
  const korean = JSON.parse(await readFile(KOREAN_FILE, "utf8"));
  const before = await readFile(ENGLISH_FILE, "utf8");
  const saved = JSON.parse(before).places;

  // Any list failure throws, which keeps the previous file.
  const listed = [];
  for (const type of LIST_TYPES) {
    for (const record of await requestAll("areaBasedList2", { contentTypeId: type })) listed.push({ ...record, englishType: type });
  }
  // Festivals come from their own endpoint because the area list has no dates.
  for (const record of await requestAll("searchFestival2", { eventStartDate: koreaDateKey(-30) })) listed.push({ ...record, englishType: "85" });

  const index = koreanIndex(korean);
  const taken = new Set(Object.values(saved).map((record) => record.koId).filter(Boolean));
  const places = listed.flatMap((raw) => {
    if (!raw.contentid || !raw.title) return [];
    const record = { ...raw, contenttypeid: KOREAN_TYPE[raw.englishType], areacode: raw.areacode || LDONG_TO_AREA[raw.lDongRegnCd] };
    let koId = saved[raw.contentid]?.koId;
    if (!koId) {
      const match = findKorean(record, index);
      if (match && !taken.has(match.contentid)) {
        koId = match.contentid;
        taken.add(koId);
      }
    }
    const standalone = STANDALONE_TYPES.has(record.contenttypeid) && record.areacode && record.firstimage;
    return koId || standalone || saved[raw.contentid] ? [{ ...record, koId }] : [];
  });
  const rank = (record) => (saved[record.contentid] ? 0 : record.koId ? 1 : 2);
  const room = MAX_PLACES - Object.keys(saved).length;
  const known = places.filter((record) => rank(record) === 0);
  const standaloneCount = {};
  for (const record of Object.values(saved)) if (!record.koId) standaloneCount[record.areacode] = (standaloneCount[record.areacode] || 0) + 1;
  const fits = (record) => {
    if (record.koId) return true;
    standaloneCount[record.areacode] = (standaloneCount[record.areacode] || 0) + 1;
    return standaloneCount[record.areacode] <= MAX_STANDALONE_PER_AREA;
  };
  const added = places.filter((record) => rank(record) > 0 && fits(record)).sort((a, b) => rank(a) - rank(b)).slice(0, Math.max(0, room));
  const pending = [...added, ...known.filter((record) => saved[record.contentid].retry || saved[record.contentid].modifiedtime !== record.modifiedtime)].sort((a, b) => rank(a) - rank(b));
  console.log(`english: ${listed.length} listed, ${taken.size} matched to Korean places, ${pending.length} details pending`);

  const next = { ...saved };
  // A match found later links the pages, but never changes the address of a published page.
  for (const record of known) if (record.koId) next[record.contentid] = { ...next[record.contentid], koId: record.koId };

  const queue = pending.slice(0, DETAIL_LIMIT);
  const deadline = Date.now() + DETAIL_DEADLINE_MS;
  let fetched = 0;
  let failures = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length && failures < MAX_FAILURES_IN_A_ROW && Date.now() < deadline) {
      const record = queue.shift();
      try {
        const detail = await fetchDetail(record);
        next[record.contentid] = {
          pageId: saved[record.contentid]?.pageId ?? record.koId ?? `e${record.contentid}`,
          ...(record.koId ? { koId: record.koId } : {}),
          areacode: record.areacode,
          contenttypeid: record.contenttypeid,
          ...pick(record, LIST_FIELDS),
          ...detail,
        };
        fetched++;
        failures = 0;
      } catch (error) {
        failures++;
        console.warn(`english detail ${record.contentid}: ${error.message}`);
      }
    }
  }));
  if (failures >= MAX_FAILURES_IN_A_ROW) console.warn("english: too many failures in a row, stopping early");

  const sorted = Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)));
  const after = `${JSON.stringify({ places: sorted }, null, 1)}\n`;
  console.log(`english: fetched ${fetched}, ${Object.values(sorted).filter((record) => record.overview).length} places with a description`);
  if (after === before) return;
  // Write next to the file and rename, so an interrupted run cannot leave broken JSON for the build.
  const temporary = new URL(`${ENGLISH_FILE.href}.tmp`);
  await writeFile(temporary, after);
  await rename(temporary, ENGLISH_FILE);
}

try {
  await refresh();
} catch (error) {
  console.warn(`english: skipped, previous data kept. ${error.message}`);
}
