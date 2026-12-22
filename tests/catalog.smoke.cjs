const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.LANI_BASE_URL || "http://127.0.0.1:3000";
const featured = ["schuco-living-md", "kommerling-88-md"];
const models = [
  ["schuco-living-md", "Schüco LivIng 82 MD"],
  ["schuco-living-as", "Schüco LivIng 82 AS"],
  ["schuco-ct70", "Schüco CT 70 AS"],
  ["kommerling-70-ad", "Kömmerling 70 AD"],
  ["kommerling-76-ad", "Kömmerling 76 AD"],
  ["kommerling-76-md", "Kömmerling 76 MD"],
  ["kommerling-88-md", "Kömmerling 88 MD"],
];

async function checkMobileScroll(browser) {
  // In-app browsers can resize the layout viewport as both toolbars slide away.
  const width = 393;
  const phone = await browser.newPage({
    viewport: { width, height: 673 }, isMobile: true, hasTouch: true,
    reducedMotion: "no-preference",
  });
  try {
    // A shared home page should open on the hero even if the copied URL
    // included the generic quote form. A customer's next click still works.
    await phone.goto(base + "/?fbclid=post&utm_source=facebook#oferte", { waitUntil: "networkidle" });
    assert.equal(phone.url(), new URL("/?fbclid=post&utm_source=facebook", base).href);
    assert.equal(await phone.evaluate(() => scrollY), 0);
    assert.equal(await phone.locator(".quick-whatsapp").isVisible(), false);
    await phone.locator("#facadeQuote").click();
    await phone.waitForURL(/#oferte$/);
    assert.equal(await phone.locator("#userService").inputValue(), "Fasada");

    await phone.goto(base + "/?profile=kommerling-88-md&fbclid=post#oferte", { waitUntil: "networkidle" });
    assert.equal(new URL(phone.url()).hash, "#oferte");
    assert.equal(await phone.locator("#userService").inputValue(), "Kömmerling 88 MD");
    await phone.waitForFunction(() => Math.abs(document.getElementById("oferte").getBoundingClientRect().top) < 10);

    await phone.goto(base + "/?fbclid=test", { waitUntil: "networkidle" });
    assert.equal(await phone.evaluate(() => scrollY), 0);
    await phone.waitForSelector("#installation-demo.lk-motion");
    await phone.waitForSelector("#udhezuesi.has-travel");
    await phone.waitForSelector("#koleksioni.tracking");
    const measure = () => phone.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return [
        scrollY, document.documentElement.scrollHeight,
        ...["profilet", "sistemet", "udhezuesi", "filozofia", "koleksioni", "oferte", "kontakti"]
          .map(id => Math.round(document.getElementById(id).getBoundingClientRect().top)),
        document.querySelector(".filmstrip").scrollLeft,
      ];
    });
    for (const section of ["sistemet", "udhezuesi", "koleksioni"]) {
      await phone.evaluate(id => {
        const top = scrollY + document.getElementById(id).getBoundingClientRect().top;
        scrollTo({ top: top + 280, behavior: "instant" });
      }, section);
      const before = await measure();
      for (const height of [769, 673]) {
        await phone.setViewportSize({ width, height });
        assert.deepEqual(await measure(), before, section + " moved on toolbar resize");
      }
    }
    await phone.reload({ waitUntil: "networkidle" });
    assert.equal(await phone.evaluate(() => scrollY), 0);
    assert.equal(await phone.locator(".quick-whatsapp").isVisible(), false);

    // Drop frames 46–60. The lighter sequence must keep moving in both
    // directions without losing the sticky scroll distance or moving the page.
    let blocked = 0;
    await phone.route("**/lock-3.bin", route => {
      blocked++;
      return route.fulfill({ status: 503, body: "" });
    });
    await phone.goto(base + "/?lock-test", { waitUntil: "networkidle" });
    const geometry = await phone.evaluate(() => {
      const lock = document.querySelector(".locking");
      return { start: lock.offsetTop, height: lock.offsetHeight,
        travel: lock.offsetHeight - lock.querySelector(".lock-stage").offsetHeight };
    });
    assert(geometry.travel > 0);
    for (const fraction of [.41, .48, .8, .43, 0]) {
      const top = geometry.start + Math.round(fraction * geometry.travel);
      await phone.evaluate(top => scrollTo({ top, behavior: "instant" }), top);
      await phone.waitForFunction(({ top, first }) => {
        const section = document.querySelector(".locking");
        return Math.abs(scrollY - top) < 1 && section.querySelector("canvas").hidden === first
          && Math.abs(section.querySelector(".lock-stage").getBoundingClientRect().top) < 1;
      }, { top, first: fraction === 0 });
      assert.equal(await phone.locator(".locking").evaluate(s => s.offsetHeight), geometry.height);
    }
    assert(blocked > 0 && blocked <= 2);
    console.log("PASS: phone toolbar changes keep scroll sections and gallery in place.");
  } finally {
    await phone.close();
  }
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.LANI_BROWSER_PATH || "/usr/bin/chromium",
    headless: true,
    args: ["--no-sandbox"],
  });
  try {
    await checkMobileScroll(browser);
    const page = await browser.newPage({
      reducedMotion: "reduce",
      viewport: { width: 1440, height: 1000 },
    });
    const chooseLanguage = async (lang) => {
      await page.locator(".languages summary").click();
      await page.locator('.languages [data-lang="' + lang + '"]').click();
      assert.equal(await page.locator("html").getAttribute("lang"), lang);
      assert.equal(await page.locator(".languages[open]").count(), 0);
    };
    const errors = [],
      bad = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("requestfailed", (r) => bad.push(r.url()));
    page.on("response", (r) => {
      if (r.status() >= 400) bad.push([r.url(), r.status()]);
    });
    const noSources = async () =>
      assert.equal(
        await page
          .locator(
            'a[href*="github.com"],a[href*="schueco.com"],a[href*="koemmerling.com"],.manufacturer-references,.profile-maker',
          )
          .count(),
        0,
      );
    await page.goto(base, { waitUntil: "networkidle" });
    const refreshAtTop = async () => {
      assert(await page.evaluate(() => window.scrollY > 0));
      const { pathname, search } = new URL(page.url());
      await page.reload({ waitUntil: "networkidle" });
      assert.equal(page.url(), new URL(pathname + search, base).href);
      assert.equal(await page.evaluate(() => window.scrollY), 0);
      assert.equal(await page.locator(".quick-whatsapp").isVisible(), false);
    };
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await refreshAtTop();
    await page.locator('#navigation a[href="#kontakti"]').click();
    await page.waitForURL("**/#kontakti");
    await refreshAtTop();
    assert.equal(await page.locator(".system-tabs,[data-product]").count(), 0);
    assert.equal(
      (await page.locator("#facadeHeading").textContent()).trim(),
      "Fasada strukturale",
    );
    assert.equal(
      await page.locator("#facadeImage").getAttribute("src"),
      "images/foto_1788828133911.webp",
    );
    await page.locator("#facadeQuote").click();
    assert.equal(await page.locator("#userService").inputValue(), "Fasada");

    assert.equal(await page.locator(".profile-card:visible").count(), 2);
    assert.equal(
      await page.locator("#mobileProfileSelect,[data-profile-select]").count(),
      0,
    );
    assert.equal(
      await page.locator("#otherProfiles").getAttribute("href"),
      "profilet/profilet-e-tjera.html",
    );
    await noSources();
    for (const lang of ["sq", "mk", "de", "en"]) {
      await chooseLanguage(lang);
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          ),
          false,
          "home overflow " + lang + " " + width,
        );
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base + "/index.html?profile=kommerling-88-md#oferte", {
      waitUntil: "networkidle",
    });
    await refreshAtTop();
    assert.equal(await page.locator("#userService").inputValue(), "Kömmerling 88 MD");
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    for (const id of featured) {
      assert(await page.locator("#profile-" + id).isVisible());
      assert.equal(
        await page
          .locator("#profile-" + id + " .profile-technical")
          .evaluate((el) => el.open),
        false,
      );
    }
    const first = await page.locator("#profile-schuco-living-md").boundingBox();
    const second = await page
      .locator("#profile-kommerling-88-md")
      .boundingBox();
    assert(second.y >= first.y + first.height);
    await page.locator("#otherProfiles").click();
    await page.waitForURL("**/profilet/profilet-e-tjera.html");
    const expected = models.filter(([id]) => !featured.includes(id));
    assert.deepEqual(
      await page
        .locator(".profile-detail")
        .evaluateAll((els) => els.map((el) => el.id)),
      expected.map(([id]) => "profile-" + id),
    );
    assert.equal(await page.locator(".profile-detail:visible").count(), 5);
    assert.equal(await page.locator("h1").count(), 1);
    assert.equal(await page.locator(".profile-detail h2").count(), 5);
    await noSources();
    for (const lang of ["sq", "mk", "de", "en"]) {
      await chooseLanguage(lang);
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          ),
          false,
          "collection overflow " + width,
        );
      }
    }
    await page.locator("#profile-kommerling-76-md .profile-quote").click();
    await page.waitForURL("**/index.html?profile=kommerling-76-md#oferte");
    assert.equal(
      await page.locator("#userService").inputValue(),
      "Kömmerling 76 MD",
    );
    console.log(
      "PASS: both homepage models are visible and stacked, no switching controls; other five profiles share one ordered page.",
    );
    for (let i = 0; i < models.length; i++) {
      const [id, name] = models[i];
      assert.equal(
        (
          await page.goto(base + "/profilet/" + id + ".html", {
            waitUntil: "networkidle",
          })
        ).status(),
        200,
      );
      assert.equal(await page.locator("h1").textContent(), name);
      assert.equal(await page.locator("h1").count(), 1);
      await noSources();
      assert.equal(
        await page.locator('link[rel="canonical"]').getAttribute("href"),
        "https://www.lanikompani.com/profilet/" + id + ".html",
      );
      assert.equal(
        await page.locator(".profile-previous").getAttribute("href"),
        i
          ? "../profilet/" + models[i - 1][0] + ".html"
          : "../index.html#profilet",
      );
      assert.equal(
        await page.locator(".profile-next").getAttribute("href"),
        i < models.length - 1
          ? "../profilet/" + models[i + 1][0] + ".html"
          : "../index.html#profilet",
      );
      for (const lang of ["sq", "mk", "de", "en"]) {
        await chooseLanguage(lang);
        assert((await page.title()).includes(name));
        for (const width of [320, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          assert.equal(
            await page.evaluate(
              () => document.documentElement.scrollWidth > innerWidth,
            ),
            false,
            id + " overflow " + lang + " " + width,
          );
        }
      }
      await page.waitForFunction(
        () => document.querySelector(".profile-technical").open,
      );
      const text = await page.locator(".profile-detail").innerText();
      if (id === "schuco-living-md") {
        assert(text.includes("0.96 W/(m²·K)"));
        assert(text.includes("47 dB(A)"));
      }
      if (id === "schuco-living-as") {
        assert(text.includes("1.0 W/(m²·K)"));
        assert(!text.includes("0.96"));
        assert.equal(
          await page
            .locator(".profile-cutaway")
            .getAttribute("data-photo-scope"),
          "family-reference",
        );
      }
      await page.locator(".profile-cutaway-button").click();
      assert(await page.locator("#galleryDialog").evaluate((e) => e.open));
      await page.keyboard.press("Escape");
      await page.locator(".profile-quote").click();
      await page.waitForURL("**/index.html?profile=" + id + "#oferte");
      assert.equal(await page.locator("#userService").inputValue(), name);
    }
    console.log(
      "PASS: seven directly accessible profile pages, ordered navigation, separate AS/MD values, photos and exact quotation selection.",
    );
    await page.goto(base + "/#profile-kommerling-76-md", {
      waitUntil: "networkidle",
    });
    await page.waitForURL(
      "**/profilet/profilet-e-tjera.html#profile-kommerling-76-md",
    );
    await page.goto(base + "/index.html?profile=kommerling-88-md#oferte", {
      waitUntil: "networkidle",
    });
    await page.evaluate(() => {
      window.__requests = [];
      window.open = (...a) => window.__requests.push(a);
    });
    await page.locator('[data-channel="whatsapp"]').click();
    assert.equal(await page.evaluate(() => window.__requests.length), 0);
    await page.locator("#userName").fill("Test Client");
    await page.locator("#userPhone").fill("+389 70 123 456");
    await page.locator(".quote-options>summary").click();
    await page.locator("#userQuantity").fill("4");
    await page.locator('[data-channel="whatsapp"]').click();
    const message = decodeURIComponent(
      await page.evaluate(() => window.__requests[0][0]),
    );
    assert(message.includes("Kömmerling 88 MD"));
    assert(message.includes("Quantity: 4"));
    assert(!message.includes("undefined"));
    await chooseLanguage("sq");
    await page.setViewportSize({ width: 390, height: 844 });
    await page
      .locator("#profilet")
      .evaluate((e) => e.scrollIntoView({ block: "start" }));
    await page.waitForTimeout(700);
    await page.screenshot({ path: "/tmp/lani-two-featured-mobile.png" });
    await page.goto(base + "/profilet/kommerling-76-md.html", {
      waitUntil: "networkidle",
    });
    await page.screenshot({ path: "/tmp/lani-separate-profile-mobile.png" });
    assert.deepEqual(errors, []);
    assert.deepEqual(bad, []);
    const context = await browser.newContext({ javaScriptEnabled: false });
    const staticPage = await context.newPage();
    await staticPage.goto(base + "/profilet/schuco-living-as.html");
    assert.equal(
      await staticPage.locator("h1").textContent(),
      "Schüco LivIng 82 AS",
    );
    assert(await staticPage.locator(".profile-quote").isVisible());
    await context.close();
    console.log(
      "PASS: legacy links, validated quotation payload, no public source links, no browser/resource errors and static page fallback.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
