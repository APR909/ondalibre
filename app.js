/* SPDX-License-Identifier: MIT — OndaLibre
 * Client-side live radio player. No backend or first-party cookies.
 * Streaming hosts are contacted on playback; station artwork is loaded lazily
 * from third-party providers as each station comes into view.
 */
(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const root = document.documentElement;
  const audio = $("#audio");
  const i18n = () => window.OndaI18n;
  function t(key, fallback, vars) {
    if (i18n()) return i18n().t(key, typeof fallback === "object" ? fallback : vars);
    const text = typeof fallback === "string" ? fallback : key;
    const values = typeof fallback === "object" ? fallback : vars;
    return values ? String(text).replace(/\{(\w+)\}/g, (_, name) =>
      values[name] != null ? String(values[name]) : "") : text;
  }
  const stationDesc = (station) => i18n() ? i18n().stationDesc(station)
    : ((station && station.desc) || "Añadida por ti");
  const stationGenre = (station) => i18n() ? i18n().stationGenre(station)
    : ((station && station.genre) || "Personalizadas");
  const stationTags = (station) => i18n() ? i18n().stationTags(station)
    : ((station && station.tags) || []);
  const genreLabel = (genre) => i18n() ? i18n().genreLabel(genre) : genre;
  const regionLabel = (region) => i18n() ? i18n().regionLabel(region)
    : (REGION_LABELS[region] || region);

  // Where supported (notably newer Safari), mark this page as a long-running
  // media player rather than transient sound. Unsupported browsers ignore it.
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch { /* Audio Session API is experimental and optional */ }

  /* ---------- storage (fails soft when unavailable) ---------- */
  const KEY = { favs: "ondalibre.favs", custom: "ondalibre.custom", vol: "ondalibre.vol", last: "ondalibre.last", theme: "ondalibre.theme", recents: "ondalibre.recents.v1", source: "ondalibre.source.v1" };
  const load = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

  /* ---------- state ---------- */
  const savedFavs = load(KEY.favs, []);
  const favs = new Set(Array.isArray(savedFavs) ? savedFavs.filter((id) => typeof id === "string") : []);
  const savedCustom = load(KEY.custom, []);
  let custom = (Array.isArray(savedCustom) ? savedCustom : [])
    .filter((s) => s && typeof s.id === "string" && typeof s.name === "string"
      && s.name.trim() && typeof s.url === "string" && isHttpUrl(s.url))
    .map((s) => ({
      ...s,
      tags: Array.isArray(s.tags) ? s.tags.filter((tag) => typeof tag === "string").slice(0, 10) : ["Mías"],
      desc: typeof s.desc === "string" ? s.desc : "Añadida por ti",
      genre: typeof s.genre === "string" && s.genre ? s.genre : "Personalizadas"
    }));
  // Recent stations are browser-local and are recorded only once audio really
  // starts playing. Saved IDs, not account names, audio, or listening history.
  const savedRecents = load(KEY.recents, []);
  let recents = Array.isArray(savedRecents)
    ? [...new Set(savedRecents.filter((id) => typeof id === "string" && id.length <= 100))].slice(0, 8)
    : [];
  const VALID_SOURCES = new Set(["hls", "continuous", "native", "mse"]);
  const rawSources = load(KEY.source, null);
  const workingSources = Object.create(null);
  if (rawSources && typeof rawSources === "object" && !Array.isArray(rawSources)) {
    for (const [id, mode] of Object.entries(rawSources).slice(0, 100)) {
      if (typeof id === "string" && id.length <= 100 && VALID_SOURCES.has(mode)) workingSources[id] = mode;
    }
  }
  function rememberSource(station, mode) {
    if (!station || !VALID_SOURCES.has(mode)) return;
    if (workingSources[station.id] === mode) return;
    workingSources[station.id] = mode;
    const keys = Object.keys(workingSources);
    if (keys.length > 100) delete workingSources[keys[0]];
    save(KEY.source, { ...workingSources });
  }
  let contentFilter = "all";
  let genreFilter = "all";
  let regionFilter = "all";
  let onlyFavs = false;
  let query = "";
  let current = null;        // selected station
  let state = "idle";        // idle | connecting | live | paused | error
  let hls = null;
  let attempt = 0;           // increments on every (re)connect; stale callbacks are ignored
  let timer = 0;
  let needsGesture = false; // HLS manifest loaded but browser requires another play tap

  const all = () => [...window.STATIONS, ...custom];
  const isCustom = (s) => custom.includes(s);

  function isHttpUrl(u) {
    try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; }
  }

  /* ---------- tiny DOM helpers (no innerHTML with data) ---------- */
  function el(name, attrs = {}, ...kids) {
    const n = document.createElement(name);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "text") n.textContent = v; else n.setAttribute(k, v);
    }
    n.append(...kids);
    return n;
  }
  function icon(id) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(NS, "use");
    use.setAttribute("href", "#" + id);
    svg.append(use);
    return svg;
  }

  /* ---------- station identification artwork ---------- */
  // External brand assets are only linked, not bundled or covered by MIT.
  // A text identifier remains visible if a host blocks hotlinking.
  function stationArtwork(station, eager = false) {
    const wrap = el("span", { class: "station-art", "aria-hidden": "true" });
    const initials = String(station.name || "Radio").trim()
      .split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join("").toUpperCase() || "FM";
    wrap.append(el("span", { class: "station-art-fallback", text: initials }));
    if (typeof station.logo === "string") {
      let safeUrl = null;
      try {
        const url = new URL(station.logo);
        if (url.protocol === "https:" && !url.username && !url.password) safeUrl = url.href;
      } catch { /* absent or invalid logo: use initials */ }
      if (safeUrl) {
        const img = el("img", { src: safeUrl, alt: "", loading: eager ? "eager" : "lazy",
          decoding: "async", referrerpolicy: "no-referrer" });
        img.addEventListener("error", () => img.remove(), { once: true });
        wrap.append(img);
      }
    }
    return wrap;
  }

  /* ---------- theme ---------- */
  function activeTheme() {
    const t = root.getAttribute("data-theme");
    if (t) return t;
    if (matchMedia("(prefers-contrast: more)").matches) return "contrast";
    return matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  function syncTheme() {
    const t = activeTheme();
    document.querySelectorAll("[data-theme-btn]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeBtn === t)));
    // Phone browser chrome / status bar follows the theme.
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue("--bg").trim() || "#101010";
  }
  $(".themes").addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme-btn]");
    if (!b) return;
    root.setAttribute("data-theme", b.dataset.themeBtn);
    try { localStorage.setItem(KEY.theme, b.dataset.themeBtn); } catch { /* ignore */ }
    syncTheme();
  });
  for (const q of ["(prefers-contrast: more)", "(prefers-color-scheme: light)"]) {
    matchMedia(q).addEventListener("change", syncTheme);
  }

  /* ---------- views (#about) ---------- */
  function route(resetScroll = true) {
    const hash = location.hash.slice(1);
    const available = root.dataset.authenticated === "true";
    const view = hash === "about" ? "about"
      : available && (hash === "stats-radios" || hash === "stats-genres") ? hash : "home";
    root.setAttribute("data-view", view);
    document.querySelectorAll("[data-nav]").forEach((a) => {
      if (a.dataset.nav === view) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (i18n()) i18n().applyMeta();
    else document.title = ({ about: "Acerca de", "stats-radios": "Mis radios",
      "stats-genres": "Mis géneros", home: "Radio en directo" })[view] + " · OndaLibre";
    if (resetScroll) window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", () => route(true));

  /* ---------- grouped catalogue filters ---------- */
  const REGION_LABELS = {
    "Andalucía": "Andalucía", "Aragón": "Aragón",
    "Asturias": "Asturias", "Baleares": "Islas Baleares",
    "Canarias": "Canarias", "Castilla-La Mancha": "Castilla-La Mancha",
    "Cataluña": "Cataluña", "Extremadura": "Extremadura",
    "Galicia": "Galicia", "País Vasco": "País Vasco",
    "Comunidad Valenciana": "Comunidad Valenciana",
    "Murcia": "Región de Murcia", "Castilla y León": "Castilla y León"
  };
  const QUICK_FILTERS = [
    { id: "all", key: "filter.chipAll", title: "Todas" },
    { id: "music", key: "filter.chipMusic", title: "Música" },
    { id: "news", key: "filter.chipNews", title: "Noticias" },
    { id: "granada", key: "filter.chipGranada", title: "Granada" }
  ];

  // Accents are ignored for search only; visible station names are unchanged.
  function normalizeSearch(value) {
    return String(value || "").normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();
  }

  function stationType(station) {
    if (isCustom(station)) return "custom";
    // Sports, economics and spoken programming belong to Noticias y programas,
    // not Música. The independent genre selector still shows their exact genre.
    return ["Noticias", "Deportes", "Economía", "Programas"].includes(station.genre)
      ? "news" : "music";
  }

  function stationRegion(station) {
    if (isCustom(station)) return "custom";
    const tags = station.tags || [];
    return Object.keys(REGION_LABELS).find((name) => tags.includes(name)) || "national";
  }

  function matchesRegion(station) {
    if (regionFilter === "all") return true;
    if (regionFilter === "granada") return (station.tags || []).includes("Granada");
    return stationRegion(station) === regionFilter;
  }

  function visible() {
    const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
    return all().filter((station) => {
      if (onlyFavs && !favs.has(station.id)) return false;
      if (contentFilter !== "all" && stationType(station) !== contentFilter) return false;
      if (genreFilter !== "all" && station.genre !== genreFilter) return false;
      if (!matchesRegion(station)) return false;
      if (!terms.length) return true;
      const regionName = stationRegion(station);
      const haystack = normalizeSearch(i18n()
        ? i18n().searchBlob(station, regionName)
        : [station.name, station.desc, station.genre,
          REGION_LABELS[regionName] || regionName, ...(station.tags || [])].join(" "));
      return terms.every((term) => haystack.includes(term));
    });
  }

  function fillFilterSelect(selector, choices, selected) {
    const node = $(selector);
    node.replaceChildren(...choices.map(([value, label]) =>
      el("option", { value, text: label })));
    node.value = selected;
  }

  // Rebuild choices only after changing station inventory or content type.
  // Every genre option corresponds to a real station in the current type.
  function renderFilterOptions() {
    const eligible = all().filter((station) =>
      contentFilter === "all" || stationType(station) === contentFilter);
    const genres = [...new Set(eligible.map((station) => station.genre).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, "es"));
    if (genreFilter !== "all" && !genres.includes(genreFilter)) genreFilter = "all";
    fillFilterSelect("#filterGenre", [["all", t("filter.genreAll", "Todos los géneros")],
      ...genres.map((name) => [name, genreLabel(name)])], genreFilter);

    const regions = [...new Set(all().map(stationRegion))];
    const choices = [["all", t("filter.regionAll", "Todas las zonas")]];
    if (regions.includes("national")) choices.push(["national", t("filter.national", "Ámbito nacional")]);
    for (const name of Object.keys(REGION_LABELS)
      .filter((name) => regions.includes(name))
      .sort((a, b) => REGION_LABELS[a].localeCompare(REGION_LABELS[b], "es"))) {
      choices.push([name, regionLabel(name)]);
      if (name === "Andalucía" && all().some((s) => (s.tags || []).includes("Granada"))) {
        choices.push(["granada", t("filter.granadaLocal", "Granada · emisoras locales")]);
      }
    }
    if (regions.includes("custom")) choices.push(["custom", t("filter.custom", "Mis emisoras")]);
    if (regionFilter !== "all" && !choices.some(([value]) => value === regionFilter)) {
      regionFilter = "all";
    }
    fillFilterSelect("#filterRegion", choices, regionFilter);
  }

  function isUnfiltered() {
    return contentFilter === "all" && genreFilter === "all" && regionFilter === "all"
      && !onlyFavs && !query.trim();
  }

  function activePreset() {
    if (genreFilter !== "all") return "";
    if (contentFilter === "all" && regionFilter === "all") return "all";
    if (contentFilter === "music" && regionFilter === "all") return "music";
    if (contentFilter === "news" && regionFilter === "all") return "news";
    if (contentFilter === "all" && regionFilter === "granada") return "granada";
    return "";
  }

  function syncFilters(total = visible().length) {
    $("#filterType").value = contentFilter;
    $("#filterGenre").value = genreFilter;
    $("#filterRegion").value = regionFilter;
    $("#btnFav").setAttribute("aria-pressed", String(onlyFavs));
    const preset = activePreset();
    document.querySelectorAll("#chips button").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset.preset === preset)));
    $("#clearFilters").hidden = isUnfiltered();
    const maximum = all().length;
    $("#filterCount").textContent = isUnfiltered()
      ? t("filter.available", "{count} emisoras disponibles", { count: maximum })
      : t("filter.showing", "Mostrando {shown} de {total} emisoras", { shown: total, total: maximum });
  }

  function resetFilters() {
    contentFilter = "all";
    genreFilter = "all";
    regionFilter = "all";
    query = "";
    onlyFavs = false;
    $("#q").value = "";
    renderFilterOptions();
  }

  function renderChips() {
    $("#chips").replaceChildren(...QUICK_FILTERS.map((item) =>
      el("button", { type: "button", "data-preset": item.id,
        "aria-pressed": String(item.id === activePreset()),
        text: t(item.key, item.title) })));
  }

  function renderList() {
    const items = visible().map((s) => {
      const li = el("li", { class: "st", "data-id": s.id });
      li.append(
        el("button", { type: "button", class: "st-main" },
          icon("i-play"),
          stationArtwork(s),
          el("span", { class: "st-txt" },
            el("span", { class: "st-name", text: s.name }),
            el("span", { class: "st-desc", text: stationDesc(s) })),
          el("span", { class: "st-tags" })));
      if (s.site && isHttpUrl(s.site)) {
        li.append(el("a", { class: "ico", href: s.site, target: "_blank", rel: "noopener noreferrer",
          "aria-label": t("list.siteAria", "Web oficial de {name}", { name: s.name }),
          title: t("list.siteTitle", "Web oficial") }, icon("i-out")));
      }
      if (isCustom(s)) {
        li.append(el("button", { type: "button", class: "ico st-del",
          "aria-label": t("list.removeAria", "Quitar {name}", { name: s.name }),
          title: t("list.removeTitle", "Quitar") }, icon("i-x")));
      }
      li.append(el("button", { type: "button", class: "ico st-fav", "aria-pressed": String(favs.has(s.id)),
        "aria-label": t("list.favAria", "Favorita: {name}", { name: s.name }),
        title: t("list.favTitle", "Favorita") }, icon("i-star")));
      return li;
    });
    $("#list").replaceChildren(...(items.length ? items :
      [el("li", { class: "empty", text: t("list.empty",
        "No hay emisoras con estos filtros. Prueba otra selección o pulsa «Limpiar filtros».") })]));
    syncList();
    syncFilters(items.length);
  }

  /* ---------- personalized home ---------- */
  const RECENT_LIMIT = 8;
  const QUICK_LIMIT = 6;

  function quickStatus(station) {
    if (!current || current.id !== station.id) return stationGenre(station) || t("player.liveRadio", "Radio en directo");
    if (state === "live") return t("player.live", "En directo");
    if (state === "paused") return t("player.paused", "Pausado");
    if (state === "connecting") return t("player.connecting", "Conectando…");
    if (state === "retrying") return t("player.retrying", "Reconectando…");
    if (state === "buffering") return t("player.buffering", "Cargando…");
    return stationGenre(station) || t("player.liveRadio", "Radio en directo");
  }

  function quickButton(station) {
    const button = el("button", { type: "button", class: "personal-quick",
      "data-quick-play": station.id, title: station.name });
    button.append(
      stationArtwork(station),
      el("span", { class: "personal-quick-text" },
        el("strong", { class: "personal-quick-name", text: station.name }),
        el("small", { class: "personal-quick-sub", text: quickStatus(station) })),
      el("span", { class: "personal-quick-icon" }, icon("i-play")));
    return button;
  }

  function renderPersonal() {
    const available = all();
    const byId = new Map(available.map((s) => [s.id, s]));
    const favorites = [...favs].reverse().map((id) => byId.get(id)).filter(Boolean);
    const recentStations = recents.map((id) => byId.get(id)).filter(Boolean);
    const makeItems = (items, message) => items.length
      ? items.slice(0, QUICK_LIMIT).map(quickButton)
      : [el("p", { class: "personal-empty", text: message })];
    $("#personalFavorites").replaceChildren(...makeItems(favorites,
      t("personal.favEmptyJs", "Marca una emisora con la estrella para acceder a ella directamente.")));
    $("#personalRecents").replaceChildren(...makeItems(recentStations,
      t("personal.recentsEmptyJs", "Las radios que escuches aparecerán aquí.")));
    $("#personalShowFavorites").hidden = favorites.length === 0;
    $("#personalClearRecents").hidden = recents.length === 0;
    const personalHome = $("#personalHome");
    if (personalHome && personalHome.dataset) personalHome.dataset.empty = String(favorites.length === 0 && recentStations.length === 0);
    syncPersonal();
  }

  // Update the existing quick-access buttons instead of recreating them on
  // playback state changes, keeping keyboard focus and touch targets stable.
  function syncPersonal() {
    document.querySelectorAll("#personalHome [data-quick-play]").forEach((button) => {
      const station = all().find((s) => s.id === button.dataset.quickPlay);
      if (!station) return;
      const isCurrent = !!current && current.id === station.id;
      const busy = isCurrent && ["live", "connecting", "buffering", "retrying"].includes(state);
      button.setAttribute("data-active", String(isCurrent));
      button.setAttribute("aria-label", t(busy ? "quick.stop" : "quick.play",
        (busy ? "Detener " : "Reproducir ") + "{name}", { name: station.name }));
      button.querySelector(".personal-quick-icon use").setAttribute("href",
        busy ? "#i-stop" : "#i-play");
      button.querySelector(".personal-quick-sub").textContent = quickStatus(station);
    });
  }

  function rememberRecent(station) {
    if (!station || !all().some((s) => s.id === station.id)) return;
    if (recents[0] === station.id) return;
    recents = [station.id, ...recents.filter((id) => id !== station.id)]
      .slice(0, RECENT_LIMIT);
    save(KEY.recents, recents);
    renderPersonal();
  }

  let toastTimer = 0;
  let toastUndoAction = null;
  function showToast(message, onUndo = null) {
    const box = $("#toast"), msg = $("#toastMsg"), undoBtn = $("#toastUndo");
    if (!box || !msg) return;
    clearTimeout(toastTimer);
    msg.textContent = message;
    toastUndoAction = typeof onUndo === "function" ? onUndo : null;
    if (undoBtn) undoBtn.hidden = !toastUndoAction;
    box.hidden = false;
    toastTimer = setTimeout(() => {
      box.hidden = true;
      toastUndoAction = null;
    }, toastUndoAction ? 6000 : 3500);
  }

  function syncPlayerFav() {
    const btn = $("#playerFav");
    if (btn) {
      btn.disabled = !current;
      btn.setAttribute("aria-pressed", String(!!(current && favs.has(current.id))));
    }
    const shareBtn = $("#playerShare");
    if (shareBtn) shareBtn.disabled = !current;
  }

  /* Updates rows in place so keyboard focus is never lost. */
  function syncList() {
    syncPlayerFav();
    document.querySelectorAll("#list .st").forEach((li) => {
      const s = all().find((x) => x.id === li.dataset.id);
      if (!s) return;
      const isCur = !!current && current.id === s.id;
      const live = isCur && state === "live";
      const busy = isCur && ["live", "connecting", "buffering", "retrying"].includes(state);
      li.classList.toggle("is-current", isCur);
      li.classList.toggle("is-live", live);
      li.querySelector(".st-main use").setAttribute("href", busy ? "#i-stop" : "#i-play");
      li.querySelector(".st-main").setAttribute("aria-label",
        t(busy ? "list.stopAria" : "list.playAria", `${busy ? "Detener" : "Reproducir"} {name}`, { name: s.name }));
      li.querySelector(".st-tags").textContent = live ? t("list.live", "En directo") : stationTags(s).join(" · ");
    });
  }

  /* ---------- player and automatic recovery ---------- */
  // Retries are bounded: never hammer a broadcaster, and never restart after
  // an explicit Stop, a system Pause, or a station switch.
  const RETRY_DELAYS_MS = [2000, 5000, 10000, 20000, 30000];
  // First connection: one short retry, then a clear error. A stalled start
  // must fail in well under 15 s instead of waiting through three 9 s attempts.
  const INITIAL_RETRY_DELAYS_MS = [1500];
  // Give slow mobile connections time to refill before replacing the stream.
  const BUFFER_TIMEOUT_MS = 30000;
  const INITIAL_CONNECTION_TIMEOUT_MS = 8000;
  const INITIAL_RETRY_TIMEOUT_MS = 4000;
  // Edge's native <audio> pipeline can hang in readyState 0 on live MP3 streams without
  // Content-Length. Fall back to MediaSource (audio/mpeg) when native probing stalls.
  const NATIVE_MSE_FALLBACK_MS = 2500;
  const CONTINUOUS_FALLBACK_MS = 2500;
  const RESUME_TIMEOUT_MS = 30000;
  const STABLE_PLAY_MS = 60000;
  const FATAL_HTTP_STATUSES = new Set([403, 404, 410]);
  // Live radio: start quickly at the lowest rung, stay close to the live edge
  // and avoid filling a long VOD-style buffer before the first audio.
  const HLS_LIVE_CONFIG = {
    startFragPrefetch: true,
    startLevel: 0,
    capLevelToPlayerSize: true,
    liveSyncDurationCount: 2,
    liveMaxLatencyDurationCount: 5,
    maxBufferLength: 12,
    maxMaxBufferLength: 30,
    abrEwmaDefaultEstimate: 300000
  };
  let retryCount = 0;
  let retryTimer = 0;
  let stallTimer = 0;
  let wantsPlayback = false;
  let lastPlayingAt = 0;
  let heardAudio = false;    // true after this station session has produced sound
  let internalPause = false;
  let continuousFallbackFailed = false;
  let mseFallbackFailed = false;
  let mseAbort = null;
  let mseObjectUrl = "";
  let mseFallbackTimer = 0;
  let activeSourceMode = "native";
  let bufferStartPosition = null;
  let connectAbort = null;

  function abortConnectProbe() {
    if (!connectAbort) return;
    try { connectAbort.abort(); } catch { /* already aborted */ }
    connectAbort = null;
  }

  // Native HLS cannot expose HTTP status. A parallel manifest probe lets a
  // dead 403/404/410 playlist fail immediately instead of waiting on <audio>.
  function probeHlsStatus(url, me) {
    abortConnectProbe();
    if (typeof fetch !== "function") return;
    const controller = new AbortController();
    connectAbort = controller;
    const request = (method) => fetch(url, {
      method, mode: "cors", credentials: "omit",
      cache: "no-store", signal: controller.signal
    });
    const finish = () => {
      if (connectAbort === controller) connectAbort = null;
    };
    const stillCurrent = () => me === attempt && wantsPlayback && !heardAudio && state !== "paused";
    const failIfDead = (status) => {
      if (stillCurrent() && FATAL_HTTP_STATUSES.has(status)) giveUp(fatalHttpMessage(status));
    };
    // HEAD avoids downloading the playlist twice and sidesteps gzip races
    // with the player when the listener switches stations quickly.
    request("HEAD").then((response) => {
      if (!stillCurrent()) {
        finish();
        return;
      }
      // Some live CDNs answer HEAD with 404/405 even when GET returns the playlist.
      if (response.status === 404 || response.status === 405) {
        return request("GET").then((getResponse) => {
          finish();
          try { getResponse.body && getResponse.body.cancel && getResponse.body.cancel(); } catch { /* ignore */ }
          failIfDead(getResponse.status);
        });
      }
      finish();
      failIfDead(response.status);
    }).catch(() => {
      finish();
    });
  }

  function retryDelays() {
    return heardAudio ? RETRY_DELAYS_MS : INITIAL_RETRY_DELAYS_MS;
  }
  function connectionTimeoutMs() {
    if (heardAudio) return RESUME_TIMEOUT_MS;
    return retryCount > 0 ? INITIAL_RETRY_TIMEOUT_MS : INITIAL_CONNECTION_TIMEOUT_MS;
  }
  function hlsHttpStatus(data) {
    if (!data || typeof data !== "object") return 0;
    const response = data.response;
    const code = response && (response.code || response.status);
    if (Number.isInteger(code) && code > 0) return code;
    const xhrStatus = data.networkDetails && data.networkDetails.status;
    return Number.isInteger(xhrStatus) ? xhrStatus : 0;
  }
  function fatalHttpMessage(status) {
    if (status === 403) return "player.forbiddenPlay";
    if (status === 410) return "player.gonePlay";
    return "player.missingPlay";
  }
  function capHlsLevel(station) {
    if (!hls || !Number.isInteger(station.hlsMaxLevel) || station.hlsMaxLevel < 0) return;
    const cap = station.hlsMaxLevel;
    try {
      hls.autoLevelCapping = cap;
      hls.nextLevel = cap;
      hls.currentLevel = cap;
    } catch { /* ignore players that cannot lock a quality level */ }
  }

  function clearPlaybackTimers() {
    clearTimeout(timer); timer = 0;
    clearTimeout(retryTimer); retryTimer = 0;
    clearTimeout(stallTimer); stallTimer = 0;
    clearTimeout(mseFallbackTimer); mseFallbackTimer = 0;
    bufferStartPosition = null;
  }

  function abortMseAudio() {
    if (mseAbort) {
      try { mseAbort.abort(); } catch { /* already aborted */ }
      mseAbort = null;
    }
    if (mseObjectUrl) {
      try { URL.revokeObjectURL(mseObjectUrl); } catch { /* ignore */ }
      mseObjectUrl = "";
    }
  }

  function canUseMseAudio(url) {
    return typeof MediaSource !== "undefined"
      && typeof MediaSource.isTypeSupported === "function"
      && MediaSource.isTypeSupported("audio/mpeg")
      && typeof fetch === "function"
      && typeof URL !== "undefined"
      && typeof URL.createObjectURL === "function"
      && isHttpUrl(url);
  }

  function connectMseAudio(streamUrl, me, onFail, onReady) {
    abortMseAudio();
    const ms = new MediaSource();
    const controller = new AbortController();
    mseAbort = controller;
    mseObjectUrl = URL.createObjectURL(ms);
    let started = false;
    const active = () => me === attempt && wantsPlayback && state !== "paused";
    const waitUpdate = (sb) => sb.updating
      ? new Promise((resolve) => sb.addEventListener("updateend", resolve, { once: true }))
      : Promise.resolve();

    ms.addEventListener("sourceopen", async () => {
      if (!active()) return;
      try {
        const res = await fetch(streamUrl, {
          mode: "cors", credentials: "omit", cache: "no-store", signal: controller.signal
        });
        if (!active()) { try { res.body && res.body.cancel && res.body.cancel(); } catch {} return; }
        if (FATAL_HTTP_STATUSES.has(res.status)) {
          try { res.body && res.body.cancel && res.body.cancel(); } catch {}
          giveUp(fatalHttpMessage(res.status));
          return;
        }
        if (!res.ok || !res.body || typeof res.body.getReader !== "function") { onFail(); return; }
        const ct = (res.headers && res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
        const mime = (ct && MediaSource.isTypeSupported(ct)) ? ct : "audio/mpeg";
        if (ms.readyState !== "open") return;
        const sb = ms.addSourceBuffer(mime);
        const reader = res.body.getReader();
        while (active() && ms.readyState === "open") {
          const { value, done } = await reader.read();
          if (done || !active() || ms.readyState !== "open") break;
          if (!value || !value.byteLength) continue;
          await waitUpdate(sb);
          if (!active() || ms.readyState !== "open") break;
          try {
            if (sb.buffered.length && audio.currentTime - sb.buffered.start(0) > 25) {
              sb.remove(0, Math.max(0, audio.currentTime - 15));
              await waitUpdate(sb);
            }
          } catch { /* ignore trim race */ }
          if (!active() || ms.readyState !== "open") break;
          try {
            sb.appendBuffer(value);
            await waitUpdate(sb);
          } catch (err) {
            if (err && err.name === "QuotaExceededError" && sb.buffered.length) {
              try {
                await waitUpdate(sb);
                sb.remove(0, Math.max(sb.buffered.start(0) + 5, audio.currentTime - 5));
                await waitUpdate(sb);
                sb.appendBuffer(value);
                await waitUpdate(sb);
              } catch { onFail(); return; }
            } else { onFail(); return; }
          }
          if (!started && active()) {
            started = true;
            onReady();
          }
        }
        try { reader.cancel && reader.cancel(); } catch {}
        if (active()) onFail();
      } catch (err) {
        if (err && err.name === "AbortError") return;
        if (active()) onFail();
      }
    }, { once: true });

    audio.src = mseObjectUrl;
  }

  // Listening statistics use media playback events, not button presses.
  function publishPlayback(playing = state === "live" && !audio.paused) {
    document.dispatchEvent(new CustomEvent("ondalibre:playback", {
      detail: {
        playing: !!(current && playing),
        station: current ? {
          id: current.id, name: current.name,
          genre: current.genre || (isCustom(current) ? "Personalizadas" : "Otros")
        } : null
      }
    }));
  }

  const LABEL_FALLBACK = {
    "player.offline": "Sin Internet",
    "player.retry": "Reintento {n}/{total} · {seconds} s",
    "player.retryShort": "Reintento {n}/{total}",
    "player.tryingSource": "Probando otra señal…",
    "player.tapAgain": "Pulsa Play otra vez",
    "player.resuming": "Reanudando…",
    "player.buffering": "Cargando…",
    "player.noSignalPlay": "Sin señal. Pulsa Play.",
    "player.noConnectionPlay": "Sin conexión. Pulsa Play.",
    "player.forbiddenPlay": "No autorizada. Pulsa Play.",
    "player.gonePlay": "Retirada. Pulsa Play.",
    "player.missingPlay": "No encontrada. Pulsa Play."
  };
  let stateLabelKey = "";
  let stateLabelVars = null;
  function setState(next, labelKey, vars) {
    state = next;
    const labels = {
      idle: t("player.idle", "Parado"), connecting: t("player.connecting", "Conectando…"),
      buffering: t("player.buffering", "Cargando…"), retrying: t("player.retrying", "Reconectando…"),
      live: t("player.live", "En directo"), paused: t("player.paused", "Pausado"),
      error: t("player.error", "Sin señal")
    };
    stateLabelKey = labelKey || "";
    stateLabelVars = vars || null;
    const st = $("#nowState");
    st.textContent = labelKey ? t(labelKey, LABEL_FALLBACK[labelKey] || labelKey, vars) : labels[next];
    st.dataset.kind = next;
    const errActions = $("#nowActions");
    if (errActions) {
      const shouldHide = next !== "error" || !current;
      if (errActions.hidden !== shouldHide) {
        errActions.hidden = shouldHide;
        syncPlayerHeight();
      }
    }
    $(".player").dataset.playing = String(next === "live" && !audio.paused);
    const busy = ["live", "connecting", "buffering", "retrying"].includes(next);
    $("#playIco").setAttribute("href", busy ? "#i-stop" : "#i-play");
    $("#play").setAttribute("aria-label", busy ? t("player.stop", "Detener") : t("player.play", "Reproducir"));
    if ("mediaSession" in navigator) {
      // A transient buffer should not falsely tell Android that the user paused.
      navigator.mediaSession.playbackState = ["live", "buffering"].includes(next) && !audio.paused
        ? "playing" : "paused";
    }
    syncList();
    syncPersonal();
    publishPlayback();
  }

  function teardown() {
    clearPlaybackTimers();
    abortConnectProbe();
    abortMseAudio();
    attempt++;
    audio.onerror = null; // disconnect callbacks from the previous media source
    if (hls) {
      const previous = hls;
      hls = null;
      try { previous.destroy(); } catch { /* already torn down */ }
    }
    // A teardown-induced pause must never cancel the pending retry.
    internalPause = true;
    try { audio.pause(); } finally { internalPause = false; }
    audio.removeAttribute("src");
    audio.load();
    needsGesture = false;
  }

  function updateMediaSession(station, track) {
    if (!station || !("mediaSession" in navigator) || !window.MediaMetadata) return;
    try {
      const artwork = [];
      if (station.logo && isHttpUrl(station.logo)) artwork.push({ src: station.logo });
      for (const n of [192, 512]) {
        artwork.push({
          src: new URL("assets/icon-" + n + ".png", document.baseURI).href,
          sizes: n + "x" + n, type: "image/png"
        });
      }
      const hasTrack = !!(track && track.title);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: hasTrack ? track.title : station.name,
        artist: hasTrack && track.artist
          ? track.artist + " · " + station.name
          : (hasTrack ? station.name : t("player.live", "En directo")),
        album: hasTrack ? station.name : "OndaLibre",
        artwork
      });
    } catch { /* unsupported metadata should not block playback */ }
  }

  function select(station) {
    current = station;
    save(KEY.last, station.id);
    $("#play").disabled = false;
    $("#nowName").textContent = station.name;
    const playerArt = $("#nowArt");
    playerArt.replaceChildren(stationArtwork(station, true));
    playerArt.hidden = false;
    syncPlayerFav();
  }

  function giveUp(labelKey) {
    wantsPlayback = false;
    retryCount = 0;
    teardown();
    setState("error", labelKey);
  }

  function scheduleRetry() {
    if (!wantsPlayback || !current || state === "retrying") return;
    // A long uninterrupted session counts as a successful recovery. Brief
    // success followed by a new failure still consumes the retry budget.
    if (lastPlayingAt && Date.now() - lastPlayingAt >= STABLE_PLAY_MS) retryCount = 0;

    const delays = retryDelays();
    if (retryCount >= delays.length) {
      giveUp(heardAudio ? "player.noSignalPlay" : "player.noConnectionPlay");
      return;
    }
    const delay = delays[retryCount++];
    const station = current;
    state = "retrying"; // ignore pause events caused by disposing the old stream
    teardown();
    if (navigator.onLine === false) {
      setState("retrying", "player.offline");
      return; // the online event will retry immediately
    }
    const seconds = Math.round(delay / 1000);
    setState("retrying", "player.retry",
      { n: retryCount, total: delays.length, seconds });
    retryTimer = setTimeout(() => {
      retryTimer = 0;
      if (!wantsPlayback || state !== "retrying" || current !== station) return;
      connect(station, station.cors === "anonymous", true, true);
    }, delay);
  }

  /* anonymous = CORS mode without credentials. Kiss FM uses ordinary media mode. */
  // Native <audio> should use the browser's default media mode. Requiring
  // crossorigin="anonymous" rejects streams without CORS response headers.
  // hls.js fetches its manifests/segments separately and still requires CORS.
  function connect(station, anonymous = station.cors === "anonymous", allowContinuous = true, recovering = false, useMse = false) {
    if (!recovering) {
      retryCount = 0;
      lastPlayingAt = 0;
      heardAudio = false;
      continuousFallbackFailed = false;
      mseFallbackFailed = false;
      const remembered = workingSources[station.id];
      const isTouch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
      if (remembered === "hls" && !isTouch) allowContinuous = false;
      if (remembered === "mse") useMse = true;
    }
    wantsPlayback = true;
    state = "connecting"; // do not misinterpret teardown as a user pause
    teardown();
    const me = attempt;
    select(station);

    if (navigator.onLine === false) {
      scheduleRetry();
      return;
    }
    const connectLabel = recovering ? (retryCount > 0 ? "player.retryShort" : "player.tryingSource") : null;
    setState("connecting", connectLabel,
      connectLabel === "player.retryShort" ? { n: retryCount, total: retryDelays().length } : null);

    // Prefer a continuous MP3/AAC alternative when playback would otherwise
    // go through hls.js, which can be suspended while the page is hidden.
    // canPlayType("…mpegurl") is no longer a reliable native-HLS signal:
    // desktop Chrome/Edge now return "maybe" even though MSE/hls.js works.
    const nativeHls = !!audio.canPlayType("application/vnd.apple.mpegurl");
    const hlsJsSupported = !!(window.Hls && window.Hls.isSupported());
    const originalHls = station.type === "hls" || /\.m3u8(\?|$)/i.test(station.url);
    const useContinuous = allowContinuous && !continuousFallbackFailed && originalHls
      && (hlsJsSupported || !nativeHls)
      && typeof station.backgroundUrl === "string" && isHttpUrl(station.backgroundUrl)
      && !/\.m3u8(\?|$)/i.test(station.backgroundUrl);
    const streamUrl = useContinuous ? station.backgroundUrl : station.url;
    const isHls = originalHls && !useContinuous;
    // Prefer hls.js whenever MSE is available. Native HLS is only a fallback
    // for browsers that cannot run hls.js, typically iOS Safari.
    const useHlsJs = isHls && hlsJsSupported;
    const mseStreamUrl = (!useContinuous && typeof station.corsUrl === "string" && isHttpUrl(station.corsUrl))
      ? station.corsUrl : streamUrl;
    const canMse = !isHls && !useContinuous && !mseFallbackFailed && canUseMseAudio(mseStreamUrl);
    const activeMse = useMse && canMse;
    activeSourceMode = isHls ? "hls" : (useContinuous ? "continuous" : (activeMse ? "mse" : "native"));

    const fail = (hlsError) => {
      if (me !== attempt || !wantsPlayback || state === "paused") return;
      const status = hlsHttpStatus(hlsError);
      // Dead or blocked manifests should not sit through the long retry chain.
      if (!heardAudio && FATAL_HTTP_STATUSES.has(status)) {
        giveUp(fatalHttpMessage(status));
        return;
      }
      // Try the broadcaster's original format before consuming a retry.
      if (useContinuous) {
        // A broken MP3/AAC alternative must not be retried before every HLS attempt.
        continuousFallbackFailed = true;
        connect(station, anonymous, false, true);
        return;
      }
      if (activeMse) {
        mseFallbackFailed = true;
      } else if (!heardAudio && canMse) {
        connect(station, anonymous, allowContinuous, true, true);
        return;
      }
      // User-added streams may lack CORS; preserve their existing fallback.
      if (anonymous && isCustom(station) && !isHls) { connect(station, false, false, true); return; }
      scheduleRetry();
    };
    const startPlayback = () => {
      if (me !== attempt || !wantsPlayback || state === "paused") return;
      audio.play().catch((err) => {
        if (me !== attempt || !wantsPlayback || (err && err.name === "AbortError")) return;
        if (err && err.name === "NotAllowedError") {
          // Never retry autoplay failures without a fresh user interaction.
          wantsPlayback = false;
          clearPlaybackTimers();
          needsGesture = true;
          setState("paused", "player.tapAgain");
          return;
        }
        fail();
      });
    };

    if (anonymous) audio.crossOrigin = "anonymous"; else audio.removeAttribute("crossorigin");

    // Register lock-screen metadata before calling play().
    updateMediaSession(station);

    audio.onerror = fail;
    timer = setTimeout(() => {
      timer = 0;
      if (me !== attempt || !wantsPlayback || state !== "connecting") return;
      if (document.hidden) return; // Android may suspend JavaScript in background
      fail();
    }, connectionTimeoutMs());
    // hls.js already reports HTTP status on ERROR events. Probe only when
    // the browser is using native HLS, which cannot expose those codes.
    if (isHls && !useHlsJs) probeHlsStatus(streamUrl, me);
    if (useHlsJs) {
      hls = new window.Hls(HLS_LIVE_CONFIG);
      const instance = hls;
      hls.on(window.Hls.Events.ERROR, (_evt, data) => {
        if (instance !== hls || me !== attempt) return;
        if (data && data.fatal) fail(data);
      });
      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        if (instance !== hls || me !== attempt) return;
        capHlsLevel(station);
        startPlayback();
      });
      hls.attachMedia(audio);
      hls.loadSource(streamUrl);
    } else if (activeMse) {
      connectMseAudio(mseStreamUrl, me, fail, startPlayback);
    } else {
      audio.src = streamUrl;
      startPlayback();
      if (!heardAudio && useContinuous) {
        mseFallbackTimer = setTimeout(() => {
          mseFallbackTimer = 0;
          if (me !== attempt || !wantsPlayback || state !== "connecting" || document.hidden) return;
          if (audio.readyState === 0) {
            continuousFallbackFailed = true;
            connect(station, anonymous, false, true);
          }
        }, CONTINUOUS_FALLBACK_MS);
      } else if (!heardAudio && canMse) {
        mseFallbackTimer = setTimeout(() => {
          mseFallbackTimer = 0;
          if (me !== attempt || !wantsPlayback || state !== "connecting" || document.hidden) return;
          if (audio.readyState === 0) {
            connect(station, anonymous, allowContinuous, true, true);
          }
        }, NATIVE_MSE_FALLBACK_MS);
      }
    }
  }

  function stop() {
    wantsPlayback = false;
    retryCount = 0;
    lastPlayingAt = 0;
    heardAudio = false;
    continuousFallbackFailed = false;
    mseFallbackFailed = false;
    teardown();
    setState("idle");
  }

  // Preserve audio/HLS when the OS or headset pauses; never auto-unpause calls.
  function pausePlayback() {
    if (!current || !["live", "connecting", "buffering", "retrying"].includes(state)) return;
    wantsPlayback = false;
    clearPlaybackTimers();
    audio.pause();
    setState("paused");
  }

  function resume() {
    if (!current || (state === "live" && !audio.paused)) return;
    if (state === "connecting" && !audio.paused) return;
    // A deliberate Play after exhausted retries starts a fresh budget.
    if (state === "retrying" || state === "error" || state === "idle") {
      connect(current);
      return;
    }
    const canResume = (state === "paused" || needsGesture)
      && (hls || audio.currentSrc || audio.getAttribute("src"));
    if (!canResume) { connect(current); return; }

    wantsPlayback = true;
    needsGesture = false;
    const me = attempt;
    clearPlaybackTimers();
    setState("connecting", "player.resuming");
    timer = setTimeout(() => {
      timer = 0;
      if (me === attempt && wantsPlayback && state === "connecting" && !document.hidden) scheduleRetry();
    }, connectionTimeoutMs());
    audio.play().catch((err) => {
      if (me !== attempt || !wantsPlayback || (err && err.name === "AbortError")) return;
      if (err && err.name === "NotAllowedError") {
        wantsPlayback = false;
        clearPlaybackTimers();
        needsGesture = true;
        setState("paused", "player.tapAgain");
      } else {
        scheduleRetry();
      }
    });
  }

  function toggle() {
    if (!current) return;
    if (["live", "connecting", "buffering", "retrying"].includes(state)) stop();
    else resume();
  }

  function step(dir, moveFocus = false) {
    const list = visible().length ? visible() : all();
    if (!list.length) return;
    const i = current ? list.findIndex((s) => s.id === current.id) : -1;
    const target = list[(i + dir + list.length) % list.length];
    connect(target);
    if (moveFocus) {
      const btn = document.querySelector("#list .st[data-id=\"" + target.id + "\"] .st-main");
      if (btn && typeof btn.focus === "function") btn.focus();
    }
  }

  function mediaPosition() {
    return Number.isFinite(audio.currentTime) && audio.currentTime >= 0
      ? audio.currentTime : null;
  }

  function bufferWatchdog(event) {
    if (!wantsPlayback || !["live", "buffering"].includes(state)) return;
    // "stalled" means the network fetch paused; buffered sound may still play.
    if (event && event.type === "stalled" && !audio.paused && audio.readyState >= 3) return;
    // Repeated "waiting" events must not postpone an existing deadline.
    if (state === "buffering" && stallTimer) return;
    bufferStartPosition = mediaPosition();
    setState("buffering", "player.buffering");
    clearTimeout(stallTimer);
    stallTimer = setTimeout(() => {
      stallTimer = 0;
      if (!wantsPlayback || state !== "buffering") return;
      const position = mediaPosition();
      if (position !== null && bufferStartPosition !== null
        && position - bufferStartPosition > 0.5) {
        setState("live"); // media is advancing despite a transient waiting event
        return;
      }
      // Never tear down a potentially healthy audio session merely because
      // background timers were delayed by Brave/Android.
      if (document.hidden) return;
      scheduleRetry();
    }, BUFFER_TIMEOUT_MS);
  }

  audio.addEventListener("playing", () => {
    if (!wantsPlayback || audio.paused) return;
    clearTimeout(timer); timer = 0;
    clearTimeout(stallTimer); stallTimer = 0;
    // Keep the original start time across brief buffering periods so a
    // long healthy session can reset the retry budget.
    if (!lastPlayingAt || state !== "buffering") lastPlayingAt = Date.now();
    heardAudio = true;
    rememberSource(current, activeSourceMode);
    rememberRecent(current);
    setState("live");
  });
  audio.addEventListener("waiting", bufferWatchdog);
  audio.addEventListener("stalled", bufferWatchdog);
  audio.addEventListener("timeupdate", () => {
    if (state !== "buffering" || audio.paused) return;
    const position = mediaPosition();
    if (position !== null && bufferStartPosition !== null
      && position - bufferStartPosition > 0.5) {
      clearTimeout(stallTimer); stallTimer = 0;
      setState("live");
    }
  });
  audio.addEventListener("ended", () => {
    if (wantsPlayback && ["live", "buffering"].includes(state)) scheduleRetry();
  });
  audio.addEventListener("pause", () => {
    if (!internalPause && state === "live" && audio.paused) {
      wantsPlayback = false;
      clearPlaybackTimers();
      setState("paused");
    }
  });

  window.addEventListener("offline", () => {
    if (!wantsPlayback || !current) return;
    if (state === "retrying") {
      clearTimeout(retryTimer); retryTimer = 0;
      setState("retrying", "player.offline");
    }
    // navigator.onLine is only a connectivity hint, not proof that a media
    // connection failed. Keep any playing stream alive until it actually errors.
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !wantsPlayback || !current) return;
    if (state === "buffering" && !stallTimer) bufferWatchdog();
    else if (state === "connecting" && !timer) {
      const me = attempt;
      timer = setTimeout(() => {
        timer = 0;
        if (wantsPlayback && me === attempt && state === "connecting") scheduleRetry();
      }, connectionTimeoutMs());
    }
  });
  window.addEventListener("online", () => {
    if (wantsPlayback && current && state === "retrying") {
      clearTimeout(retryTimer); retryTimer = 0;
      connect(current, current.cors === "anonymous", true, true);
    }
  });

  if ("mediaSession" in navigator) {
    const on = (name, fn) => { try { navigator.mediaSession.setActionHandler(name, fn); } catch { /* unsupported */ } };
    on("play", resume);
    on("pause", pausePlayback);
    on("stop", stop);
    on("previoustrack", () => step(-1));
    on("nexttrack", () => step(1));
  }
  document.addEventListener("ondalibre:track", (e) => {
    const detail = e && e.detail;
    if (!detail || !current || detail.stationId !== current.id) return;
    updateMediaSession(current, detail);
  });

  /* ---------- events ---------- */
  $("#list").addEventListener("click", (e) => {
    const li = e.target.closest(".st");
    if (!li) return;
    const s = all().find((x) => x.id === li.dataset.id);
    if (!s) return;

    if (e.target.closest(".st-fav")) {
      const rows = [...document.querySelectorAll("#list .st")];
      const idx = rows.indexOf(li);
      favs.has(s.id) ? favs.delete(s.id) : favs.add(s.id);
      save(KEY.favs, [...favs]);
      if (onlyFavs) {
        renderList();
        const nextRows = [...document.querySelectorAll("#list .st")];
        const fallbackFocus = nextRows.length
          ? nextRows[Math.min(Math.max(idx, 0), nextRows.length - 1)].querySelector(".st-fav")
          : $("#btnFav");
        if (fallbackFocus && typeof fallbackFocus.focus === "function") fallbackFocus.focus();
      } else {
        e.target.closest(".st-fav").setAttribute("aria-pressed", String(favs.has(s.id)));
      }
      syncPlayerFav();
      renderPersonal();
    } else if (e.target.closest(".st-del")) {
      if (current && current.id === s.id) {
        stop(); current = null; $("#play").disabled = true;
        $("#nowName").textContent = t("player.choose", "Elige una emisora");
        $("#nowArt").replaceChildren(); $("#nowArt").hidden = true;
      }
      custom = custom.filter((x) => x.id !== s.id);
      favs.delete(s.id);
      recents = recents.filter((id) => id !== s.id);
      save(KEY.custom, custom); save(KEY.favs, [...favs]); save(KEY.recents, recents);
      renderFilterOptions(); renderChips(); renderList(); renderPersonal();
    } else if (e.target.closest(".st-main")) {
      if (current && current.id === s.id) toggle(); else connect(s);
    }
  });

  $("#chips").addEventListener("click", (e) => {
    const button = e.target.closest("[data-preset]");
    if (!button) return;
    const preset = button.dataset.preset;
    if (!QUICK_FILTERS.some((item) => item.id === preset)) return;
    contentFilter = (preset === "music" || preset === "news") ? preset : "all";
    genreFilter = "all";
    regionFilter = preset === "granada" ? "granada" : "all";
    renderFilterOptions();
    renderList();
  });
  $("#filterType").addEventListener("change", (e) => {
    contentFilter = e.target.value;
    if (!["all", "music", "news", "custom"].includes(contentFilter)) contentFilter = "all";
    renderFilterOptions();
    renderList();
  });
  $("#filterGenre").addEventListener("change", (e) => {
    genreFilter = e.target.value;
    renderList();
  });
  $("#filterRegion").addEventListener("change", (e) => {
    regionFilter = e.target.value;
    renderList();
  });
  const filterToggle = $("#filterToggle");
  const filterPanel = $("#filterPanel");
  if (filterToggle && filterPanel) {
    filterToggle.addEventListener("click", () => {
      const expanded = filterPanel.classList.toggle("is-expanded");
      filterToggle.setAttribute("aria-expanded", String(expanded));
    });
  }
  $("#clearFilters").addEventListener("click", () => {
    resetFilters();
    renderList();
    $("#q").focus?.();
  });
  $("#q").addEventListener("input", (e) => { query = e.target.value; renderList(); });
  $("#btnFav").addEventListener("click", (e) => {
    onlyFavs = !onlyFavs;
    e.currentTarget.setAttribute("aria-pressed", String(onlyFavs));
    renderList();
  });

  // Quick-access cards bypass the main catalogue filters but share the same
  // connect/stop lifecycle, source fallbacks and playback events.
  $("#personalHome").addEventListener("click", (event) => {
    const button = event.target.closest("[data-quick-play]");
    if (!button) return;
    const station = all().find((s) => s.id === button.dataset.quickPlay);
    if (!station) { renderPersonal(); return; }
    if (current && current.id === station.id) toggle();
    else connect(station);
  });
  $("#personalShowFavorites").addEventListener("click", () => {
    resetFilters();
    onlyFavs = true;
    renderList();
    $("#list").scrollIntoView?.({ block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
  $("#personalClearRecents").addEventListener("click", () => {
    const previous = [...recents];
    recents = [];
    try { localStorage.removeItem(KEY.recents); } catch { /* private mode / disabled storage */ }
    renderPersonal();
    if (previous.length) {
      showToast(t("toast.historyCleared", "Historial borrado."), () => {
        recents = previous;
        save(KEY.recents, recents);
        renderPersonal();
        showToast(t("toast.historyRestored", "Historial restaurado."));
      });
    }
  });
  if ($("#toastUndo")) {
    $("#toastUndo").addEventListener("click", () => {
      const fn = toastUndoAction;
      toastUndoAction = null;
      clearTimeout(toastTimer);
      if ($("#toast")) $("#toast").hidden = true;
      if (fn) fn();
    });
  }
  if ($("#playerFav")) {
    $("#playerFav").addEventListener("click", () => {
      if (!current) return;
      favs.has(current.id) ? favs.delete(current.id) : favs.add(current.id);
      save(KEY.favs, [...favs]);
      syncPlayerFav();
      renderList();
      renderPersonal();
    });
  }
  if ($("#playerShare")) {
    $("#playerShare").addEventListener("click", async () => {
      if (!current) return;
      const shareUrl = new URL(location.href);
      shareUrl.hash = "";
      shareUrl.searchParams.set("station", current.id);
      const href = shareUrl.href;
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          await navigator.clipboard.writeText(href);
          showToast(t("toast.linkCopied", "Enlace copiado."));
          return;
        }
      } catch { /* fallback below */ }
      if (typeof window.prompt === "function") window.prompt(t("player.share", "Copiar enlace de la emisora"), href);
    });
  }
  let sleepTimeout = 0;
  const sleepSelect = $("#sleepTimer");
  if (sleepSelect) {
    sleepSelect.addEventListener("change", () => {
      clearTimeout(sleepTimeout);
      sleepTimeout = 0;
      const mins = Number(sleepSelect.value) || 0;
      sleepSelect.dataset.active = String(mins > 0);
      if (!mins) {
        showToast(t("toast.sleepOff", "Temporizador desactivado."));
        return;
      }
      showToast(t("toast.sleepSet", "Se apagará en {mins} min.", { mins }));
      sleepTimeout = setTimeout(() => {
        sleepTimeout = 0;
        sleepSelect.value = "0";
        sleepSelect.dataset.active = "false";
        stop();
        showToast(t("toast.sleepDone", "Temporizador finalizado."));
      }, mins * 60 * 1000);
    });
  }
  if ($("#btnExport")) {
    $("#btnExport").addEventListener("click", () => {
      const payload = JSON.stringify({
        version: 1,
        exportedAt: new Date().toISOString(),
        favorites: [...favs],
        custom
      }, null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ondalibre-backup.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(t("toast.exported", "Copia exportada."));
    });
  }
  if ($("#btnImport") && $("#importFile")) {
    $("#btnImport").addEventListener("click", () => {
      $("#importFile").value = "";
      $("#importFile").click();
    });
    $("#importFile").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || typeof parsed !== "object") throw new Error("invalid");
        let addedCustom = 0;
        const existingIds = new Set(all().map((s) => s.id));
        const existingUrls = new Set(all().map((s) => s.url));
        if (Array.isArray(parsed.custom)) {
          for (const item of parsed.custom) {
            if (!item || typeof item.name !== "string" || typeof item.url !== "string") continue;
            const name = item.name.trim().slice(0, 60);
            const url = item.url.trim();
            if (!name || !isHttpUrl(url) || existingUrls.has(url)) continue;
            const id = (typeof item.id === "string" && item.id && !existingIds.has(item.id))
              ? item.id.slice(0, 40)
              : "u" + Date.now().toString(36) + addedCustom;
            const st = {
              id, name, url,
              desc: typeof item.desc === "string" ? item.desc.slice(0, 120) : "Añadida por ti",
              tags: ["Mías"], genre: "Personalizadas",
              type: /\.m3u8(\?|$)/i.test(url) ? "hls" : "audio"
            };
            custom.push(st);
            existingIds.add(id);
            existingUrls.add(url);
            addedCustom++;
          }
          if (addedCustom) save(KEY.custom, custom);
        }
        let addedFavs = 0;
        const validIds = new Set(all().map((s) => s.id));
        if (Array.isArray(parsed.favorites)) {
          for (const id of parsed.favorites) {
            if (typeof id === "string" && validIds.has(id) && !favs.has(id)) {
              favs.add(id);
              addedFavs++;
            }
          }
          if (addedFavs) save(KEY.favs, [...favs]);
        }
        renderFilterOptions();
        renderChips();
        renderList();
        renderPersonal();
        syncPlayerFav();
        showToast(t("toast.imported", "Importadas {favs} favoritas y {custom} emisoras.", {
          favs: addedFavs, custom: addedCustom
        }));
      } catch {
        showToast(t("toast.importError", "No se pudo leer el archivo JSON."));
      }
    });
  }

  $("#play").addEventListener("click", toggle);
  $("#prev").addEventListener("click", () => step(-1));
  $("#next").addEventListener("click", () => step(1));
  if ($("#btnRetry")) $("#btnRetry").addEventListener("click", () => { if (current) connect(current); });
  if ($("#btnNextErr")) $("#btnNextErr").addEventListener("click", () => step(1));

  const vol = $("#vol");
  const volValue = $("#volValue");
  vol.value = Math.min(100, Math.max(0, Number(load(KEY.vol, 80)) || 0));
  const syncVolume = () => {
    const amount = Math.max(0, Math.min(100, Math.round(Number(audio.volume) * 100)));
    const percentage = (audio.muted ? 0 : amount) + "%";
    vol.value = String(amount);
    volValue.textContent = percentage;
    vol.setAttribute("aria-valuetext", percentage);
  };
  audio.volume = vol.value / 100;
  vol.addEventListener("input", () => {
    audio.muted = false;
    audio.volume = Number(vol.value) / 100;
    save(KEY.vol, Number(vol.value));
    syncVolume();
  });
  audio.addEventListener("volumechange", syncVolume);
  syncVolume();

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || $("#dlg").open) return;
    const t = e.target;
    if (t.closest("input, textarea, select, [contenteditable]")) return;
    if (e.key === "/") {
      e.preventDefault();
      const input = $("#q");
      if (input && typeof input.focus === "function") { input.focus(); input.select && input.select(); }
    } else if (e.key === "m" || e.key === "M") {
      e.preventDefault();
      audio.muted = !audio.muted;
      syncVolume();
    } else if (e.code === "Space" && !t.closest("button, a")) { e.preventDefault(); toggle(); }
    else if (e.key === "ArrowRight") step(1, true);
    else if (e.key === "ArrowLeft") step(-1, true);
  });

  /* ---------- add station ---------- */
  const dlg = $("#dlg"), frm = $("#frm"), fUrl = $("#fUrl"), fName = $("#fName");
  $("#btnAdd").addEventListener("click", () => { frm.reset(); fUrl.setCustomValidity(""); dlg.showModal(); });
  fUrl.addEventListener("input", () => fUrl.setCustomValidity(""));
  frm.addEventListener("submit", (e) => {
    if (!e.submitter || e.submitter.value !== "ok") return;      // cancelled
    const name = fName.value.trim(), url = fUrl.value.trim();
    let problem = "";
    if (!isHttpUrl(url)) problem = t("dialog.badUrl", "La dirección debe empezar por https:// o http://");
    else if (location.protocol === "https:" && url.startsWith("http://")) problem = t("dialog.httpBlocked", "Los navegadores bloquean emisiones http:// en páginas https://. Busca una dirección https://");
    if (problem || !name) {
      e.preventDefault();
      fUrl.setCustomValidity(problem);
      frm.reportValidity();
      return;
    }
    const st = { id: "u" + Date.now().toString(36), name, url, desc: "Añadida por ti", tags: ["Mías"], genre: "Personalizadas",
      type: /\.m3u8(\?|$)/i.test(url) ? "hls" : "audio" };
    custom.push(st);
    save(KEY.custom, custom);
    renderFilterOptions(); renderChips(); renderList();
    connect(st);
  });

  function refreshLanguage() {
    renderFilterOptions();
    renderChips();
    renderList();
    renderPersonal();
    if (!current) $("#nowName").textContent = t("player.choose", "Elige una emisora");
    setState(state, stateLabelKey || null, stateLabelVars);
    route(false);
  }
  document.addEventListener("ondalibre:lang", refreshLanguage);

  function syncPlayerHeight() {
    const bar = $(".player");
    if (!bar || typeof bar.getBoundingClientRect !== "function" || !root.style) return;
    const h = Math.ceil(bar.getBoundingClientRect().height);
    if (h > 0) root.style.setProperty("--player-h", h + "px");
  }
  if (typeof ResizeObserver === "function" && $(".player")) {
    try { new ResizeObserver(syncPlayerHeight).observe($(".player")); } catch { /* ignore */ }
  }
  window.addEventListener("resize", syncPlayerHeight);

  /* ---------- boot ---------- */
  syncTheme();
  syncPlayerHeight();
  route();
  renderFilterOptions();
  renderChips();
  renderList();
  let linkedId = "";
  try {
    linkedId = new URLSearchParams(location.search).get("station") || "";
    if (!linkedId && location.hash && location.hash.startsWith("#station=")) {
      linkedId = decodeURIComponent(location.hash.slice("#station=".length));
    }
  } catch { /* ignore malformed URL */ }
  const linked = linkedId ? all().find((s) => s.id === linkedId) : null;
  const initial = linked || all().find((s) => s.id === load(KEY.last, null));
  if (initial) {
    select(initial);
    syncList();
    if (linked) {
      const row = document.querySelector("#list .st[data-id=\"" + linked.id + "\"]");
      if (row && typeof row.scrollIntoView === "function") row.scrollIntoView({ block: "center" });
    }
  } else {
    $("#nowName").textContent = t("player.choose", "Elige una emisora");
  }
  setState(state);
  renderPersonal();
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
})();
