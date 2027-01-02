/* SPDX-License-Identifier: MIT — OndaLibre
 * Browser smoke tests with deterministic HTMLMediaElement responses.
 * Do not claim these tests verify real radio availability or Android background audio.
 */
"use strict";
const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }, testInfo) => {
  const exceptions = [];
  page.__uncaught = exceptions;
  page.on("pageerror", error => exceptions.push(error.message));
  if (testInfo.tags.includes("@live")) {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    return;
  }
  // The test must be fully deterministic: no outbound logos, streams, Google
  // SDK or metadata endpoints are requested during browser smoke runs.
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(() => {
    const playing = new WeakMap();
    Object.defineProperty(HTMLMediaElement.prototype, "paused", {
      configurable: true, get() { return !(playing.get(this)); }
    });
    HTMLMediaElement.prototype.play = function () {
      playing.set(this, true);
      queueMicrotask(() => this.dispatchEvent(new Event("playing")));
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {
      playing.set(this, false);
      this.dispatchEvent(new Event("pause"));
    };
    HTMLMediaElement.prototype.load = function () {};
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
});

test.afterEach(async ({ page }) => {
  expect(page.__uncaught || [], "Uncaught browser JavaScript exceptions").toEqual([]);
});

const COMPACT_HINT_ES = "Para ti: marca favoritas o reproduce una radio para ver tus accesos rápidos aquí.";
const COMPACT_HINT_EN = "For you: favourite or play a station to keep quick shortcuts here.";

async function revealFilterDropdowns(page) {
  const toggle = page.locator("#filterToggle");
  if (await toggle.isVisible()) {
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#filterGrid")).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  }
  await expect(page.locator("#filterGrid")).toBeVisible();
}

async function addRockFmFavorite(page) {
  await page.locator("#q").fill("Rock FM");
  await expect(page.locator("#list li.st")).toHaveCount(1);
  await page.locator("#list .st-fav").click();
  await page.locator("#q").fill("");
  await expect(page.locator("#list li.st")).toHaveCount(60);
}

test("homepage, radio directory, and accessibility essentials render", async ({ page }) => {
  await expect(page.locator("#list li.st")).toHaveCount(60);
  await expect(page.locator("#personalHome")).toHaveAttribute("data-empty", "true");
  await expect(page.locator("#personalEmptyHint")).toBeVisible();
  await expect(page.locator("#personalEmptyHint")).toHaveText(COMPACT_HINT_ES);
  await expect(page.locator("#personalTitle")).toBeHidden();
  await expect(page.locator("#personalFavTitle")).toBeHidden();
  await expect(page.locator("#personalRecentTitle")).toBeHidden();
  await page.locator('[data-lang-btn="en"]').click();
  await expect(page.locator("#personalEmptyHint")).toHaveText(COMPACT_HINT_EN);
  await expect(page.locator("#personalTitle")).toBeHidden();
  await page.locator('[data-lang-btn="es"]').click();
  await expect(page.locator("#personalEmptyHint")).toHaveText(COMPACT_HINT_ES);
  await addRockFmFavorite(page);
  await expect(page.locator("#personalHome")).toHaveAttribute("data-empty", "false");
  await expect(page.locator("#personalEmptyHint")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Para ti" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Favoritas", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Escuchadas recientemente" })).toBeVisible();
  await expect(page.locator('#personalFavorites [data-quick-play="rockfm"]')).toBeVisible();
  await expect(page.locator("#personalRecents .personal-empty")).toBeVisible();
  // Mobile browsers use hardware volume buttons, so the slider is hidden there.
  // It remains in the DOM for persisted settings and desktop rendering.
  await expect(page.locator("#vol")).toHaveCount(1);
  if (test.info().project.name === "android-viewport-chromium") {
    await expect(page.locator("#vol")).toBeHidden();
  } else {
    await expect(page.getByRole("slider", { name: "Volumen" })).toBeVisible();
  }
  const duplicateIds = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map(node => node.id);
    return ids.filter((id,i) => ids.indexOf(id)!==i);
  });
  expect(duplicateIds).toEqual([]);
});

test("search, favorite, quick playback, and recents work without external streams", async ({ page }) => {
  await page.locator("#q").fill("Rock FM");
  await expect(page.locator("#list li.st")).toHaveCount(1);
  await page.locator("#list .st-fav").click();
  const quick = page.locator('#personalFavorites [data-quick-play="rockfm"]');
  await expect(quick).toBeVisible();
  await quick.click();
  await expect(page.locator("#nowName")).toHaveText("Rock FM");
  await expect(page.locator("#nowState")).toHaveText("En directo");
  await expect(page.locator('#personalRecents [data-quick-play="rockfm"]')).toBeVisible();
  await expect(page.locator(".player")).toHaveAttribute("data-playing", "true");
  await quick.click();
  await expect(page.locator("#nowState")).toHaveText("Parado");
  await expect(page.locator('#personalRecents [data-quick-play="rockfm"]')).toHaveCount(1);
});

test("local favorites, recents, volume and theme survive refresh", async ({ page }) => {
  await page.locator("#q").fill("Rock FM");
  await page.locator("#list .st-fav").click();
  await page.locator('#personalFavorites [data-quick-play="rockfm"]').click();
  await expect(page.locator("#nowState")).toHaveText("En directo");
  await page.locator('[data-theme-btn="light"]').click();
  await page.locator("#vol").evaluate(element => {
    element.value = "35";
    element.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(page.locator("#volValue")).toHaveText("35%");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator('#personalFavorites [data-quick-play="rockfm"]')).toBeVisible();
  await expect(page.locator('#personalRecents [data-quick-play="rockfm"]')).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("#volValue")).toHaveText("35%");
  await expect(page.locator("#nowState")).toHaveText("Parado");
});

test("favorite list and recent-history clearing do not erase favorites", async ({ page }) => {
  await page.locator("#q").fill("Rock FM");
  await page.locator("#list .st-fav").click();
  await page.locator('#personalFavorites [data-quick-play="rockfm"]').click();
  await expect(page.locator('#personalRecents [data-quick-play="rockfm"]')).toBeVisible();
  await page.locator("#personalClearRecents").click();
  await expect(page.locator("#personalRecents .personal-empty")).toBeVisible();
  await expect(page.locator('#personalFavorites [data-quick-play="rockfm"]')).toBeVisible();
  await page.locator("#personalShowFavorites").click();
  await expect(page.locator("#list li.st")).toHaveCount(1);
  await expect(page.locator("#btnFav")).toHaveAttribute("aria-pressed", "true");
});

test("About, settings and 390px layout remain navigable", async ({ page }) => {
  await page.locator('a[data-nav="about"]').click();
  await expect(page.locator("#about")).toBeVisible();
  await expect(page.locator("#home")).toBeHidden();
  await page.locator('a[data-nav="home"]').click();
  await expect(page.locator("#home")).toBeVisible();
  await page.locator('[data-theme-btn="contrast"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "contrast");
  const width = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(width.content).toBeLessThanOrEqual(width.viewport + 2);
});


test("grouped content, genre and region selectors are labeled and show station counts", async ({ page }) => {
  if (await page.locator("#filterToggle").isVisible()) {
    await expect(page.locator("#filterToggle")).toHaveText("Filtros");
    await expect(page.getByLabel("Contenido", { exact: true })).toBeHidden();
    await expect(page.getByLabel("Género", { exact: true })).toBeHidden();
    await expect(page.getByLabel("Zona", { exact: true })).toBeHidden();
  } else {
    await expect(page.locator("#filterToggle")).toBeHidden();
  }
  await revealFilterDropdowns(page);
  await expect(page.getByLabel("Contenido", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Género", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Zona", { exact: true })).toBeVisible();
  await expect(page.locator("#filterCount")).toHaveText("60 emisoras disponibles");
  await expect(page.locator("#clearFilters")).toBeHidden();
  await expect(page.locator("#filterRegion option[value='Andalucía']")).toHaveText("Andalucía");
  await expect(page.locator("#filterRegion option[value='granada']")).toContainText("Granada");
  await expect(page.locator("#filterGenre option[value='Clásica']")).toHaveText("Clásica");
});

test("content choices filter music/news and genres adapt to the chosen type", async ({ page }) => {
  await revealFilterDropdowns(page);
  await page.locator("#filterType").selectOption("music");
  await expect(page.locator("#list li.st")).toHaveCount(27);
  await expect(page.locator("#list [data-id='rockfm']")).toHaveCount(1);
  await expect(page.locator("#list [data-id='radio5']")).toHaveCount(0);
  await page.locator("#filterGenre").selectOption("Rock");
  await expect(page.locator("#list li.st")).toHaveCount(1);
  await expect(page.locator("#list [data-id='rockfm']")).toHaveCount(1);
  await page.locator("#filterType").selectOption("news");
  await expect(page.locator("#filterGenre")).toHaveValue("all");
  await expect(page.locator("#filterGenre option[value='Rock']")).toHaveCount(0);
  await expect(page.locator("#list li.st")).toHaveCount(33);
  await expect(page.locator("#list [data-id='radio5']")).toHaveCount(1);
});

test("autonomous community includes regional public stations and Granada locals", async ({ page }) => {
  await revealFilterDropdowns(page);
  await page.locator("#filterRegion").selectOption("Andalucía");
  await expect(page.locator("#list li.st")).toHaveCount(9);
  await expect(page.locator("#list [data-id='canalsur']")).toHaveCount(1);
  await expect(page.locator("#list [data-id='canalfiesta']")).toHaveCount(1);
  await page.locator("#filterRegion").selectOption("Cataluña");
  await expect(page.locator("#list li.st")).toHaveCount(8);
  await expect(page.locator("#list [data-id='catradio']")).toHaveCount(1);
  await expect(page.locator("#list [data-id='icat']")).toHaveCount(1);
  await page.locator("#filterRegion").selectOption("granada");
  await expect(page.locator("#list li.st")).toHaveCount(5);
  await expect(page.locator("#list [data-id='sergranada']")).toHaveCount(1);
  await expect(page.locator("#list [data-id='rockfm']")).toHaveCount(0);
});

test("combinable filters report correct count and can be cleared together", async ({ page }) => {
  await revealFilterDropdowns(page);
  await page.locator("#filterType").selectOption("music");
  await page.locator("#filterRegion").selectOption("Andalucía");
  await expect(page.locator("#list li.st")).toHaveCount(4);
  await expect(page.locator("#filterCount")).toHaveText("Mostrando 4 de 60 emisoras");
  await page.locator("#filterGenre").selectOption("Reguetón");
  await expect(page.locator("#list li.st")).toHaveCount(1);
  await expect(page.locator("#list [data-id='gozaderafm']")).toHaveCount(1);
  await page.locator("#q").fill("no-existe");
  await expect(page.locator("#list li.empty")).toHaveCount(1);
  await expect(page.locator("#filterCount")).toHaveText("Mostrando 0 de 60 emisoras");
  await page.locator("#clearFilters").click();
  await expect(page.locator("#list li.st")).toHaveCount(60);
  await expect(page.locator("#filterType")).toHaveValue("all");
  await expect(page.locator("#filterGenre")).toHaveValue("all");
  await expect(page.locator("#filterRegion")).toHaveValue("all");
  await expect(page.locator("#q")).toHaveValue("");
  await expect(page.locator("#clearFilters")).toBeHidden();
});

test("search ignores accents and includes region and music metadata", async ({ page }) => {
  await page.locator("#q").fill("clasica");
  await expect(page.locator("#list [data-id='radioclasica']")).toHaveCount(1);
  await page.locator("#q").fill("pais vasco");
  await expect(page.locator("#list li.st")).toHaveCount(7);
  await page.locator("#q").fill("galicia");
  await expect(page.locator("#list li.st")).toHaveCount(2);
  await page.locator("#q").fill("");
  await expect(page.locator("#list li.st")).toHaveCount(60);
});

test("popular shortcuts combine with search and favorites without changing audio", async ({ page }) => {
  await revealFilterDropdowns(page);
  await page.locator("#q").fill("Rock FM");
  await page.locator("#list [data-id='rockfm'] .st-main").click();
  await expect(page.locator("#nowName")).toHaveText("Rock FM");
  await expect(page.locator("#nowState")).toHaveText("En directo");
  await expect(page.locator(".player")).toHaveAttribute("data-playing", "true");
  await page.locator("#list .st-fav").click();
  await page.locator("#btnFav").click();
  await page.locator("#filterType").selectOption("music");
  await page.locator('#chips [data-preset="granada"]').click();
  await expect(page.locator("#q")).toHaveValue("Rock FM");
  await expect(page.locator("#btnFav")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#filterType")).toHaveValue("all");
  await expect(page.locator("#filterRegion")).toHaveValue("granada");
  await expect(page.locator("#list li.st")).toHaveCount(0);
  await expect(page.locator("#list li.empty")).toHaveCount(1);
  await expect(page.locator('#chips [data-preset="granada"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#nowName")).toHaveText("Rock FM");
  await expect(page.locator("#nowState")).toHaveText("En directo");
  await expect(page.locator(".player")).toHaveAttribute("data-playing", "true");
  await page.locator('#chips [data-preset="music"]').click();
  await expect(page.locator("#q")).toHaveValue("Rock FM");
  await expect(page.locator("#btnFav")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#filterType")).toHaveValue("music");
  await expect(page.locator("#list li.st")).toHaveCount(1);
  await expect(page.locator("#list [data-id='rockfm']")).toHaveCount(1);
  await page.locator('#chips [data-preset="all"]').click();
  await expect(page.locator("#filterType")).toHaveValue("all");
  await expect(page.locator("#filterGenre")).toHaveValue("all");
  await expect(page.locator("#filterRegion")).toHaveValue("all");
  await expect(page.locator("#q")).toHaveValue("Rock FM");
  await expect(page.locator("#btnFav")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#list li.st")).toHaveCount(1);
  await expect(page.locator("#list [data-id='rockfm']")).toHaveCount(1);
  await page.locator("#clearFilters").click();
  await expect(page.locator("#q")).toHaveValue("");
  await expect(page.locator("#btnFav")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#filterType")).toHaveValue("all");
  await expect(page.locator("#filterGenre")).toHaveValue("all");
  await expect(page.locator("#filterRegion")).toHaveValue("all");
  await expect(page.locator("#list li.st")).toHaveCount(60);
  await expect(page.locator("#clearFilters")).toBeHidden();
  await page.locator('#chips [data-preset="granada"]').click();
  await expect(page.locator("#list li.st")).toHaveCount(5);
  await expect(page.locator("#filterRegion")).toHaveValue("granada");
  await expect(page.locator('#chips [data-preset="granada"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator('#chips [data-preset="news"]').click();
  await expect(page.locator("#list li.st")).toHaveCount(33);
  await page.locator('#chips [data-preset="all"]').click();
  await expect(page.locator("#list li.st")).toHaveCount(60);
  await expect(page.locator("#nowName")).toHaveText("Rock FM");
  await expect(page.locator("#nowState")).toHaveText("En directo");
  await expect(page.locator(".player")).toHaveAttribute("data-playing", "true");
  await expect(page.locator('#personalFavorites [data-quick-play="rockfm"]')).toBeVisible();
});

test("custom stations appear in dedicated type and zone and can be deleted", async ({ page }) => {
  await revealFilterDropdowns(page);
  await page.locator("#btnAdd").click();
  await page.locator("#fName").fill("Mi Radio Demo");
  await page.locator("#fUrl").fill("https://example.invalid/live.mp3");
  await page.locator('#frm button[value="ok"]').click();
  await page.locator("#filterType").selectOption("custom");
  await expect(page.locator("#list li.st")).toHaveCount(1);
  await expect(page.locator("#filterGenre option[value='Personalizadas']")).toHaveCount(1);
  await page.locator("#filterRegion").selectOption("custom");
  await expect(page.locator("#list li.st")).toHaveCount(1);
  await expect(page.locator("#list .st-name")).toHaveText("Mi Radio Demo");
  await page.locator("#list .st-del").click();
  await expect(page.locator("#list li.empty")).toHaveCount(1);
  await page.locator("#clearFilters").click();
  await expect(page.locator("#list li.st")).toHaveCount(60);
});

test("view all favorites clears category filters but preserves favorites", async ({ page }) => {
  await page.locator("#q").fill("Rock FM");
  await page.locator("#list .st-fav").click();
  await revealFilterDropdowns(page);
  await page.locator("#filterRegion").selectOption("Andalucía");
  await expect(page.locator("#list li.empty")).toHaveCount(1);
  await page.locator("#personalShowFavorites").click();
  await expect(page.locator("#list li.st")).toHaveCount(1);
  await expect(page.locator("#list [data-id='rockfm']")).toHaveCount(1);
  await expect(page.locator("#filterRegion")).toHaveValue("all");
  await expect(page.locator("#filterType")).toHaveValue("all");
  await expect(page.locator("#q")).toHaveValue("");
  await expect(page.locator("#btnFav")).toHaveAttribute("aria-pressed", "true");
});


test("expanded 19 stations appear with individual search results", async ({ page }) => {
  for (const id of ["radiomarca", "capitalradio", "radiointereconomia",
    "los40urban", "los40dance", "radiomaria", "rac105", "flaixfm",
    "flaixbac", "radioteletaxi", "apunt", "ondaregional",
    "ondaregionalmusica", "ondavasca", "flamencoradio",
    "copegranada", "ondacadiz", "esradiocyl", "radio7"]) {
    await expect(page.locator('#list [data-id="' + id + '"]')).toHaveCount(1);
  }
  await page.locator("#q").fill("economia");
  await expect(page.locator("#list [data-id='capitalradio']")).toHaveCount(1);
  await expect(page.locator("#list [data-id='radiointereconomia']")).toHaveCount(1);
  await page.locator("#q").fill("flamenco");
  await expect(page.locator("#list [data-id='flamencoradio']")).toHaveCount(1);
});

test("new autonomous communities and COPE Granada filter correctly", async ({ page }) => {
  await revealFilterDropdowns(page);
  await page.locator("#filterRegion").selectOption("Comunidad Valenciana");
  await expect(page.locator("#list [data-id='apunt']")).toHaveCount(1);
  await page.locator("#filterRegion").selectOption("Murcia");
  await expect(page.locator("#list li.st")).toHaveCount(2);
  await page.locator("#filterType").selectOption("music");
  await expect(page.locator("#list [data-id='ondaregionalmusica']")).toHaveCount(1);
  await expect(page.locator("#list [data-id='ondaregional']")).toHaveCount(0);
  await page.locator("#filterRegion").selectOption("Castilla y León");
  await expect(page.locator("#list li.empty")).toHaveCount(1);
  await page.locator("#filterType").selectOption("news");
  await expect(page.locator("#list [data-id='esradiocyl']")).toHaveCount(1);
  await page.locator("#filterRegion").selectOption("granada");
  await expect(page.locator("#list [data-id='copegranada']")).toHaveCount(1);
  await page.locator("#filterType").selectOption("all");
  await expect(page.locator("#list li.st")).toHaveCount(5);
});

test("new MP3 stations use existing player and recent/favorite panels", async ({ page }) => {
  await page.locator("#q").fill("Radio Marca");
  await page.locator("#list [data-id='radiomarca'] .st-fav").click();
  await page.locator("#list [data-id='radiomarca'] .st-main").click();
  await expect(page.locator("#nowName")).toHaveText("Radio Marca");
  await expect(page.locator("#nowState")).toHaveText("En directo");
  await expect(page.locator('#personalFavorites [data-quick-play="radiomarca"]')).toBeVisible();
  await expect(page.locator('#personalRecents [data-quick-play="radiomarca"]')).toBeVisible();
  await page.locator("#q").fill("LOS40 Dance");
  await page.locator("#list [data-id='los40dance'] .st-main").click();
  await expect(page.locator("#nowName")).toHaveText("LOS40 Dance");
  await expect(page.locator("#nowState")).toHaveText("En directo");
  await expect(page.locator('#personalRecents [data-quick-play="los40dance"]')).toBeVisible();
});

async function assertFullyVisible(locator, label) {
  const metrics = await locator.evaluate((el) => ({
    text: el.textContent.trim(),
    overflowX: el.scrollWidth - el.clientWidth,
    overflowY: el.scrollHeight - el.clientHeight
  }));
  expect(metrics.text, label + " text missing").not.toEqual("");
  expect(metrics.overflowX, label + " clipped horizontally: " + metrics.text).toBeLessThanOrEqual(1);
  expect(metrics.overflowY, label + " clipped vertically: " + metrics.text).toBeLessThanOrEqual(1);
}

test("hls.js is used even when Chromium reports native HLS support", async ({ page }) => {
  const native = await page.evaluate(() => {
    const audio = document.querySelector("#audio");
    return {
      canPlay: audio.canPlayType("application/vnd.apple.mpegurl"),
      hls: !!(window.Hls && window.Hls.isSupported())
    };
  });
  expect(native.hls).toBeTruthy();
  await page.evaluate(() => {
    HTMLMediaElement.prototype.canPlayType = function (type) {
      return /mpegurl/i.test(String(type)) ? "maybe" : "";
    };
  });
  await page.locator("#q").fill("Aragón Radio");
  await page.locator("#list [data-id='aragonradio'] .st-main").click();
  await expect(page.locator("#nowName")).toHaveText("Aragón Radio");
  const media = await page.locator("#audio").evaluate((el) => ({
    src: el.getAttribute("src") || el.currentSrc || "",
    canPlay: el.canPlayType("application/vnd.apple.mpegurl")
  }));
  expect(media.canPlay).toBe("maybe");
  expect(media.src).not.toMatch(/\.m3u8(\?|$)/i);
});

test("stalled first connection fails in under 15 seconds", async ({ page }) => {
  test.setTimeout(25000);
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {};
    HTMLMediaElement.prototype.load = function () {};
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const started = Date.now();
  await page.locator("#q").fill("Rock FM");
  await page.locator("#list [data-id='rockfm'] .st-main").click();
  await expect(page.locator("#nowState")).toHaveAttribute("data-kind", "connecting");
  await expect(page.locator("#nowState")).toHaveAttribute("data-kind", "error", { timeout: 16000 });
  expect(Date.now() - started).toBeLessThan(15000);
  await expect(page.locator("#nowState")).toHaveText("Sin conexión. Pulsa Play.");
});

test("player status labels stay fully visible while connecting, retrying and failing", async ({ page }) => {
  const desktop = test.info().project.name === "desktop-chromium";
  await page.setViewportSize(desktop ? { width: 1280, height: 800 } : { width: 390, height: 844 });
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {};
    HTMLMediaElement.prototype.load = function () {};
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.locator("#q").fill("Rock FM");
  await page.locator("#list [data-id='rockfm'] .st-main").click();
  await expect(page.locator("#nowState")).toHaveText("Conectando…");
  await assertFullyVisible(page.locator("#nowState"), "connecting status");
  await expect(page.locator("#nowPlayingTitle")).toHaveText("Conectando…");
  await assertFullyVisible(page.locator("#nowPlayingTitle"), "connecting now-playing");
  await expect(page.locator("#nowState")).toHaveAttribute("data-kind", "retrying", { timeout: 10000 });
  await assertFullyVisible(page.locator("#nowState"), "retrying status");
  await expect(page.locator("#nowPlayingTitle")).toHaveText("Reconectando…");
  await assertFullyVisible(page.locator("#nowPlayingTitle"), "retrying now-playing");
  await expect(page.locator("#nowState")).toHaveAttribute("data-kind", "error", { timeout: 10000 });
  await expect(page.locator("#nowState")).toHaveText("Sin conexión. Pulsa Play.");
  await assertFullyVisible(page.locator("#nowState"), "error status");
  await assertFullyVisible(page.locator("#nowPlayingTitle"), "error now-playing");
});

test("mdstrm HLS stations reach live playback through hls.js", { tag: "@live" }, async ({ page }) => {
  test.setTimeout(90000);
  const stations = [
    ["aragonradio", "Aragón Radio"],
    ["capitalradio", "Capital Radio"],
    ["radioteletaxi", "Radio TeleTaxi"]
  ];
  for (const [id, name] of stations) {
    await page.locator("#q").fill(name);
    await page.locator(`#list [data-id='${id}'] .st-main`).click();
    await expect(page.locator("#nowName")).toHaveText(name);
    await expect(page.locator("#nowState")).toHaveText("En directo", { timeout: 25000 });
    const media = await page.locator("#audio").evaluate((el) => ({
      src: el.currentSrc || el.src || "",
      paused: el.paused,
      canPlay: el.canPlayType("application/vnd.apple.mpegurl")
    }));
    expect(media.paused, name + " stayed paused").toBeFalsy();
    expect(media.src, name + " used native HLS instead of hls.js").not.toMatch(/\.m3u8(\?|$)/i);
    await page.locator("#play").click();
    await expect(page.locator("#nowState")).toHaveText("Parado");
  }
});

function collectConsoleErrors(page) {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/Failed to load resource|net::ERR_|ERR_FAILED|NS_ERROR_/i.test(text)) return;
    errors.push(text);
  });
  return errors;
}

test("language switcher translates the UI, persists, and honours ?lang=en", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.locator("#personalEmptyHint")).toBeVisible();
  await expect(page.locator("#personalEmptyHint")).toHaveText(COMPACT_HINT_ES);
  await expect(page.locator("#personalTitle")).toBeHidden();
  await expect(page.locator('[data-lang-btn="es"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator('[data-lang-btn="en"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("#personalEmptyHint")).toBeVisible();
  await expect(page.locator("#personalEmptyHint")).toHaveText(COMPACT_HINT_EN);
  await expect(page.locator("#personalTitle")).toBeHidden();
  await addRockFmFavorite(page);
  await expect(page.locator("#personalHome")).toHaveAttribute("data-empty", "false");
  await expect(page.locator("#personalEmptyHint")).toBeHidden();
  await expect(page.getByRole("heading", { name: "For you" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Favourites", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recently played" })).toBeVisible();
  await expect(page.locator('#personalFavorites [data-quick-play="rockfm"]')).toBeVisible();
  await page.locator('[data-lang-btn="es"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { name: "Para ti" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Favoritas", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Escuchadas recientemente" })).toBeVisible();
  await page.locator('[data-lang-btn="en"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "For you" })).toBeVisible();
  await expect(page.locator("#q")).toHaveAttribute("placeholder", "Search…");
  await expect(page.locator('[data-nav="about"]')).toHaveText("About");
  await expect(page.locator(".now-playing-label")).toHaveText("NOW PLAYING");
  await expect(page.locator("#nowState")).toHaveText("Stopped");
  await expect(page).toHaveTitle(/Live radio|OndaLibre/);
  expect(await page.locator('meta[name="description"]').getAttribute("content")).toMatch(/live Spanish radio/i);
  await page.locator("#q").fill("classical");
  await expect(page.locator("#list [data-id='radioclasica']")).toHaveCount(1);
  await expect(page.locator("#list [data-id='radioclasica'] .st-name")).toHaveText("Radio Clásica");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "For you" })).toBeVisible();
  await page.goto("/?lang=es", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { name: "Para ti" })).toBeVisible();
  await page.goto("/?lang=en", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('[data-lang-btn="en"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator('a[data-nav="about"]').click();
  await expect(page.locator("#about h1")).toHaveText("About OndaLibre");
  expect(errors, "Unexpected console errors in Spanish/English UI").toEqual([]);
});

test("English player status labels stay fully visible while connecting, retrying and failing", async ({ page }) => {
  const desktop = test.info().project.name === "desktop-chromium";
  await page.setViewportSize(desktop ? { width: 1280, height: 800 } : { width: 390, height: 844 });
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {};
    HTMLMediaElement.prototype.load = function () {};
  });
  await page.goto("/?lang=en", { waitUntil: "domcontentloaded" });
  await page.locator("#q").fill("Rock FM");
  await page.locator("#list [data-id='rockfm'] .st-main").click();
  await expect(page.locator("#nowState")).toHaveText("Connecting…");
  await assertFullyVisible(page.locator("#nowState"), "English connecting status");
  await expect(page.locator("#nowPlayingTitle")).toHaveText("Connecting…");
  await assertFullyVisible(page.locator("#nowPlayingTitle"), "English connecting now-playing");
  await expect(page.locator("#nowState")).toHaveAttribute("data-kind", "retrying", { timeout: 10000 });
  await assertFullyVisible(page.locator("#nowState"), "English retrying status");
  await expect(page.locator("#nowPlayingTitle")).toHaveText("Retrying…");
  await assertFullyVisible(page.locator("#nowPlayingTitle"), "English retrying now-playing");
  await expect(page.locator("#nowState")).toHaveAttribute("data-kind", "error", { timeout: 10000 });
  await expect(page.locator("#nowState")).toHaveText("Offline. Tap Play.");
  await assertFullyVisible(page.locator("#nowState"), "English error status");
  await assertFullyVisible(page.locator("#nowPlayingTitle"), "English error now-playing");
});

test("Spanish and English homepages load without console errors", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await expect(page.locator("#list li.st")).toHaveCount(60);
  await page.locator('[data-lang-btn="en"]').click();
  await expect(page.locator("#list li.st")).toHaveCount(60);
  await page.locator('a[data-nav="about"]').click();
  await expect(page.locator("#about")).toBeVisible();
  await page.locator('[data-lang-btn="es"]').click();
  await expect(page.locator("#about h1")).toHaveText("Acerca de OndaLibre");
  expect(errors, "Unexpected console errors").toEqual([]);
});
