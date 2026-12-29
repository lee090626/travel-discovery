import { expect, type Locator, type Page, test } from "@playwright/test";

// 핵심 작업의 단계 수가 다시 늘지 않게 지킨다. 휴대폰 첫 화면에서 넘기지 않고 다음 것을 누를 수 있어야 한다.
test.use({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
test.beforeEach(({ context }) => context.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, (route) => route.abort()));

/** 화면을 넘기지 않은 채, 아래 메뉴에 가리지 않고 다 보이는지 확인하고 누른다. */
async function tapInView(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  const box = await target.boundingBox();
  const menu = await page.locator(".mobile-nav").boundingBox();
  expect(box && menu && box.y >= 0 && box.y + box.height <= menu.y, "첫 화면에 보여야 한다: " + target).toBe(true);
  await target.click();
}

const card = (page: Page, index: number) => page.locator("main .place-card strong").nth(index);

test("지역과 테마로 찾기: 세 번 누르면 장소가 열린다", async ({ page }) => {
  await page.goto("/");
  await tapInView(page, page.locator('.region-picker a[href="/regions/busan"]'));
  await expect(page).toHaveURL(/\/regions\/busan$/);
  await tapInView(page, page.locator('.page-tabs a[href="/regions/busan/culture"]'));
  await expect(page).toHaveURL(/\/busan\/culture$/);
  await tapInView(page, card(page, 2));
  await expect(page).toHaveURL(/\/places\//);
});

test("이름으로 찾기: 입력하고 한 번 누르면 장소가 열리고, 홈에서 다시 열 수 있다", async ({ page, request }) => {
  const list: string[][] = await (await request.get("/suggest.json")).json();
  const [name, , href] = list.find(([label, , path]) => path.startsWith("/places/") && list.filter(([other]) => other.includes(label)).length === 1) as string[];
  await page.goto("/", { waitUntil: "networkidle" });
  const input = page.getByRole("searchbox", { name: "여행지 검색" });
  await input.fill(name);
  await expect(page.locator(".search-suggestions a")).toHaveCount(1);
  await input.press("Escape");
  await expect(page.locator(".search-suggestions")).toHaveCount(0);
  await input.fill(name + " ");
  await tapInView(page, page.locator('.search-suggestions a[href="' + href + '"]'));
  await expect(page).toHaveURL(new RegExp(href + "$"));

  await page.goto("/");
  await expect(input).toHaveValue("");
  await tapInView(page, page.locator('.recent-visits a[href="' + href + '"]'));
  await expect(page).toHaveURL(new RegExp(href + "$"));
});

test("바로 가기 목록: Tab으로 벗어나면 닫히고, 스크립트보다 먼저 누른 입력창에서도 열린다", async ({ page }) => {
  let release = () => {};
  const ready = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/*.js", async (route) => { await ready; await route.continue(); });
  await page.goto("/", { waitUntil: "commit" });
  const input = page.getByRole("searchbox", { name: "여행지 검색" });
  await input.focus();
  release();
  await page.waitForLoadState("networkidle");
  await input.pressSequentially("부산");
  const links = page.locator(".search-suggestions a");
  await expect(links).toHaveCount(5);
  await links.last().focus();
  await page.keyboard.press("Tab");
  await expect(links).toHaveCount(0);
});

test("장소에서 바로 하기: 길찾기와 근처 장소가 첫 화면에 있다", async ({ page }) => {
  await page.goto("/regions/busan/culture");
  await card(page, 0).click();
  const actions = page.getByRole("navigation", { name: "바로 하기" });
  const route = actions.locator(".route-link");
  await expect(route).toHaveAttribute("href", /^https:\/\/map\.kakao\.com\/link\/(to|search)\//);
  await expect(route).toHaveAttribute("target", "_blank");
  await expect(actions.locator('[data-kind="stay"]')).toContainText("광고");
  await expect(actions.locator('[data-kind="stay"]')).toHaveAttribute("rel", /sponsored/);
  await tapInView(page, actions.locator('[data-kind="nearby"]'));
  await expect(page.locator("#nearby .place-card").first()).toBeInViewport();
});
