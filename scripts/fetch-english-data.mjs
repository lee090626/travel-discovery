// Collects English tourism data (TourAPI EngService2) into data/kto-snapshot-en.json.
//
// This is an extra: whatever goes wrong here, the script keeps the previous file and exits 0,
// so neither the Korean refresh nor the build depends on the English API being up or approved.
//
// Lists are read in full on every run (about 15 requests). Details are cached and only fetched
// for new or modified places, at most EN_DETAIL_LIMIT per run.
import { readFile, rename, writeFile } from "node:fs/promises";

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
const RETRY_DELAYS = [2, 10];
const MAX_FAILURES_IN_A_ROW = 9;
const DETAIL_DEADLINE_MS = 10 * 60000;
const MATCH_KM = 3;

// EngService2 numbers content types differently; the site uses the Korean numbers.
const KOREAN_TYPE = { 75: "28", 76: "12", 78: "14", 82: "39", 85: "15" };
// Without a Korean page, only places worth a trip on their own are kept (not every restaurant).
const STANDALONE_TYPES = ["12", "14", "15"];
const LDONG_TO_AREA = { 11: "1", 28: "2", 30: "3", 27: "4", 29: "5", 26: "6", 31: "7", 36110: "8", 41: "31", 42: "32", 51: "32", 43: "33", 44: "34", 47: "35", 48: "36", 45: "37", 52: "37", 46: "38", 50: "39" };
const LIST_FIELDS = ["addr1", "cat1", "cpyrhtDivCd", "eventenddate", "eventstartdate", "firstimage", "mapx", "mapy", "modifiedtime", "title"];

const serviceKey = process.env.KTO_SERVICE_KEY;

const filled = (record) => Object.fromEntries(Object.entries(record).filter(([, value]) => (value ?? "") !== ""));
const koreaDateKey = (offsetDays) => new Date(Date.now() + offsetDays * 86400000 + 9 * 3600000).toISOString().slice(0, 10).replaceAll("-", "");

async function request(endpoint, params) {
  const url = new URL("https://apis.data.go.kr/B551011/EngService2/" + endpoint);
  url.search = new URLSearchParams({ serviceKey, MobileOS: "ETC", MobileApp: "TravelDiscovery", _type: "json", ...params });
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      // The parser quotes the body in its message, and a gateway error page could echo the key.
      const payload = await response.json().catch(() => { throw new Error("response is not JSON"); });
      const code = payload?.response?.header?.resultCode ?? payload?.resultCode;
      if (code !== "0000") throw new Error(`resultCode ${code}`);
      // One item comes as an object, and no items as an empty string.
      return [payload.response.body?.items?.item || []].flat();
    } catch (error) {
      const cause = error.cause?.code || error.cause?.message;
      if (attempt >= RETRY_DELAYS.length) throw new Error(`${endpoint} ${JSON.stringify(params)} failed: ${error.message}${cause ? ` (${cause})` : ""}`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS[attempt] * 1000));
    }
  }
}

async function requestAll(endpoint, englishType, params) {
  const records = [];
  for (let page = 1; page <= MAX_LIST_PAGES; page++) {
    const batch = await request(endpoint, { ...params, numOfRows: String(PAGE_SIZE), pageNo: String(page) });
    records.push(...batch.map((record) => ({ ...record, englishType, contenttypeid: KOREAN_TYPE[englishType], areacode: record.areacode || LDONG_TO_AREA[record.lDongRegnCd] })));
    if (batch.length < PAGE_SIZE) break;
  }
  return records.filter((record) => record.contentid && record.title);
}

const nameKey = (name) => String(name).replace(/\[[^\]]*\]|\([^)]*\)/g, "").replace(/[^0-9a-z가-힣]/gi, "").toLowerCase();

function distanceKm(a, b) {
  const [lat1, lng1, lat2, lng2] = [a.mapy, a.mapx, b.mapy, b.mapx].map(Number);
  if (![lat1, lng1, lat2, lng2].every((number) => number > 0)) return undefined;
  return Math.hypot((lng2 - lng1) * Math.cos((lat1 * Math.PI) / 180), lat2 - lat1) * 111.2;
}

// The two services share no id. English titles carry the Korean name in parentheses
// ("Gyeongbokgung Palace (경복궁)"), so match on that name and confirm with coordinates.
function koreanMatcher({ regions, details }) {
  const places = Object.entries(regions).flatMap(([area, records]) => records.map((record) => ({ ...details[record.contentid], ...record, area })));
  const byName = Map.groupBy(places, (place) => nameKey(place.title));
  return (record) => {
    const name = [...String(record.title).matchAll(/\(([^()]*[가-힣][^()]*)\)/g)].at(-1)?.[1];
    const candidates = (name && byName.get(nameKey(name)) || [])
      .filter((place) => (place.contenttypeid === "15") === (record.contenttypeid === "15"))
      .map((place) => ({ place, km: distanceKm(record, place) }));
    const [closest] = candidates.filter(({ km }) => km <= MATCH_KM).sort((a, b) => a.km - b.km);
    if (closest) return closest.place.contentid;
    // Without coordinates, trust the name only when it is unique and the region agrees.
    const [{ place, km } = {}, ...others] = candidates;
    return place && km === undefined && !others.length && place.area === record.areacode ? place.contentid : undefined;
  };
}

async function fetchDetail({ contentid, englishType }) {
  const [common] = await request("detailCommon2", { contentId: contentid });
  if (!common) return {};
  // Hours are a bonus: a place is still useful when this second request fails.
  // Ask again next run, though; modifiedtime alone would leave the hours missing for good.
  const [intro = {}] = await request("detailIntro2", { contentId: contentid, contentTypeId: englishType }).catch(() => [{ retry: true }]);
  return filled({
    retry: intro.retry,
    overview: common.overview,
    homepage: common.homepage,
    tel: common.tel,
    hours: intro.usetime || intro.usetimeculture || intro.opentimefood || intro.usetimeleports || intro.playtime,
    closed: intro.restdate || intro.restdateculture || intro.restdatefood || intro.restdateleports,
    fee: intro.usefee || intro.usefeeleports || intro.usetimefestival,
  });
}

async function refresh() {
  if (!serviceKey) throw new Error("KTO_SERVICE_KEY is not set");
  const findKorean = koreanMatcher(JSON.parse(await readFile(KOREAN_FILE, "utf8")));
  const before = await readFile(ENGLISH_FILE, "utf8");
  const saved = JSON.parse(before).places;

  // Any list failure throws, which keeps the previous file.
  const listed = [];
  for (const type of ["76", "78", "75", "82"]) listed.push(...await requestAll("areaBasedList2", type, { contentTypeId: type }));
  // Festivals come from their own endpoint because the area list has no dates.
  listed.push(...await requestAll("searchFestival2", "85", { eventStartDate: koreaDateKey(-30) }));

  const taken = new Set(Object.values(saved).map((record) => record.koId).filter(Boolean));
  for (const record of listed) {
    record.koId = saved[record.contentid]?.koId;
    const match = record.koId ? undefined : findKorean(record);
    if (match && !taken.has(match)) {
      record.koId = match;
      taken.add(match);
    }
  }

  // New places: those with a Korean page first, then standalone ones up to the limit of their area.
  const known = listed.filter((record) => saved[record.contentid]);
  const fresh = listed.filter((record) => !saved[record.contentid]);
  const standalone = {};
  for (const { koId, areacode } of Object.values(saved)) if (!koId) standalone[areacode] = (standalone[areacode] ?? 0) + 1;
  const isWorthwhile = ({ koId, contenttypeid, areacode, firstimage }) => {
    if (koId || !STANDALONE_TYPES.includes(contenttypeid) || !areacode || !firstimage) return false;
    standalone[areacode] = (standalone[areacode] ?? 0) + 1;
    return standalone[areacode] <= MAX_STANDALONE_PER_AREA;
  };
  const added = [...fresh.filter((record) => record.koId), ...fresh.filter(isWorthwhile)].slice(0, Math.max(0, MAX_PLACES - Object.keys(saved).length));
  const stale = known.filter(({ contentid, modifiedtime }) => saved[contentid].retry || saved[contentid].modifiedtime !== modifiedtime);
  const pending = [...stale, ...added];
  console.log(`english: ${listed.length} listed, ${taken.size} matched to Korean places, ${pending.length} details pending`);

  const places = { ...saved };
  // A match found later links the pages, but never changes the address of a published page.
  for (const { contentid, koId } of known) if (koId) places[contentid] = { ...places[contentid], koId };

  const queue = pending.slice(0, DETAIL_LIMIT);
  const deadline = Date.now() + DETAIL_DEADLINE_MS;
  let fetched = 0;
  let failures = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length && failures < MAX_FAILURES_IN_A_ROW && Date.now() < deadline) {
      const record = queue.shift();
      const { contentid, koId, areacode, contenttypeid } = record;
      try {
        const detail = await fetchDetail(record);
        const fields = Object.fromEntries(LIST_FIELDS.map((key) => [key, record[key]]));
        places[contentid] = { ...filled({ pageId: saved[contentid]?.pageId ?? koId ?? `e${contentid}`, koId, areacode, contenttypeid, ...fields }), ...detail };
        fetched++;
        failures = 0;
      } catch (error) {
        failures++;
        console.warn(`english detail ${contentid}: ${error.message}`);
      }
    }
  }));
  if (failures >= MAX_FAILURES_IN_A_ROW) console.warn("english: too many failures in a row, stopping early");

  const after = `${JSON.stringify({ places }, null, 1)}\n`;
  console.log(`english: fetched ${fetched}, ${Object.values(places).filter((record) => record.overview).length} places with a description`);
  if (after === before) return;
  // Write next to the file and rename, so an interrupted run cannot leave broken JSON for the build.
  const temporary = new URL(`${ENGLISH_FILE.href}.tmp`);
  await writeFile(temporary, after);
  await rename(temporary, ENGLISH_FILE);
}

await refresh().catch((error) => console.warn(`english: skipped, previous data kept. ${error.message}`));
