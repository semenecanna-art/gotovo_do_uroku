import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
});
const base = process.env.TEST_BASE_URL ?? "http://127.0.0.1:4175";

async function visit() {
  const context = await browser.newContext();
  let tagRequests = 0;
  await context.route("https://www.googletagmanager.com/**", (route) => {
    tagRequests += 1;
    return route.fulfill({ status: 200, contentType: "text/javascript", body: "" });
  });
  const page = await context.newPage();
  await page.goto(base);
  return { context, page, tagRequests: () => tagRequests };
}

try {
  const declined = await visit();
  await declined.page.getByRole("button", { name: "Відхилити" }).waitFor();
  assert.equal(declined.tagRequests(), 0, "Tag loaded before consent");
  await declined.page.getByRole("button", { name: "Відхилити" }).click();
  assert.equal(declined.tagRequests(), 0, "Tag loaded after rejection");
  await declined.context.close();

  const accepted = await visit();
  await accepted.page.getByRole("button", { name: "Дозволити аналітику" }).click();
  await accepted.page.waitForFunction(() => Boolean(window.gtag));
  assert.equal(accepted.tagRequests(), 1, "Google tag loaded more than once");
  const link = accepted.page.locator("a[data-analytics-vseosvita]").first();
  const id = await link.getAttribute("data-material-id");
  await accepted.context.route("https://vseosvita.ua/**", (route) => route.abort());
  await link.click();
  const events = await accepted.page.evaluate(() =>
    window.dataLayer?.filter(
      (entry) => Array.isArray(entry) && entry[0] === "event" && entry[1] === "vseosvita_material_click",
    ),
  );
  assert.equal(events?.length, 1, "One click must generate one material event");
  assert.equal(events[0][2].material_id, id);
  await accepted.context.close();
  console.log("GA4 consent and single material click: OK");
} finally {
  await browser.close();
}
