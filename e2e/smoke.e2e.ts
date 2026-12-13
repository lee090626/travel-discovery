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
