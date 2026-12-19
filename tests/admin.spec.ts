import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("password session, isolated PostgreSQL and signed TUS upload", async ({
  page,
  request,
}) => {
  await page.route(/\.supabase\.co\//, (route) => route.abort());
  page.setDefaultTimeout(8500);
  page.on("pageerror", (e) => console.log(e.message.slice(0, 200)));
  page.on("dialog", (d) => d.accept());
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const input = (name: string) => page.getByLabel(name, { exact: true });
  const saved = async () => {
    await button("저장").click();
    await expect(page.locator(".dock [role=status]")).toContainText(
      "저장 완료",
    );
  };
  await page.goto("/admin");
  await page.evaluate(() => localStorage.setItem("admin", "true"));
  const fakeSession = [Date.now() + 60000, "a".repeat(32), "b".repeat(43)].join(
    ".",
  );
  const forged = await page.request.get("/admin/projects", {
    headers: { Cookie: "__Host-ksh-session=" + fakeSession },
    maxRedirects: 0,
  });
  expect(forged.status()).toBe(307);
  await page.goto("/admin/design");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.locator("input")).toHaveCount(1);
  for (const path of ["/api/cms", "/api/upload"]) {
    expect(
      (
        await page.request.post(path, {
          data: {},
          headers: { Origin: "http://127.0.0.1:3110" },
        })
      ).status(),
    ).toEqual(403);
  }
  await input("PASSWORD").fill(randomUUID());
  await button("ACCESS SYSTEM").click();
  await expect(page.locator("form [role=alert]")).toContainText(
    "ACCESS DENIED",
  );
  await expect(page.locator("form [role=alert]")).toContainText(
    "비밀번호가 올바르지 않습니다.",
  );
  await input("PASSWORD").fill(process.env.KSH_TEST_PASSWORD!);
  await button("ACCESS SYSTEM").click();
  await expect(page.getByText("전체 프로젝트")).toBeVisible();
  await page.reload();
  await expect(page.getByText("전체 프로젝트")).toBeVisible();
  const cookie = (await page.context().cookies()).find(
    (c) => c.name === "__Host-ksh-session",
  );
  expect(
    cookie?.httpOnly && cookie.secure && cookie.sameSite === "Strict",
  ).toBe(true);
  expect(
    await page.evaluate(() => document.cookie.includes("ksh-session")),
  ).toBe(false);
  const upload = {
    action: "prepare",
    size: 500,
    type: "image/png",
    folder: "unrelated",
  };
  for (const [origin, status] of [
    ["https://unrelated.invalid", 403],
    ["http://127.0.0.1:3110", 400],
  ] as const) {
    const denied = await page.request.post("/api/upload", {
      data: upload,
      headers: { Origin: origin },
    });
    expect(denied.status()).toBe(status);
  }
  await page.screenshot({ path: ".local/screens/dashboard.png" });
  await page.goto("/admin/projects/new");
  await expect(button("저장")).toHaveCount(0);
  await expect(button("저장 및 공개")).toBeVisible();
  await expect(page.getByText(/임시저장 상태에서는 관리자만/)).toBeVisible();
  await input("프로젝트명").fill("검증용 프로젝트");
  await input("URL 슬러그").fill("browser-check");
  await input("외부 사이트").fill(
    "https://github.com/EdgeRunner107/Kallashinikov",
  );
  await page
    .locator("input[multiple]")
    .setInputFiles(["public/samples/sheet.webp", "public/samples/led.webp"]);
  await expect(page.locator(".sortable")).toHaveCount(2, { timeout: 12000 });
  await page
    .locator(".sortable")
    .first()
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/samples/report.webp");
  await expect(page.locator(".sortable").first()).toContainText("업로드 완료");
  await page
    .locator("label")
    .filter({ hasText: "+ 동영상 업로드" })
    .locator("input")
    .setInputFiles("public/samples/chart.mp4");
  await expect(page.locator(".sortable")).toHaveCount(3);
  await page
    .locator(".sortable")
    .last()
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/samples/score.mp4");
  await expect(page.locator(".sortable").last()).toContainText("업로드 완료");
  await button("+ YouTube 추가").click();
  await input("YouTube URL").fill("https://youtu.be/M7lc1UVf-VE");
  await page
    .locator(".sortable")
    .first()
    .getByText("끝", { exact: true })
    .click();
  await button("임시저장").click();
  await expect(page).toHaveURL(/projects\/[0-9a-f-]{36}/);
  expect((await page.request.get("/projects/browser-check")).status()).toBe(
    404,
  );
  await expect(page.locator(".sortable")).toHaveCount(4);
  await expect(
    page.locator(".sortable").first().locator(".thumb.large img"),
  ).toBeVisible();
  const file = await page
    .locator(".sortable")
    .first()
    .locator(".thumb.large img")
    .getAttribute("src");
  expect(file).toMatch(/^\/files\/private\/projects\//);
  expect((await request.get(file!)).status()).toBe(404);
  expect((await page.request.get(file!)).status()).toBe(200);
  await page.screenshot({ path: ".local/screens/edit.png" });
  await page.locator(".sortable").first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".local/screens/media.png" });
  const openList = await page.context().newPage();
  await openList.goto("http://127.0.0.1:3110/work");
  await expect(openList.locator(".project")).toHaveCount(5);
  await expect(openList.getByText("검증용 프로젝트")).toHaveCount(0);
  await button("저장 및 공개").click();
  await expect(page.locator(".dock [role=status]")).toHaveText("저장 완료");
  await expect(openList.locator(".project")).toHaveCount(6);
  const visible = await request.get(file!);
  expect(visible.status()).toBe(200);
  expect(visible.headers()["cache-control"]).toContain("no-store");
  await expect(openList.locator(".project h3").first()).toHaveText(
    "검증용 프로젝트",
  );
  await openList.close();
  await page.goto("/");
  await expect(page.locator(".project")).toHaveCount(6);
  await expect(page.locator(".projects .heading b")).toHaveText("06");
  await expect(page.locator(".project h3").first()).toHaveText(
    "검증용 프로젝트",
  );
  await expect(page.locator(".project").first().locator(".sample")).toHaveCount(
    0,
  );
  await expect(page.locator(".project .sample")).toHaveCount(5);
  await expect(page.locator(".project .hud")).toHaveCount(14);
  await page.locator(".hud").first().click();
  await button("다음 미디어").click();
  await page.waitForFunction(
    () => document.querySelector("video")?.readyState === 4,
    null,
    { timeout: 6000 },
  );
  await button("다음 미디어").click();
  await expect(page.locator("iframe")).toHaveAttribute(
    "src",
    /embed\/M7lc1UVf-VE/,
  );
  await expect(page.getByText("YouTube에서 열기")).toHaveAttribute(
    "href",
    "https://youtu.be/M7lc1UVf-VE",
  );
  await page.waitForTimeout(2400);
  const frame = page
    .frames()
    .find((f) => f.url().includes("youtube-nocookie.com/embed"));
  console.log(
    "YouTube player state",
    await frame
      ?.evaluate(() => {
        const v = document.querySelector("video");
        return v?.currentTime || document.body.innerText.slice(0, 100);
      })
      .catch(() => "unavailable"),
  );
  await page.keyboard.press("Escape");
  await page.goto("/projects/browser-check");
  await expect(page.getByRole("link", { name: "사이트 방문" })).toHaveAttribute(
    "href",
    "https://github.com/EdgeRunner107/Kallashinikov",
  );
  const opened = page.waitForEvent("popup");
  await page.getByRole("link", { name: "사이트 방문" }).click();
  const external = await opened;
  await external.waitForURL("https://github.com/EdgeRunner107/Kallashinikov", {
    waitUntil: "commit",
  });
  await external.close();
  await page.goto("/admin/projects");
  await page.locator(".sortable").last().getByText("↑5").click();
  await expect(page.locator(".sortable").first()).toContainText("검증용");
  await saved();
  await page.reload();
  await expect(page.locator(".sortable").first()).toContainText("검증용");
  await page
    .locator('[id^="DndLiveRegion"]')
    .first()
    .waitFor({ state: "attached" });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const drag = page.locator(".handle").first(),
    rect = (await page.locator(".handle").nth(1).boundingBox())!;

  await drag.hover();
  await page.mouse.down();
  await page.mouse.move(rect.x + 16, rect.y + 12, { steps: 25 });
  await page.waitForTimeout(300);

  await page.screenshot({ path: ".local/screens/drag.png" });
  await page.mouse.up();
  await page.waitForTimeout(250);

  await expect(page.locator(".sortable").nth(1)).toContainText("검증용");
  await saved();
  await page.screenshot({ path: ".local/screens/list.png" });
  await page
    .locator(".sortable")
    .nth(1)
    .getByText("수정", { exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "공개 상태" })
    .selectOption("private");
  await saved();
  expect((await request.get(file!)).status()).toBe(404);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.reload();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.screenshot({ path: ".local/screens/mobile-edit.png" });
  await page.goto("/");
  await expect(page.locator(".project")).toHaveCount(5);
  await expect(page.locator(".projects .heading b")).toHaveText("05");
  await expect(page.locator(".sample")).toContainText("샘플");
  await expect(page.getByText("검증용 프로젝트")).toHaveCount(0);
  expect((await page.request.get("/projects/browser-check")).status()).toBe(
    404,
  );
  await page.goto("/work");
  await expect(page.locator(".project")).toHaveCount(5);
  await expect(page.locator(".hud")).toHaveCount(10);
  await page.getByText("상세보기").first().click();
  await expect(page.locator("h1")).toHaveText("자동엑셀");
  await expect(page.locator(".sample")).toContainText("샘플");
  await page.reload();
  await expect(page.locator(".hud")).toHaveCount(3);
  await page.goto("/about");
  await expect(page.locator(".sample")).toHaveCount(0);
  for (const name of [
    "hero",
    "settings",
    "navigation",
    "about",
    "contact",
    "gallery",
  ]) {
    await page.goto("/admin/" + name);
    await expect(page.locator("main h1")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(360);
  }
  await page.goto("/admin/design");
  await page.locator('input[type="color"]').first().fill("#07080a");
  await button("미리보기").click();
  await expect(page.locator(".site")).toHaveCSS(
    "background-color",
    "rgb(7, 8, 10)",
  );
  await button("미리보기 닫기 ×").click();
  await saved();
  await page.reload();
  await expect(page.locator('input[type="color"]').first()).toHaveValue(
    "#07080a",
  );
  await page.screenshot({ path: ".local/screens/design.png" });
  await page.goto("/admin/projects");
  await page
    .locator(".sortable")
    .filter({ hasText: "검증용" })
    .getByText("수정", { exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "소속 프로젝트" })
    .first()
    .selectOption({ label: "자동엑셀" });
  await saved();
  await page.reload();
  await expect(page.locator(".sortable")).toHaveCount(3);
  await page.goto("/admin/projects");
  await page
    .locator(".sortable")
    .filter({ hasText: "검증용" })
    .getByText("삭제")
    .click();
  await saved();
  await page.reload();
  await expect(page.locator(".sortable")).toHaveCount(5);
  await button("로그아웃").click();
  await expect(page.getByRole("heading")).toHaveText("ADMIN ACCESS");
  await page.goto("/admin/projects");
  await expect(page).toHaveURL(/\/admin$/);
  for (let i = 0; i < 6; i++) {
    const attempt = await page.request.post("/api/session", {
      data: { password: randomUUID() },
      headers: { Origin: "http://127.0.0.1:3110" },
    });
    expect(attempt.status()).toBe(i === 5 ? 429 : 401);
  }
});
