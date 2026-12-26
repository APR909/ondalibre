/* SPDX-License-Identifier: MIT — OndaLibre
 * Language resolution and dictionary checks. No browser required.
 * Run: node tests/i18n.test.cjs
 */
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = (condition, message) => { if (!condition) throw Error(message); };
const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "i18n.js"), "utf8");
const stations = (() => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, "stations.js"), "utf8"), context);
  return context.window.STATIONS;
})();

function boot(options = {}) {
  const store = new Map(Object.entries(options.storage || {}));
  const documentElement = { lang: "es", attrs: {}, setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k] || null; } };
  const document = {
    documentElement,
    body: {},
    title: "",
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener() {},
    dispatchEvent() {}
  };
  const localStorage = {
    getItem: (key) => store.has(key) ? store.get(key) : null,
    setItem: (key, value) => store.set(key, String(value))
  };
  const window = { OndaI18n: null };
  const location = { search: options.search || "", href: "https://example.test/" + (options.search || "") };
  const navigator = { language: options.language || "es-ES", languages: [options.language || "es-ES"] };
  const history = { replaceState() {} };
  vm.runInNewContext(source, {
    window, document, localStorage, location, navigator, history,
    URLSearchParams, CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } }
  }, { timeout: 3000 });
  return { api: window.OndaI18n, document, store };
}

const results = [];
function check(name, fn) {
  try { fn(); results.push({ name, passed: true }); }
  catch (error) { results.push({ name, passed: false, error: String(error.message || error) }); }
}

check("Query parameter overrides saved language and browser language", () => {
  const { api, document } = boot({
    search: "?lang=en", storage: { "ondalibre.lang": "es" }, language: "es-ES"
  });
  assert(api.lang === "en", "Expected English from ?lang=en");
  assert(document.documentElement.lang === "en", "html lang was not updated");
});

check("Saved language is used when the URL has no lang parameter", () => {
  const { api } = boot({ storage: { "ondalibre.lang": "en" }, language: "es-ES" });
  assert(api.lang === "en", "Saved English choice was ignored");
});

check("Browser English defaults to English and other languages default to Spanish", () => {
  assert(boot({ language: "en-GB" }).api.lang === "en", "en-GB should select English");
  assert(boot({ language: "en" }).api.lang === "en", "en should select English");
  assert(boot({ language: "es-ES" }).api.lang === "es", "Spanish browser should stay Spanish");
  assert(boot({ language: "fr-FR" }).api.lang === "es", "Non-English browsers should default to Spanish");
});

check("Spanish and English dictionaries share the same keys", () => {
  const { api } = boot();
  const keys = [
    "player.idle", "player.connecting", "player.retrying", "player.noConnectionPlay",
    "now.label", "nav.stations", "filter.showing", "dialog.title", "about.title"
  ];
  for (const key of keys) {
    api.setLang("es", { persist: false });
    const spanish = api.t(key, key.includes("showing") ? { shown: 4, total: 60 } : undefined);
    api.setLang("en", { persist: false });
    const english = api.t(key, key.includes("showing") ? { shown: 4, total: 60 } : undefined);
    assert(spanish && spanish !== key, "Missing Spanish string for " + key);
    assert(english && english !== key, "Missing English string for " + key);
    assert(spanish !== english, "English string was not translated for " + key);
  }
});

check("Station names stay intact while descriptions and search work in English", () => {
  const { api } = boot({ search: "?lang=en" });
  const rock = stations.find((station) => station.id === "rockfm");
  assert(rock.name === "Rock FM", "Station name changed");
  assert(api.stationDesc(rock) !== rock.desc, "English description missing");
  assert(api.searchBlob(rock, "national").toLowerCase().includes("rock classics"),
    "English description is not searchable");
  assert(api.searchBlob(rock, "national").includes("Clásicos del rock"),
    "Spanish description should remain searchable");
  for (const station of stations) {
    assert(api.stationDesc(station) && api.stationDesc(station) !== station.id,
      "Missing translated description for " + station.id);
  }
});

check("English player labels stay short", () => {
  const { api } = boot({ search: "?lang=en" });
  const labels = [
    api.t("player.connecting"), api.t("player.retrying"), api.t("player.live"),
    api.t("player.idle"), api.t("player.noConnectionPlay"), api.t("player.offline"),
    api.t("player.retry", { n: 1, total: 1, seconds: 2 })
  ];
  for (const label of labels) {
    assert(label.length <= 22, "English status label is too long: " + label);
  }
});

const failures = results.filter((item) => !item.passed);
for (const item of results) console.log((item.passed ? "PASS " : "FAIL ") + item.name);
if (failures.length) {
  console.error(failures.map((item) => item.name + ": " + item.error).join("\n"));
  process.exitCode = 1;
} else {
  console.log(results.length + " i18n tests passed.");
}
