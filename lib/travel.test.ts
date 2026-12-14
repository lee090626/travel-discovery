import { describe, expect, it } from "vitest";
import { getAllTravelItems, getEndedEventItems, getEventMonths, getMonthEvents, getTravelPage, groupEventsByDate, type TravelItem } from "@/lib/travel";

const event = (id: string, start: string, end: string): TravelItem => ({
  id, title: id, regionSlug: "seoul", regionName: "서울", themeSlug: "events", contentTypeId: "15",
  eventStartDate: start, eventEndDate: end, sourceName: "test", sourceUrl: "https://example.com",
});

describe("groupEventsByDate", () => {
  const items = [
    event("weekend", "20261128", "20261128"),
    event("spans", "20261101", "20261231"),
    event("later", "20261210", "20261212"),
    event("ended", "20261101", "20261125"),
    event("farAway", "20270301", "20270302"),
  ];

  it("splits weekday builds into the coming weekend and the next 30 days", () => {
    const { saturday, sunday, weekend, nextMonth } = groupEventsByDate(items, "20261126");
    expect([saturday, sunday]).toEqual(["20261128", "20261129"]);
    expect(weekend.map((item) => item.id)).toEqual(["spans", "weekend"]);
    expect(nextMonth.map((item) => item.id)).toEqual(["later"]);
  });

  it("uses the current weekend when built on Sunday", () => {
    expect(groupEventsByDate(items, "20261129").saturday).toBe("20261128");
  });
});

it("loads snapshot places with descriptions", async () => {
  const items = await getAllTravelItems();
  expect(items.length).toBeGreaterThan(0);
  expect(items.every((item) => item.description)).toBe(true);
});

describe("monthly events", () => {
  it("lists the build month and the next two", () => {
    expect(getEventMonths("20261126")).toEqual(["2026-11", "2026-12", "2027-01"]);
  });

  it("keeps events overlapping the month that have not ended", () => {
    const items = [
      event("spans", "20261101", "20270115"),
      event("dec", "20261231", "20261231"),
      event("jan", "20270101", "20270102"),
      event("ended", "20261201", "20261202"),
    ];
    expect(getMonthEvents(items, "2026-12", "20261210").map((item) => item.id)).toEqual(["spans", "dec"]);
  });
});

it("keeps ended snapshot events as separate pages, out of listings", async () => {
  const [listed, ended] = await Promise.all([getAllTravelItems(), getEndedEventItems()]);
  const listedIds = new Set(listed.map((item) => item.id));
  expect(ended.every((item) => item.themeSlug === "events" && !listedIds.has(item.id))).toBe(true);
  if (ended[0]) expect((await getTravelPage(ended[0].id))?.ended).toBe(true);
  if (listed[0]) expect((await getTravelPage(listed[0].id))?.ended).toBe(false);
});

it("maps snapshot coordinates and si-gun-gu codes", async () => {
  const items = await getAllTravelItems();
  const located = items.filter((item) => item.location);
  expect(located.length).toBeGreaterThan(0);
  expect(located.every(({ location }) => location && location.lat > 33 && location.lat < 39 && location.lng > 124 && location.lng < 132)).toBe(true);
  expect(items.some((item) => item.sigunguCode)).toBe(true);
  expect(items.every((item) => !item.sigunguCode || /^\d{5}$/.test(item.sigunguCode))).toBe(true);
});
