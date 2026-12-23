import { test as base, expect, type Page } from "@playwright/test";

// 1x1 투명 GIF. 외부 사진 대신 돌려줘 네트워크 없이도 같은 결과가 나오게 한다.
const PIXEL = Buffer.from("R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==", "base64");

// 모든 화면에서 외부 요청은 가짜로 응답하고, 콘솔 에러와 처리되지 않은 예외가 하나도 없어야 통과한다.
const test = base.extend<{ page: Page }>({
  page: async ({ context, page }, use) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push("console: " + message.text());
    });
    page.on("pageerror", (error) => problems.push("pageerror: " + error.message));
    // 팝업 창도 같이 막도록 page가 아닌 context에 건다.
    await context.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, (route) => {
      const type = route.request().resourceType();
      if (type === "image") return route.fulfill({ contentType: "image/gif", body: PIXEL });
      if (type === "stylesheet") return route.fulfill({ contentType: "text/css", body: "" });
      return route.fulfill({ status: 204 });
    });
    await use(page);
    expect(problems).toEqual([]);
  },
});

async function open(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(200);
}

test("홈: 첫 화면이 보이고, 검색하면 결과가 나온다", async ({ page }) => {
  await open(page, "/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("어디로 뽈뽈 가볼까요");
  await expect(page.getByRole("navigation", { name: "둘러보기" }).getByRole("link", { name: /지역별로/ })).toBeVisible();

  // 하이드레이션 전에 입력하면 React가 값을 되돌릴 수 있어, 스크립트가 다 받아질 때까지 기다린다.
  await page.waitForLoadState("networkidle");
  await page.getByRole("searchbox", { name: "여행지 검색" }).first().fill("부산");
  await page.getByRole("button", { name: "검색" }).first().click();
  await expect(page).toHaveURL(/\/search\?q=/);
  await expect(page.getByRole("heading", { level: 2, name: /곳을 찾았어요/ })).toBeVisible();
  await expect(page.locator(".search-results .place-card").first()).toBeVisible();
});

test("이번 주말 행사: 제목과 날짜 구역이 보인다", async ({ page }) => {
  await open(page, "/events");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("어디서 축제가 열릴까요");
  await expect(page.getByRole("heading", { level: 2, name: "한 달 안에 시작" })).toBeVisible();
});

test("지역 목록에서 여행지 상세로 이어진다", async ({ page }) => {
  await open(page, "/regions/busan");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("부산");
  const firstCard = page.locator(".place-card-link").first();
  const title = (await firstCard.locator("strong").textContent())?.trim();
  expect(title).toBeTruthy();
  await firstCard.click();
  await expect(page).toHaveURL(/\/places\//);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title as string);
});

test("링크는 마우스를 올리기 전까지 다른 페이지를 미리 받지 않는다", async ({ page }) => {
  const prefetched: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("_rsc=")) prefetched.push(request.url());
  });
  await open(page, "/");
  await page.waitForLoadState("networkidle");
  expect(prefetched).toEqual([]);

  await page.getByRole("navigation", { name: "둘러보기" }).getByRole("link", { name: /지역별로/ }).hover();
  await expect.poll(() => prefetched.some((url) => url.includes("/regions"))).toBe(true);
});

test("검색엔진용 정보: 구조화 데이터와 설명, RSS가 들어 있다", async ({ page, request }) => {
  const id = (await (await request.get("/search-index.json")).json()).places[0].id;
  for (const [path, type] of [["/", "WebSite"], ["/regions/busan", "CollectionPage"], ["/events", "CollectionPage"], ["/places/" + id, "WebPage"]]) {
    await open(page, path);
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent()) as string);
    expect(data["@graph"].map((node: { "@type": string }) => node["@type"]), path).toContain(type);
    await expect(page.locator('meta[name="description"]'), path).toHaveAttribute("content", /.{30,}/);
    await expect(page.locator("h1"), path).toHaveCount(1);
  }
  expect(await (await request.get("/rss.xml")).text()).toContain("<rss");
});

test("장소 카드는 미리 받지 않고, 누르면 새로고침 없이 이동한다", async ({ page }) => {
  const placeRequests: string[] = [];
  let documents = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/places/")) placeRequests.push(request.url());
    if (request.resourceType() === "document") documents += 1;
  });
  await open(page, "/regions/busan");
  await page.waitForLoadState("networkidle");
  const card = page.locator(".place-card-link").first();
  await card.hover();
  await page.waitForTimeout(500);
  expect(placeRequests).toEqual([]);

  await card.click();
  await expect(page).toHaveURL(/\/places\//);
  await expect(page.locator(".source-note")).toBeVisible();
  expect(documents).toBe(1);
});

test("영문판: 짝이 되는 한국어 페이지와 서로 가리키고, 제휴 링크가 규칙을 지킨다", async ({ page }) => {
  await open(page, "/en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.locator(".place-card-link").first().click();
  await expect(page).toHaveURL(/\/en\/places\//);
  const englishPath = new URL(page.url()).pathname;

  const offers = page.locator(".affiliate-note a");
  expect(await offers.count()).toBeGreaterThan(0);
  expect(await offers.count()).toBeLessThanOrEqual(2);
  for (const offer of await offers.all()) {
    await expect(offer).toHaveAttribute("rel", "sponsored noopener noreferrer");
    await expect(offer).toHaveAttribute("target", "_blank");
  }
  await expect(page.locator(".affiliate-note")).toContainText("commission");

  // 외부로 나가지 않게 이동만 막고, 클릭 기록이 남는지 본다.
  const click = page.evaluate(() => new Promise((resolve) => {
    document.addEventListener("click", (event) => event.preventDefault(), { once: true });
    window.addEventListener("affiliate-click", (event) => resolve((event as CustomEvent).detail), { once: true });
  }));
  await offers.first().click();
  expect(await click).toMatchObject({ page: englishPath, partner: expect.any(String), kind: expect.any(String) });

  // 언어 전환은 홈이 아니라 같은 장소의 한국어 페이지로 가고, 다시 누르면 돌아온다.
  await page.getByRole("link", { name: "한국어" }).click();
  await expect(page).toHaveURL(/\/places\//);
  expect(new URL(page.url()).pathname).not.toContain("/en/");
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
  await page.getByRole("link", { name: "English" }).click();
  await expect.poll(() => new URL(page.url()).pathname).toBe(englishPath);
});

test("없는 주소는 404 화면을 보여 준다", async ({ request }) => {
  const response = await request.get("/no-such-page");
  expect(response.status()).toBe(404);
  const html = await response.text();
  expect(html).toContain("길을 잃었어요");
  expect(html).toContain('href="/en"');
});
