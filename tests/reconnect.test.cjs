/* SPDX-License-Identifier: MIT — OndaLibre
 * Run from repository root: node tests/reconnect.test.cjs
 * Zero dependencies; executes the real app.js against a simulated browser.
 */
"use strict";
async function runReconnectTests(code) {
  const results = [];
  const assert = (ok, reason) => { if (!ok) throw Error(reason); };
  function browser(opts = {}) {
    let now = 1000000, nextId = 0, plays = 0, srcSets = 0, fetches = 0;
    const timers = new Map(), elements = {}, listeners = {}, documentListeners = {}, hlsInstances = [], signals = [];
    class Element {
      constructor(tag) {
        this.tag = tag; this.dataset = {}; this.attrs = {}; this.children = [];
        this.listeners = {}; this.style = {}; this.classList = { toggle() {} };
        this.paused = true; this.volume = .8; this.muted = false;
        this.value = "80"; this._src = ""; this.currentSrc = "";
        this.currentTime = 0; this.readyState = 0;
      }
      set src(v) { this._src = v; this.currentSrc = v; this.attrs.src = v; srcSets++; }
      get src() { return this._src; }
      set crossOrigin(v) { this.attrs.crossorigin = v; }
      get crossOrigin() { return this.attrs.crossorigin || ""; }
      setAttribute(k, v) {
        this.attrs[k] = String(v);
        if (k.startsWith("data-")) this.dataset[k.slice(5).replace(/-([a-z])/g, (_m, c) => c.toUpperCase())] = String(v);
      }
      getAttribute(k) { return this.attrs[k] ?? null; }
      removeAttribute(k) {
        delete this.attrs[k];
        if (k === "src") { this._src = ""; this.currentSrc = ""; }
      }
      addEventListener(k, fn) { (this.listeners[k] ||= []).push(fn); }
      emit(k, data) {
        const event = { type: k, ...(data || {}) };
        for (const fn of this.listeners[k] || []) fn(event);
        if (k === "error") this.onerror?.(event);
      }
      append(...xs) { this.children.push(...xs); }
      replaceChildren(...xs) { this.children = xs; }
      querySelector() { return new Element("nested"); }
      closest() { return null; }
      remove() {}
      load() {}
      canPlayType() { return opts.nativeHls ? "maybe" : ""; }
      pause() { const playing = !this.paused; this.paused = true; if (playing) this.emit("pause"); }
      play() {
        plays++;
        if (opts.denyOnce) { opts.denyOnce = false; return Promise.reject({ name: "NotAllowedError" }); }
        this.paused = false;
        return Promise.resolve();
      }
    }
    const $ = sel => elements[sel] ||= new Element(sel);
    const audio = $("#audio");
    class Hls {
      static Events = { ERROR: "error", MANIFEST_PARSED: "manifest" };
      static isSupported() { return opts.hlsSupported !== false; }
      constructor(config) {
        this.config = config || {};
        this.handlers = {};
        this.autoLevelCapping = -1;
        this.nextLevel = -1;
        this.currentLevel = -1;
        hlsInstances.push(this);
      }
      on(k, fn) { this.handlers[k] = fn; }
      attachMedia() {}
      loadSource(url) { this.src = url; }
      destroy() { this.destroyed = true; }
      manifest() { this.handlers.manifest(); }
      fatal(data) { this.handlers.error(null, { fatal: true, ...(data || {}) }); }
    }
    const stations = [
      { id: "a", name: "A", type: "audio", url: "https://radio.test/a.mp3",
        tags: ["Música"], genre: "Pop", site: "https://radio.test/" },
      { id: "b", name: "B", type: "audio", url: "https://radio.test/b.mp3",
        tags: ["Música"], genre: "Rock", site: "https://radio.test/" },
      { id: "h", name: "HLS", type: "hls", url: "https://radio.test/h.m3u8",
        tags: ["Noticias"], genre: "Noticias", site: "https://radio.test/" },
      { id: "alt", name: "Alternative", type: "hls",
        url: "https://radio.test/alt.m3u8",
        backgroundUrl: "https://radio.test/alt.mp3",
        tags: ["Noticias"], genre: "Noticias", site: "https://radio.test/" },
      { id: "cmm", name: "CMM", type: "hls", url: "https://radio.test/cmm.m3u8",
        hlsMaxLevel: 0, tags: ["Noticias"], genre: "Noticias", site: "https://radio.test/" }
    ];
    const document = {
      documentElement: { dataset: {}, getAttribute() { return null; }, setAttribute() {} },
      baseURI: "https://apr909.github.io/ondalibre/",
      querySelector: $,
      querySelectorAll: s => s === "#list .st" ? $("#list").children : [],
      createElement: name => new Element(name),
      createElementNS: (_ns, name) => new Element(name),
      hidden: false,
      addEventListener(name, fn) { (documentListeners[name] ||= []).push(fn); },
      dispatchEvent: ev => signals.push(ev)
    };
    const fetchMock = (url, init) => {
      fetches++;
      const method = (init && init.method) || "GET";
      const status = typeof opts.fetchStatus === "function"
        ? opts.fetchStatus(method, url)
        : (opts.fetchStatus || 200);
      return Promise.resolve({
        status,
        url,
        body: { cancel() {} }
      });
    };
    const mediaSession = { actions: {}, playbackState: "none",
      setActionHandler(k, fn) { this.actions[k] = fn; } };
    const navigator = { onLine: true, vendor: "", audioSession: { type: "auto" }, mediaSession };
    const window = {
      Hls, STATIONS: stations, MediaMetadata: class {},
      addEventListener(k, fn) { (listeners[k] ||= []).push(fn); },
      scrollTo() {}
    };
    const storage = new Map();
    if (opts.custom) storage.set("ondalibre.custom", JSON.stringify(opts.custom));
    if (opts.corrupt) { storage.set("ondalibre.favs", "{}"); storage.set("ondalibre.custom", "{}"); }
    const localStorage = {
      getItem: k => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, String(v))
    };
    const URLMock = class {
      constructor(s, base) {
        this.href = s.startsWith("http") ? s : (base || "") + s;
        this.protocol = this.href.startsWith("https:") ? "https:" : "http:";
        this.username = ""; this.password = "";
      }
    };
    function setTimer(fn, ms) { const k = ++nextId; timers.set(k, { due: now + ms, fn }); return k; }
    const clearTimer = id => timers.delete(id);
    function tick(ms) {
      const target = now + ms;
      let count = 0;
      while (true) {
        const entry = [...timers].filter(([, v]) => v.due <= target)
          .sort((a, b) => a[1].due - b[1].due)[0];
        if (!entry) break;
        if (++count > 100) throw Error("Infinite timer loop");
        timers.delete(entry[0]); now = entry[1].due; entry[1].fn();
      }
      now = target;
    }
    const fn = new Function("document", "window", "navigator", "localStorage",
      "matchMedia", "getComputedStyle", "location", "URL", "MediaMetadata",
      "CustomEvent", "Date", "setTimeout", "clearTimeout", "fetch", "AbortController", code);
    fn(document, window, navigator, localStorage,
      () => ({ matches: false, addEventListener() {} }),
      () => ({ getPropertyValue: () => "#0b0717" }),
      { hash: "", protocol: "https:" }, URLMock, window.MediaMetadata,
      class { constructor(type, data) { this.type = type; this.detail = data.detail; } },
      { now: () => now }, setTimer, clearTimer, fetchMock,
      class { constructor() { this.signal = {}; } abort() {} });
    function choose(id, action = "st-main") {
      $("#list").listeners.click[0]({ target: { closest(s) {
        if (s === ".st") return { dataset: { id } };
        if (s === "." + action) return { setAttribute() {} };
        return null;
      } } });
    }
    return {
      audio, navigator, mediaSession, choose, tick, storage, signals,
      kind: () => $("#nowState").dataset.kind,
      status: () => $("#nowState").textContent,
      plays: () => plays, sources: () => srcSets, fetches: () => fetches,
      timers: () => timers.size, hls: () => hlsInstances.at(-1),
      hlsCount: () => hlsInstances.length,
      hlsInstances: () => hlsInstances,
      playButton: () => $("#play").emit("click"),
      visibility(hidden) {
        document.hidden = hidden;
        for (const fn of documentListeners.visibilitychange || []) fn();
      },
      network(online) {
        navigator.onLine = online;
        for (const cb of listeners[online ? "online" : "offline"] || []) cb();
      }
    };
  }

  async function check(name, fn) {
    try { await fn(); results.push({ name, passed: true }); }
    catch (err) { results.push({ name, passed: false, error: String(err.message || err) }); }
  }
  await check("Playback, favourites and volume still work", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    assert(h.kind() === "live" && h.audio.volume === .8, "Player/volume regression");
    assert(h.signals.at(-1).detail.playing, "Listening stats event missing");
    h.choose("a", "st-fav");
    assert(JSON.parse(h.storage.get("ondalibre.favs")).includes("a"), "Favourite not stored");
  });
  await check("Two-second retry, then five-second retry", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    const before = h.plays(); h.audio.emit("error");
    assert(h.kind() === "retrying", "Didn't schedule retry");
    assert(h.signals.at(-1).detail.playing === false, "Stats still marked playing");
    h.tick(1999); assert(h.plays() === before, "Retry too soon");
    h.tick(1); assert(h.plays() === before + 1, "Retry missing");
    h.audio.emit("playing"); h.audio.emit("error");
    h.tick(4999); assert(h.kind() === "retrying", "Five-second delay missing");
    h.tick(1); assert(h.kind() === "connecting", "Second retry missing");
  });
  await check("Five retries exhausted, manual play resets", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    for (const delay of [2000, 5000, 10000, 20000, 30000]) {
      h.audio.emit("error"); assert(h.kind() === "retrying", "No retry");
      h.tick(delay); h.audio.emit("playing");
    }
    h.audio.emit("error");
    assert(h.kind() === "error" && !h.timers(), "Retry cap ignored");
    h.playButton(); assert(h.kind() === "connecting", "Manual restart failed");
  });
  await check("Offline event does not kill playing audio; real error waits for online", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    const current = h.audio.currentSrc, started = h.plays();
    h.network(false);
    assert(h.kind() === "live" && h.audio.currentSrc === current, "Offline event killed working stream");
    assert(h.plays() === started, "Offline event restarted audio");
    h.audio.emit("error");
    assert(h.kind() === "retrying" && h.timers() === 0, "Real offline failure should wait");
    h.tick(90000); h.network(true);
    assert(h.kind() === "connecting", "No immediate online recovery");
    assert(h.audio.crossOrigin === "", "Online recovery enforced CORS");
    h.audio.emit("playing"); assert(h.kind() === "live", "Recovery failed");
  });
  await check("Stop and station switch cancel stale retry timers", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing"); h.audio.emit("error");
    const count = h.plays(); h.playButton(); h.tick(100000);
    assert(h.kind() === "idle" && h.plays() === count, "Stop didn't cancel retry");
    h.choose("a"); h.audio.emit("playing"); h.audio.emit("error");
    h.choose("b"); h.audio.emit("playing"); h.tick(60000);
    assert(h.kind() === "live" && h.audio.currentSrc.endsWith("/b.mp3"), "Old station restarted");
  });
  await check("HLS fatal stream rebuilds after retry", () => {
    const h = browser(); h.choose("h"); h.hls().manifest(); h.audio.emit("playing");
    const old = h.hls(); old.fatal();
    assert(h.kind() === "retrying" && old.destroyed, "HLS not cleaned");
    h.tick(2000); assert(h.hlsCount() === 2, "HLS not rebuilt");
    h.hls().manifest(); h.audio.emit("playing");
    assert(h.kind() === "live", "HLS recovery failed");
  });
  await check("Buffering watchdog ignores transient waits and retries after 30s", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    h.audio.emit("waiting"); assert(h.kind() === "buffering", "Buffering not reflected");
    h.tick(29999); assert(h.kind() === "buffering", "Premature retry");
    h.audio.emit("playing"); h.tick(100);
    assert(h.kind() === "live", "Did not clear buffering");
    h.audio.emit("stalled"); h.tick(30000);
    assert(h.kind() === "retrying", "Long stall not recovered");
  });
  await check("Repeated waiting events cannot indefinitely defer watchdog", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    h.audio.emit("waiting"); h.tick(7000);
    h.audio.emit("waiting"); h.audio.emit("stalled"); h.tick(22999);
    assert(h.kind() === "buffering", "Watchdog fired early");
    h.tick(1);
    assert(h.kind() === "retrying", "Repeated buffering events reset the deadline");
  });
  await check("Native MP3 starts and retries without requiring stream CORS", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    assert(h.audio.crossOrigin === "", "Native MP3 was forced into CORS");
    h.audio.emit("error"); h.tick(2000);
    assert(h.kind() === "connecting" && h.audio.crossOrigin === "", "Retry reintroduced CORS");
  });
  await check("Temporary wait resumes on time progress without tearing down source", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    const started = h.plays(), source = h.audio.currentSrc;
    h.audio.currentTime = 10;
    h.audio.emit("waiting");
    h.tick(11000);
    h.audio.currentTime = 15;
    h.audio.emit("timeupdate");
    assert(h.kind() === "live" && h.audio.currentSrc === source, "Progress was treated as failure");
    h.tick(60000);
    assert(h.kind() === "live" && h.plays() === started, "Old buffering timer restarted stream");
  });
  await check("A stalled network with buffered audio does not restart the station", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    h.audio.readyState = 3;
    const sources = h.sources();
    h.audio.emit("stalled");
    h.tick(80000);
    assert(h.kind() === "live" && h.sources() === sources, "Buffered stream unnecessarily reloaded");
  });
  await check("Background buffering does not tear down audio on throttled timers", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    h.visibility(true);
    h.audio.emit("waiting");
    assert(h.mediaSession.playbackState === "playing", "Android media session was marked paused");
    const count = h.plays();
    h.tick(80000);
    assert(h.kind() === "buffering" && h.plays() === count,
      "Hidden browser was forced to reconnect");
    h.visibility(false);
    h.tick(30000);
    assert(h.kind() === "retrying", "Foreground prolonged stall never retried");
  });
  await check("Background startup timeout waits for foreground before recovering", () => {
    const h = browser(); h.choose("a");
    h.visibility(true);
    h.tick(90000);
    assert(h.kind() === "connecting" && h.plays() === 1, "Background startup was torn down");
    h.visibility(false);
    h.tick(8000);
    assert(h.kind() === "retrying", "Foreground startup hang not handled");
  });
  await check("HLS continuous fallback is not retried every time", () => {
    const h = browser(); h.choose("alt");
    h.audio.emit("error");
    const instance = h.hls();
    instance.fatal();
    h.tick(1500);
    assert(h.hlsCount() === 2, "Retry should keep original HLS instead of failed MP3");
    h.hls().manifest(); h.audio.emit("playing");
    h.hls().fatal(); h.tick(5000);
    assert(h.hlsCount() === 3, "Subsequent HLS recovery failed");
  });
  await check("Headset pause never auto-restarts; Play resumes", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    const srcSets = h.sources(); h.mediaSession.actions.pause();
    assert(h.kind() === "paused", "Pause not retained");
    h.audio.emit("error"); h.tick(80000);
    assert(h.kind() === "paused", "Paused radio reconnected itself");
    h.mediaSession.actions.play(); h.audio.emit("playing");
    assert(h.kind() === "live" && h.sources() === srcSets, "Resume recreated stream");
  });
  await check("AAC/MP3 alternative falls back to original HLS", () => {
    const h = browser(); h.choose("alt");
    assert(h.audio.currentSrc.endsWith("alt.mp3"), "Preferred continuous feed missing");
    h.audio.emit("error");
    assert(h.hlsCount() === 1, "HLS fallback not used");
    h.hls().fatal();
    assert(h.kind() === "retrying", "HLS fallback did not schedule retry");
    h.tick(2000);
    assert(h.hlsCount() === 2 && !h.audio.currentSrc.endsWith("alt.mp3"),
      "Broken continuous stream should stay disabled until manual play");
  });
  await check("Custom streams start in native mode and malformed preferences do not crash", () => {
    const corrupted = browser({ corrupt: true });
    corrupted.choose("a"); corrupted.audio.emit("playing");
    assert(corrupted.kind() === "live", "Malformed preferences crashed app");
    const h = browser({ custom: [{ id: "u1", name: "User station",
      url: "https://radio.test/custom.mp3", tags: ["Mías"] }] });
    h.choose("u1"); assert(h.audio.crossOrigin === "", "Custom radio forced CORS");
    h.audio.emit("error");
    assert(h.kind() === "retrying", "Custom station did not retry");
    h.tick(2000);
    assert(h.audio.crossOrigin === "", "Custom retry forced CORS");
  });
  await check("hls.js live radio config prefers fast low-bitrate startup", () => {
    const h = browser(); h.choose("h");
    const config = h.hls().config;
    assert(config.startFragPrefetch === true, "Missing start fragment prefetch");
    assert(config.startLevel === 0, "HLS did not start at the lowest level");
    assert(config.capLevelToPlayerSize === true, "Player-size cap missing");
    assert(config.liveSyncDurationCount === 2, "Live sync window not shortened");
    assert(config.liveMaxLatencyDurationCount === 5, "Live latency cap missing");
    assert(config.maxBufferLength === 12 && config.maxMaxBufferLength === 30, "Buffer limits not reduced");
    assert(config.abrEwmaDefaultEstimate === 300000, "Conservative ABR estimate missing");
  });
  await check("CMM-style HLS stays capped at the lowest quality level", () => {
    const h = browser(); h.choose("cmm"); h.hls().manifest();
    assert(h.hls().autoLevelCapping === 0 && h.hls().currentLevel === 0 && h.hls().nextLevel === 0,
      "Capped station upgraded above level 0");
  });
  await check("hls.js is preferred even when the browser reports native HLS", () => {
    const chrome = browser({ nativeHls: true }); chrome.choose("h");
    assert(chrome.hlsCount() === 1, "Chrome-style native HLS report skipped hls.js");
    assert(chrome.fetches() === 0, "hls.js stream still ran the native HEAD probe");
    chrome.hls().manifest(); chrome.audio.emit("playing");
    assert(chrome.kind() === "live", "Preferred hls.js playback failed");
    const cappedNative = browser({ nativeHls: true }); cappedNative.choose("cmm");
    assert(cappedNative.hlsCount() === 1, "Capped station did not use hls.js on native-HLS browsers");
    cappedNative.hls().manifest();
    assert(cappedNative.hls().autoLevelCapping === 0, "Native-HLS browser lost the CMM quality cap");
    const mp3 = browser(); mp3.choose("a"); mp3.audio.emit("playing");
    assert(mp3.kind() === "live" && mp3.audio.currentSrc.endsWith("/a.mp3"), "MP3 playback regression");
  });
  await check("Native HLS remains the fallback when hls.js is unavailable", () => {
    const native = browser({ nativeHls: true, hlsSupported: false });
    native.choose("h"); native.audio.emit("playing");
    assert(native.kind() === "live" && native.hlsCount() === 0, "Unsupported hls.js was still created");
    assert(native.audio.currentSrc.endsWith("/h.m3u8"), "Native HLS source missing");
    assert(native.fetches() === 1, "Native HLS did not probe the manifest");
  });
  await check("backgroundUrl stays preferred when hls.js would otherwise play", () => {
    const chrome = browser({ nativeHls: true }); chrome.choose("alt");
    assert(chrome.audio.currentSrc.endsWith("alt.mp3"), "Chrome skipped the continuous background feed");
    chrome.audio.emit("error");
    assert(chrome.hlsCount() === 1, "Failed background feed did not fall back to hls.js");
    const ios = browser({ nativeHls: true, hlsSupported: false }); ios.choose("alt");
    assert(ios.audio.currentSrc.endsWith("alt.m3u8") && ios.hlsCount() === 0,
      "iOS-style native HLS left the original playlist");
  });
  await check("Initial connection fails fast and 404 manifests skip long retries", async () => {
    const hang = browser(); hang.choose("a");
    hang.tick(7999); assert(hang.kind() === "connecting", "Initial timeout fired too early");
    hang.tick(1); assert(hang.kind() === "retrying", "Initial 8s timeout missing");
    hang.tick(1500); hang.tick(4000);
    assert(hang.kind() === "error" && /Sin conexión/.test(hang.status()),
      "Initial hang did not fail fast");
    hang.tick(20000);
    assert(hang.kind() === "error", "Initial failure kept retrying");
    const recovered = browser(); recovered.choose("a"); recovered.audio.emit("playing");
    recovered.audio.emit("error");
    assert(recovered.kind() === "retrying", "Heard audio lost automatic retries");
    recovered.tick(2000); recovered.audio.emit("playing"); recovered.audio.emit("error");
    recovered.tick(4999); assert(recovered.kind() === "retrying", "Post-play 5s retry missing");
    const missing = browser(); missing.choose("h");
    missing.hls().fatal({ response: { code: 404 } });
    assert(missing.kind() === "error" && /No encontrada/.test(missing.status()),
      "404 manifest did not fail immediately");
    missing.tick(30000);
    assert(missing.kind() === "error" && missing.hlsCount() === 1, "404 retried after fatal error");
    const blocked = browser(); blocked.choose("h");
    blocked.hls().fatal({ response: { code: 403 } });
    assert(blocked.kind() === "error" && /No autorizada/.test(blocked.status()),
      "403 manifest did not fail immediately");
    const probed = browser({ nativeHls: true, hlsSupported: false, fetchStatus: 404 });
    probed.choose("h");
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    assert(probed.kind() === "error" && /No encontrada/.test(probed.status()),
      "Native HLS 404 probe did not fail immediately");
    const headOnlyMissing = browser({
      nativeHls: true, hlsSupported: false,
      fetchStatus: (method) => method === "HEAD" ? 404 : 200
    });
    headOnlyMissing.choose("h");
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    headOnlyMissing.audio.emit("playing");
    assert(headOnlyMissing.kind() === "live",
      "HEAD 404 incorrectly killed a native HLS playlist that GET can load");
    const chromeHls = browser({ nativeHls: true, fetchStatus: 404 });
    chromeHls.choose("h");
    await Promise.resolve(); await Promise.resolve();
    assert(chromeHls.fetches() === 0 && chromeHls.hlsCount() === 1,
      "hls.js playback still issued a redundant native probe");
  });
  await check("Mid-playback stalls still wait 30s and recover automatically", () => {
    const h = browser(); h.choose("a"); h.audio.emit("playing");
    h.audio.emit("waiting");
    h.tick(29999); assert(h.kind() === "buffering", "Mid-playback stall recovered too soon");
    h.tick(1); assert(h.kind() === "retrying", "Mid-playback stall lost automatic recovery");
  });
  await check("Fast station switches destroy old HLS and ignore stale errors", () => {
    const h = browser(); h.choose("h");
    const first = h.hls();
    h.choose("cmm");
    assert(first.destroyed, "Previous HLS instance was not destroyed");
    first.fatal({ response: { code: 404 } });
    h.hls().manifest(); h.audio.emit("playing");
    h.tick(20000);
    assert(h.kind() === "live" && h.audio.currentSrc === "" && h.hls().src.endsWith("/cmm.m3u8"),
      "Stale error from the previous station leaked through");
    h.choose("a");
    assert(h.kind() === "connecting" && h.audio.currentSrc.endsWith("/a.mp3"),
      "Switch to MP3 left HLS or a stale timeout");
    h.audio.emit("playing"); h.tick(20000);
    assert(h.kind() === "live", "Stale HLS timeout interrupted the new MP3 station");
  });
  await check("Autoplay-denied audio requires user gesture", async () => {
    const h = browser({ denyOnce: true }); h.choose("a");
    await Promise.resolve(); await Promise.resolve();
    assert(h.kind() === "paused" && h.timers() === 0, "Autoplay block caused retry");
    h.tick(80000); assert(h.kind() === "paused", "Retried while blocked");
    h.playButton(); h.audio.emit("playing");
    assert(h.kind() === "live", "Manual Play could not resume");
  });
  const failures = results.filter(t => !t.passed);
  if (failures.length) throw Error(failures.map(t => t.name + ": " + t.error).join("\n"));
  return results;
}
if (typeof module !== "undefined" && require.main === module) {
  const fs = require("node:fs");
  const path = require("node:path");
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  runReconnectTests(source).then(tests => {
    for (const test of tests) console.log("PASS " + test.name);
    console.log(tests.length + " regression tests passed.");
  }).catch(error => { console.error(error); process.exitCode = 1; });
}
