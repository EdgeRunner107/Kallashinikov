import { test, expect, type Page } from "@playwright/test";
import samples from "../lib/preview.json";

const excel = (page: Page) =>
  page.locator('.project:has(a[href="/projects/auto-excel"])');
async function checkList(page: Page) {
  const projects = page.locator(".project");
  await expect(projects.locator("h3")).toContainText(
    samples.projects.map((p) => p.title),
  );
  await expect(page.locator(".projects .heading b")).toHaveText(
    String(await projects.count()).padStart(2, "0"),
  );
}
test.use({
  baseURL: "http://127.0.0.1:3000",
  channel: "chrome",
  reducedMotion: "reduce",
});
test("layout and touch browser sizes", async ({ page }) => {
  await page.goto("/");
  await checkList(page);
  for (const width of [1920, 1440, 1280, 1024, 768, 430, 390, 375, 360, 320]) {
    await page.setViewportSize({ width, height: width > 1000 ? 1020 : 844 });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    expect(
      await page
        .locator(".hero h1 span")
        .last()
        .evaluate(
          (e) => e.clientHeight / parseFloat(getComputedStyle(e).lineHeight),
        ),
    ).toBeLessThan(1.1);
    if ([1440, 390].includes(width)) {
      await page.evaluate(async () => {
        for (const img of document.images) {
          img.loading = "eager";
          await img.decode().catch(() => {});
        }
      });
      await page.screenshot({
        path: ".local/screens/" + width + ".png",
        fullPage: true,
      });
    }
  }
});
test("public navigation, mixed gallery, player teardown and access control", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "PROJECTS", exact: true }).click();
  await expect(page).toHaveURL(/#projects/);
  await excel(page).locator(".hud").first().click();
  await page.getByRole("button", { name: "확대", exact: true }).click();
  await expect(page.locator(".viewerBar")).toContainText("150%");
  await page.getByRole("button", { name: "축소", exact: true }).click();
  await page.getByRole("button", { name: "다음 미디어" }).click();
  await page.waitForFunction(() => {
    const v = document.querySelector<HTMLVideoElement>("dialog video");
    return v && !v.paused && v.currentTime > 0;
  });
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("dialog video")).toHaveCount(0);
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("dialog video")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
  await excel(page).getByText("상세보기").click();
  await expect(page.locator("h1")).toHaveText("자동엑셀");
  await page.reload();
  await expect(page.locator(".hud")).toHaveCount(3);
  await page.getByText("ABOUT", { exact: true }).click();
  await expect(page.locator("h1")).toHaveText("KALLASHINIKOV");
  await page
    .getByRole("navigation")
    .getByText("CONTACT", { exact: true })
    .click();
  await expect(page.locator(".empty")).toBeVisible();
  await page.goto("/work");
  await checkList(page);
  await page.goto("/admin/design");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading")).toContainText("ADMIN ACCESS");
  await page.screenshot({ path: ".local/screens/login.png" });
  expect(
    (
      await page.request.post("/api/cms", {
        data: { site: {} },
        headers: { Origin: "http://127.0.0.1:3000" },
      })
    ).status(),
  ).toBe(403);
});
test("mobile swipe and hamburger navigation", async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  await page.goto("http://127.0.0.1:3000");
  const rail = excel(page).locator(".rail");
  await rail.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  const r = (await rail.boundingBox())!;
  const dev = await page.context().newCDPSession(page);
  for (let i = 0; i <= 10; i++)
    await dev.send("Input.dispatchTouchEvent", {
      type: i === 0 ? "touchStart" : "touchMove",
      touchPoints: [{ x: r.x + 300 - 25 * i, y: r.y + 80 }],
    });
  await dev.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect
    .poll(() => rail.evaluate((e) => e.scrollLeft))
    .toBeGreaterThan(200);
  await page.getByRole("button", { name: "메뉴" }).tap();
  await page.getByRole("navigation").getByText("ABOUT").tap();
  await expect(page.locator("h1")).toHaveText("KALLASHINIKOV");
  await page.close();
});
