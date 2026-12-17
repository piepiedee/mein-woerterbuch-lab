#!/usr/bin/env node
/**
 * Mein Wörterbuch Lab — UI Sweep Test
 * TEST_PLAN.md §2 Tier 1 / §7 Phase 1
 *
 * Zero-dependency: Node 22+ (built-in WebSocket / fetch) + Chrome DevTools Protocol.
 * Spins up a FRESH headless Edge (throwaway profile, deleted after the run), drives
 * the app with REAL input events (Input.dispatchMouseEvent / insertText — not
 * synthetic .click()), records console errors, uncaught exceptions, network
 * failures, JS dialogs and screenshots, then writes:
 *   tests/reports/sweep_<date>.json  (machine-readable)
 *   tests/reports/sweep_<date>.md    (human-readable)
 *   screenshots/sweep_<date>/*.png   (gitignored, keep ~3 days)
 *
 * Phase 1 scope (TEST_PLAN §7): Stand page + all 5 modals + search flow.
 *
 * Usage:  node tests/sweep.js [--url http://localhost:8000/index.html] [--port 9222]
 * Exit:   0 = all pass & no uncaught exceptions
 *         1 = test failures or uncaught exceptions
 *         2 = setup error (server down, Edge missing, ...)
 *         3 = watchdog timeout / fatal crash (partial report still written)
 */
"use strict";

const { spawn, execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const net = require("net");

// ---------------------------------------------------------------- config
const ROOT = path.resolve(__dirname, "..");
const EDGE_EXE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const TMP_BASE = "C:/Users/jo/AppData/Local/Temp/opencode";
const VIEW_W = 390;
const VIEW_H = 844;
const STORAGE_KEY = "mein_woerterbuch_progress_v1";
const MODALS = ["podcastModal", "catRosterModal", "auditModal", "gameModal", "infoModal"];

function argValue(name, dflt) {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
}
const APP_URL = argValue("url", "http://localhost:8000/index.html");
const PORT_PREF = Number(argValue("port", "9222"));

function localDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const TODAY = localDate();
const SHOT_DIR = path.join(ROOT, "screenshots", `sweep_${TODAY}`);
const REPORT_DIR = path.join(ROOT, "tests", "reports");
const USER_DATA_DIR = path.join(TMP_BASE, `sweep-edge-${Date.now()}`);

// ---------------------------------------------------------------- state
const results = [];
const shots = [];
const consoleErrors = [];
const pageErrors = [];
const netFails = [];
const dialogs = [];
const notes = [];
let shotN = 0;
let cdp = null;
let edgeProc = null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function test(id, name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ id, name, status: "pass", ms: Date.now() - t0 });
    console.log(`  PASS  ${id}  ${name}`);
  } catch (e) {
    results.push({ id, name, status: "fail", ms: Date.now() - t0, error: String((e && e.message) || e) });
    console.log(`  FAIL  ${id}  ${name}  ->  ${e.message}`);
  }
}

// ---------------------------------------------------------------- CDP client
class CDP {
  constructor(ws) {
    this.ws = ws;
    this._id = 0;
    this._pending = new Map();
    this._handlers = {};
    this._closed = false;
    this.ws.addEventListener("message", (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      this._dispatch(msg);
    });
    // If the socket dies (target torn down, Edge crashed), fail fast instead of
    // letting every in-flight request hang until its timeout.
    this.ws.addEventListener("close", () => {
      this._closed = true;
      for (const [, p] of this._pending) {
        clearTimeout(p.timer);
        p.reject(new Error(`WebSocket closed while awaiting: ${p.method}`));
      }
      this._pending.clear();
    });
  }
  on(method, fn) { (this._handlers[method] ||= []).push(fn); }
  send(method, params = {}, timeoutMs = 15000) {
    if (this._closed) return Promise.reject(new Error(`WebSocket already closed: ${method}`));
    const id = ++this._id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this._pending.delete(id);
        reject(new Error(`CDP timeout after ${timeoutMs}ms: ${method}`));
      }, timeoutMs);
      this._pending.set(id, { resolve, reject, method, timer });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  _dispatch(msg) {
    if (msg.id !== undefined && this._pending.has(msg.id)) {
      const p = this._pending.get(msg.id);
      this._pending.delete(msg.id);
      clearTimeout(p.timer);
      if (msg.error) p.reject(new Error(`${p.method} -> ${msg.error.message}`));
      else p.resolve(msg.result);
    } else if (msg.method) {
      for (const fn of this._handlers[msg.method] || []) {
        try { fn(msg.params); } catch (e) { console.error("[cdp] handler error:", e); }
      }
    }
  }
}

// ---------------------------------------------------------------- helpers
async function evalJs(expression) {
  const r = await cdp.send("Runtime.evaluate", { expression, returnByValue: true });
  if (r.exceptionDetails) {
    const d = r.exceptionDetails.exception && r.exceptionDetails.exception.description;
    throw new Error("JS eval error: " + (d || r.exceptionDetails.text));
  }
  return r.result.value;
}

async function clickAt(x, y) {
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
}

async function clickSelector(sel, settleMs = 350) {
  // Measure FIRST. Only scroll when the element is truly out of view —
  // unnecessary scrolling would auto-collapse the filter docks (app.js:3368
  // collapses any open dock when scroll moves >22px).
  const measure = (s) => evalJs(
    `(function(){var el=document.querySelector(${JSON.stringify(s)});if(!el)return null;var r=el.getBoundingClientRect();` +
    `return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};})()`
  );
  let rect = await measure(sel);
  expect(rect, `Element not found: ${sel}`);
  const inView = rect.w > 0 && rect.h > 0 && rect.x >= 0 && rect.x <= VIEW_W && rect.y >= 0 && rect.y <= VIEW_H;
  if (!inView) {
    await evalJs(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:"center",behavior:"instant"})`);
    await sleep(150);
    rect = await measure(sel);
    expect(rect.w > 0 && rect.h > 0, `Element not visible/clickable: ${sel}`);
    expect(rect.x >= 0 && rect.x <= VIEW_W && rect.y >= 0 && rect.y <= VIEW_H,
      `Element outside viewport: ${sel} at (${Math.round(rect.x)},${Math.round(rect.y)})`);
  }
  await clickAt(rect.x, rect.y);
  await sleep(settleMs);
}

async function isVisible(sel) {
  return evalJs(
    `(function(){var el=document.querySelector(${JSON.stringify(sel)});if(!el)return false;` +
    `var cs=getComputedStyle(el);var r=el.getBoundingClientRect();` +
    `return !el.classList.contains("hidden") && cs.display!=="none" && cs.visibility!=="hidden" && r.width>0 && r.height>0;})()`
  );
}
async function isHidden(sel) { return !(await isVisible(sel)); }

/** Click the modal backdrop: a point inside the modal element, outside its sheet,
 *  verified via elementFromPoint so the click really lands on the modal div
 *  (the app's backdrop-close handler checks e.target === modalEl). */
async function clickBackdrop(modalSel) {
  const pt = await evalJs(`(function(){
    var m=document.querySelector(${JSON.stringify(modalSel)});
    var s=m.querySelector(".game-sheet");
    if(!s) return null;
    var mr=m.getBoundingClientRect(), sr=s.getBoundingClientRect();
    var cands=[
      [mr.left+mr.width/2, mr.top+24],
      [mr.left+mr.width/2, mr.top+mr.height*0.2],
      [mr.left+24, mr.top+mr.height/2],
      [mr.right-24, mr.top+mr.height/2],
      [mr.left+mr.width/2, mr.bottom-24]
    ];
    for(var i=0;i<cands.length;i++){
      var x=cands[i][0], y=cands[i][1];
      var inSheet = x>=sr.left && x<=sr.right && y>=sr.top && y<=sr.bottom;
      if(!inSheet && document.elementFromPoint(x,y)===m) return {x:x,y:y};
    }
    return null;
  })()`);
  expect(pt, `No backdrop point found outside sheet for ${modalSel}`);
  await clickAt(pt.x, pt.y);
  await sleep(350);
}

/** Click the first NON-active button inside a settings segment, assert it becomes active. */
async function clickFirstInactiveSeg(segSel) {
  const info = await evalJs(`(function(){
    var btns=document.querySelectorAll(${JSON.stringify(segSel)});
    for(var i=0;i<btns.length;i++){
      if(!btns[i].classList.contains("active")){
        btns[i].scrollIntoView({block:"center",behavior:"instant"});
        var r=btns[i].getBoundingClientRect();
        return {x:r.left+r.width/2, y:r.top+r.height/2, w:r.width, h:r.height, idx:i};
      }
    }
    return null;
  })()`);
  expect(info, `No inactive option found: ${segSel}`);
  expect(info.w > 0 && info.h > 0, `Inactive option not visible: ${segSel}`);
  await clickAt(info.x, info.y);
  await sleep(350);
  const isActive = await evalJs(`document.querySelectorAll(${JSON.stringify(segSel)})[${info.idx}].classList.contains("active")`);
  expect(isActive, `Clicked option did not become active: ${segSel}`);
}

async function shot(name) {
  await sleep(250);
  const r = await cdp.send("Page.captureScreenshot", { format: "png" });
  const file = path.join(SHOT_DIR, `${String(++shotN).padStart(2, "0")}_${name}.png`);
  fs.writeFileSync(file, Buffer.from(r.data, "base64"));
  shots.push(path.relative(ROOT, file).replace(/\\/g, "/"));
  return file;
}

// ---------------------------------------------------------------- event wiring
function wireEvents(cdp) {
  cdp.on("Runtime.exceptionThrown", (p) => {
    const d = p.exceptionDetails;
    pageErrors.push({
      text: d.text,
      url: d.url || "",
      detail: d.exception && (d.exception.description || String(d.exception.value || "")).slice(0, 300),
    });
  });
  cdp.on("Log.entryAdded", (p) => {
    if (p.entry.level === "error") consoleErrors.push(`[${p.entry.source}] ${p.entry.text}`);
  });
  cdp.on("Runtime.consoleAPICalled", (p) => {
    if (p.type === "error") {
      const text = (p.args || []).map((a) => (a.value !== undefined ? String(a.value) : (a.description || ""))).join(" ");
      consoleErrors.push(`[console.error] ${text.slice(0, 300)}`);
    }
  });
  cdp.on("Network.responseReceived", (p) => {
    if (p.response.status >= 400) netFails.push(`HTTP ${p.response.status} ${p.response.url}`);
  });
  cdp.on("Network.loadingFailed", (p) => {
    // ERR_ABORTED is normal (prefetch cancellations etc.) — ignore those.
    if (!/ERR_ABORTED/.test(p.errorText || "")) netFails.push(`FAILED ${p.type} ${p.errorText}`);
  });
  cdp.on("Page.javascriptDialogOpening", (p) => {
    dialogs.push({ type: p.type, message: String(p.message || "").slice(0, 160) });
    // Auto-CANCEL every dialog: tests the guards without mutating state.
    cdp.send("Page.handleJavaScriptDialog", { accept: false }).catch(() => {});
  });
}

// ---------------------------------------------------------------- Edge lifecycle
async function findFreePort(start) {
  for (let p = start; p < start + 30; p++) {
    const ok = await new Promise((resolve) => {
      const srv = net.createServer();
      srv.once("error", () => resolve(false));
      srv.listen(p, "127.0.0.1", () => srv.close(() => resolve(true)));
    });
    if (ok) return p;
  }
  throw new Error(`No free debug port in ${start}..${start + 29}`);
}

async function waitForDevTools(port, timeoutMs = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) return;
    } catch (_) { /* not up yet */ }
    await sleep(250);
  }
  throw new Error(`DevTools did not come up on port ${port} within ${timeoutMs}ms`);
}

async function getPageTarget(port) {
  const r = await fetch(`http://127.0.0.1:${port}/json/list`);
  const list = await r.json();
  // A fresh Edge profile also spawns internal pages (edge://sync-confirmation/,
  // extension background pages). Grab the about:blank page WE launched — never
  // an internal one (its viewport is 0 and Edge may tear it down mid-session).
  const blank = list.find((t) => t.type === "page" && t.url === "about:blank" && t.webSocketDebuggerUrl);
  const fallback = list.find((t) => t.type === "page" && !/^edge:\/\//.test(t.url) && !/^chrome-extension:\/\//.test(t.url) && t.webSocketDebuggerUrl);
  const page = blank || fallback;
  if (!page) throw new Error("No usable page target found (only Edge internal pages present?)");
  return page;
}

function connectWS(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const timer = setTimeout(() => reject(new Error("WebSocket connect timeout: " + url)), 10000);
    ws.addEventListener("open", () => { clearTimeout(timer); resolve(ws); });
    ws.addEventListener("error", () => { clearTimeout(timer); reject(new Error("WebSocket connect failed: " + url)); });
    ws.addEventListener("close", () => { clearTimeout(timer); reject(new Error("WebSocket closed before open: " + url)); });
  });
}

function launchEdge(port) {
  const args = [
    "--headless=new",
    "--disable-gpu",
    `--remote-debugging-port=${port}`,
    "--remote-allow-origins=*",
    `--window-size=${VIEW_W},${VIEW_H}`,
    "--autoplay-policy=no-user-gesture-required",
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--user-data-dir=${USER_DATA_DIR}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-breakpad",
    "about:blank",
  ];
  const proc = spawn(EDGE_EXE, args, { stdio: "ignore", windowsHide: true });
  proc.on("error", (e) => {
    console.error(`Edge spawn error: ${e.message}`);
    process.exit(2);
  });
  return proc;
}

function cleanup() {
  if (edgeProc && edgeProc.pid) {
    try { execSync(`taskkill /PID ${edgeProc.pid} /T /F`, { stdio: "ignore" }); } catch (_) { /* already gone */ }
  }
  try { fs.rmSync(USER_DATA_DIR, { recursive: true, force: true }); } catch (_) { /* best effort */ }
}

async function waitForAppReady(timeoutMs = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const ok = await evalJs(`!!(window.WB && document.getElementById("wordList") && document.getElementById("wordList").children.length > 0)`);
    if (ok) return Date.now() - t0;
    await sleep(300);
  }
  throw new Error(`App did not become ready (window.WB / #wordList) within ${timeoutMs}ms`);
}

// ---------------------------------------------------------------- Phase A: Stand page & settings
async function phaseStand() {
  console.log("\n— Phase A: Stand page & settings —");

  await test("A1", "⚙️ Stand quick menu opens", async () => {
    await clickSelector("#standMenuBtn");
    expect(await isVisible("#standQuickMenu"), "standQuickMenu did not open");
  });

  await test("A2", "📊 Quick menu → Stand page", async () => {
    await clickSelector("#qsOpenStatsBtn");
    expect(await evalJs(`document.getElementById("view-stats").classList.contains("active")`), "view-stats not active");
    expect(await isHidden("#standQuickMenu"), "quick menu should auto-close when entering stats");
  });

  await test("A3", "Theme swatch click → active + persisted", async () => {
    await clickFirstInactiveSeg("#themeSeg .theme-swatch");
    const activeTheme = await evalJs(`document.querySelector("#themeSeg .theme-swatch.active").dataset.theme`);
    expect(activeTheme, "no theme swatch active after click");
    const stored = await evalJs(`JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || "{}").themeMode`);
    expect(stored === activeTheme, `themeMode not persisted (stored=${stored}, active=${activeTheme})`);
    await shot("stand_theme");
  });

  await test("A4", "Density segment → active moves", () => clickFirstInactiveSeg("#densitySeg .seg-btn"));
  await test("A5", "Size segment → active moves", () => clickFirstInactiveSeg("#sizeSeg .seg-btn"));
  await test("A6", "Font segment → active moves", () => clickFirstInactiveSeg("#fontSeg .seg-btn"));
  await test("A7", "SFX segment → active moves", () => clickFirstInactiveSeg("#sfxSeg .seg-btn"));
  await test("A8", "Definition-language segment → active moves", () => clickFirstInactiveSeg("#defLangSeg .seg-btn"));

  await test("A9", "🐾 Secret door opens & closes again", async () => {
    await clickSelector("#secretDoorToggle");
    expect(await isVisible("#secretCheatDrawer"), "cheat drawer did not open");
    await shot("stand_cheat_drawer");
    await clickSelector("#secretDoorToggle");
    expect(await isHidden("#secretCheatDrawer"), "cheat drawer did not close on second click");
  });

  await test("A10", "Backup buttons all exist", async () => {
    for (const id of ["exportProgressBtn", "importProgressBtn", "reloadAppBtn", "resetProgressBtn"]) {
      expect(await evalJs(`!!document.getElementById(${JSON.stringify(id)})`), `missing #${id}`);
    }
  });

  await test("A11", "📋 Export → toast shown (clipboard may degrade gracefully)", async () => {
    await clickSelector("#exportProgressBtn");
    await sleep(400);
    expect(await isVisible("#bulletinBar"), "no toast/bulletin after export click");
    notes.push(`Export toast text: ${await evalJs(`document.getElementById("bulletinBar").textContent.trim()`).then((t) => t.slice(0, 60)).catch(() => "?")}`);
  });

  await test("A12", "📥 Import opens prompt → auto-cancelled, page survives", async () => {
    const dBefore = dialogs.length;
    await clickSelector("#importProgressBtn");
    await sleep(400);
    expect(dialogs.length > dBefore, "import did not open a prompt dialog");
    expect(await evalJs(`!!window.WB`), "page crashed after import dialog");
  });

  await test("A13", "🗑️ Reset asks confirm → cancelled, progress intact", async () => {
    const before = await evalJs(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`);
    const dBefore = dialogs.length;
    await clickSelector("#resetProgressBtn");
    await sleep(400);
    expect(dialogs.length > dBefore, "reset did not open a confirm dialog");
    const after = await evalJs(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`);
    expect(before === after, "progress changed although confirm was cancelled");
  });
}

// ---------------------------------------------------------------- Phase B: the 5 modals
async function phaseModals() {
  console.log("\n— Phase B: 5 modals (open / ✖️ close / backdrop close) —");

  // B1 infoModal — lives in dict tab; reach dict via the search scope button.
  // The ℹ️ dot sits inside the COLLAPSED filter dock → real path: FAB 🎚️ first.
  await test("B1a", "ℹ️ Info modal opens (dict)", async () => {
    await clickSelector("#searchScopeBtn"); // from stats → switches to dict tab
    expect(await evalJs(`document.getElementById("view-dict").classList.contains("active")`), "did not switch to dict");
    await clickSelector("#dictFilterToggle", 500); // open the filter dock
    expect(await evalJs(`!document.getElementById("dictFilterDock").classList.contains("collapsed")`), "filter dock did not expand");
    await clickSelector('.info-dot-btn[data-info="dict"]');
    expect(await isVisible("#infoModal"), "infoModal did not open");
    await shot("modal_info");
  });
  await test("B1b", "ℹ️ Info modal closes via ✖️", async () => {
    await clickSelector("#closeInfoModalBtn");
    expect(await isHidden("#infoModal"), "infoModal did not close via ✖️");
  });
  await test("B1c", "ℹ️ Info modal closes via backdrop click", async () => {
    // NOTE: B1b's ✖️ tap landed OUTSIDE the filter dock, so the global
    // "outside tap collapses open docks" handler (app.js:3396) closed the
    // dock on our behalf. Reopen it first — that is also the real user path.
    await clickSelector("#dictFilterToggle", 400);
    await clickSelector('.info-dot-btn[data-info="dict"]');
    expect(await isVisible("#infoModal"), "infoModal reopen failed");
    await clickBackdrop("#infoModal");
    expect(await isHidden("#infoModal"), "infoModal did not close via backdrop");
  });

  // B2 auditModal — lives in stats tab.
  await test("B2a", "📜 Audit modal opens (stats)", async () => {
    await clickSelector("#standMenuBtn");
    await clickSelector("#qsOpenStatsBtn");
    await clickSelector("#openAuditBtn");
    expect(await isVisible("#auditModal"), "auditModal did not open");
    await shot("modal_audit");
  });
  await test("B2b", "📜 Audit modal closes via ✖️", async () => {
    await clickSelector("#closeAuditBtn");
    expect(await isHidden("#auditModal"), "auditModal did not close via ✖️");
  });
  await test("B2c", "📜 Audit modal closes via backdrop click", async () => {
    await clickSelector("#openAuditBtn");
    expect(await isVisible("#auditModal"), "auditModal reopen failed");
    await clickBackdrop("#auditModal");
    expect(await isHidden("#auditModal"), "auditModal did not close via backdrop");
  });

  // B3 podcastModal — needs the podcast running first (🎛️ lives in the mini bar).
  await test("B3a", "🎛️ Podcast modal opens", async () => {
    await clickSelector("#topPodcastBtn"); // podcast ON → mini bar appears
    await sleep(600);
    expect(await isVisible("#podcastBar"), "podcast mini bar did not appear");
    await clickSelector("#podOpenListBtn");
    expect(await isVisible("#podcastModal"), "podcastModal did not open");
    await shot("modal_podcast");
  });
  await test("B3b", "🎛️ Podcast modal closes via ✖️", async () => {
    await clickSelector("#closePodcastModalBtn");
    expect(await isHidden("#podcastModal"), "podcastModal did not close via ✖️");
  });
  await test("B3c", "🎛️ Podcast modal closes via backdrop click", async () => {
    await clickSelector("#podOpenListBtn");
    expect(await isVisible("#podcastModal"), "podcastModal reopen failed");
    await clickBackdrop("#podcastModal");
    expect(await isHidden("#podcastModal"), "podcastModal did not close via backdrop");
  });
  // cleanup: switch the podcast back off so it doesn't play during later phases
  try { await clickSelector("#topPodcastBtn", 200); } catch (_) { /* best effort */ }

  // B4 catRosterModal — lives in garden tab.
  await test("B4a", "🐾 Cat roster opens (garden)", async () => {
    await clickSelector('.nav-btn[data-tab="garden"]');
    expect(await evalJs(`document.getElementById("view-garden").classList.contains("active")`), "garden view not active");
    await clickSelector("#openCatRosterBtn");
    expect(await isVisible("#catRosterModal"), "catRosterModal did not open");
    await shot("modal_cat_roster");
  });
  await test("B4b", "🐾 Cat roster closes via ✖️", async () => {
    await clickSelector("#closeCatRosterBtn");
    expect(await isHidden("#catRosterModal"), "catRosterModal did not close via ✖️");
  });
  await test("B4c", "🐾 Cat roster closes via backdrop click", async () => {
    await clickSelector("#openCatRosterBtn");
    expect(await isVisible("#catRosterModal"), "catRosterModal reopen failed");
    await clickBackdrop("#catRosterModal");
    expect(await isHidden("#catRosterModal"), "catRosterModal did not close via backdrop");
  });

  // B5 gameModal — grammar drill launch button in games tab.
  // Real path: 🎚️ FAB expands game dock → 📘 Grammatik mode → launch tile.
  // NOTE: gameModal is intentionally NOT in the backdrop-close list (app.js:3389) — ✖️ only.
  await test("B5a", "🧩 Game modal opens (grammar drill)", async () => {
    await clickSelector('.nav-btn[data-tab="games"]');
    await clickSelector("#gameFilterToggle", 500);
    expect(await evalJs(`!document.getElementById("gameFilterDock").classList.contains("collapsed")`), "game filter dock did not expand");
    await clickSelector('.kb-mode-btn[data-gmode="grammatik"]', 500);
    expect(await evalJs(`!document.getElementById("grammatikPanel").classList.contains("hidden")`), "grammatik panel did not appear");
    await clickSelector("#kbLaunchTransformBtn");
    expect(await isVisible("#gameModal"), "gameModal did not open");
    await shot("modal_game");
  });
  await test("B5b", "🧩 Game modal closes via ✖️", async () => {
    await clickSelector("#closeGameModalBtn");
    expect(await isHidden("#gameModal"), "gameModal did not close via ✖️");
  });
}

// ---------------------------------------------------------------- Phase C: search flow
async function phaseSearch() {
  console.log("\n— Phase C: Search flow —");

  let initialCount = 0;

  await test("C1", "Search 'haus' → results render", async () => {
    await clickSelector("#searchScopeBtn"); // games → dict tab
    expect(await evalJs(`document.getElementById("view-dict").classList.contains("active")`), "not on dict tab");
    initialCount = await evalJs(`document.getElementById("wordList").children.length`);
    await clickSelector("#searchInput"); // focus
    await cdp.send("Input.insertText", { text: "haus" });
    await sleep(700); // app debounce is 90ms — plenty
    const count = await evalJs(`document.getElementById("wordList").children.length`);
    const meta = await evalJs(`document.getElementById("resultMeta").textContent.trim()`);
    expect(count > 0, "no results rendered for 'haus'");
    expect(meta.length > 0, "resultMeta empty after search");
    await shot("search_haus");
  });

  await test("C2", "✖️ Clear button appears & restores list", async () => {
    expect(await isVisible("#clearSearchBtn"), "clear-search button did not appear after typing");
    await clickSelector("#clearSearchBtn");
    await sleep(700);
    const val = await evalJs(`document.getElementById("searchInput").value`);
    expect(val === "", "search input not cleared");
    const count = await evalJs(`document.getElementById("wordList").children.length`);
    expect(count >= Math.floor(initialCount * 0.95), `word list not restored after clear (${count} vs initial ${initialCount})`);
  });

  await test("C3", "🔽 Scope row toggles open/closed", async () => {
    await clickSelector("#searchScopeBtn"); // on dict → toggles scope row
    expect(await isVisible("#searchScopeRow"), "scope row did not open");
    await shot("search_scope");
    await clickSelector("#searchScopeBtn");
    expect(await isHidden("#searchScopeRow"), "scope row did not close");
  });
}

// ---------------------------------------------------------------- Phase D: navigation sanity
async function phaseNav() {
  console.log("\n— Phase D: Navigation sanity —");

  await test("D1", "Nav → Laut Lesen", async () => {
    await clickSelector('.nav-btn[data-tab="practice"]');
    expect(await evalJs(`document.getElementById("view-practice").classList.contains("active")`), "practice view not active");
  });
  await test("D2", "Nav → Spiele", async () => {
    await clickSelector('.nav-btn[data-tab="games"]');
    expect(await evalJs(`document.getElementById("view-games").classList.contains("active")`), "games view not active");
  });
  await test("D3", "Nav → Garten", async () => {
    await clickSelector('.nav-btn[data-tab="garden"]');
    expect(await evalJs(`document.getElementById("view-garden").classList.contains("active")`), "garden view not active");
  });
  await test("D4", "Search pill → back to dict", async () => {
    await clickSelector("#searchScopeBtn"); // from garden → switches to dict
    expect(await evalJs(`document.getElementById("view-dict").classList.contains("active")`), "dict view not active");
  });
}

// ---------------------------------------------------------------- final invariants
async function phaseFinal() {
  console.log("\n— Final invariants —");

  await test("Z1", "All 5 modals closed at end", async () => {
    for (const id of MODALS) expect(await isHidden("#" + id), `${id} still open at end`);
  });
  await test("Z2", "No white screen / word list intact", async () => {
    expect(await evalJs(`document.body.children.length > 3`), "body looks empty (white screen?)");
    expect(await evalJs(`document.getElementById("wordList").children.length > 0`), "word list empty at end");
  });
}

// ---------------------------------------------------------------- report
function buildSummary() {
  const pass = results.filter((r) => r.status === "pass").length;
  const fail = results.filter((r) => r.status === "fail").length;
  return {
    total: results.length,
    pass,
    fail,
    pageErrors: pageErrors.length,
    consoleErrors: consoleErrors.length,
    netFails: [...new Set(netFails)].length,
    dialogs: dialogs.length,
  };
}

function writeReports() {
  try {
    fs.mkdirSync(REPORT_DIR, { recursive: true });
    const summary = buildSummary();
    const json = {
      run: new Date().toISOString(),
      date: TODAY,
      url: APP_URL,
      viewport: `${VIEW_W}x${VIEW_H}`,
      node: process.version,
      summary,
      results,
      pageErrors,
      consoleErrors: [...new Set(consoleErrors)],
      netFails: [...new Set(netFails)],
      dialogs,
      shots,
      notes,
    };
    fs.writeFileSync(path.join(REPORT_DIR, `sweep_${TODAY}.json`), JSON.stringify(json, null, 2));

    const md = [];
    md.push(`# Sweep Report — ${TODAY}`);
    md.push("");
    md.push("> Auto-generated by `tests/sweep.js` (TEST_PLAN.md §2 Tier 1, Phase 1 scope §7).");
    md.push("");
    md.push(`- **Run**: ${new Date().toISOString()} · **URL**: ${APP_URL} · **Viewport**: ${VIEW_W}×${VIEW_H} · **Node**: ${process.version}`);
    md.push(`- **Summary**: ✅ ${summary.pass} pass · ❌ ${summary.fail} fail · 💥 ${summary.pageErrors} uncaught exceptions · ⚠️ ${summary.consoleErrors} console errors · 🌐 ${summary.netFails} network issues · 💬 ${summary.dialogs} dialogs auto-cancelled`);
    md.push("");
    md.push("## Results");
    md.push("");
    md.push("| ID | Test | Status | Detail |");
    md.push("|---|---|---|---|");
    for (const r of results) {
      const mark = r.status === "pass" ? "✅" : "❌";
      const detail = r.error ? r.error.replace(/\|/g, "\\|").slice(0, 140) : `${r.ms} ms`;
      md.push(`| ${r.id} | ${r.name} | ${mark} ${r.status} | ${detail} |`);
    }
    md.push("");
    if (pageErrors.length) {
      md.push("## 💥 Uncaught exceptions (hard errors)");
      md.push("");
      for (const e of pageErrors) {
        md.push(`- ${e.text}${e.url ? ` @ ${e.url}` : ""}${e.detail ? ` — ${e.detail}` : ""}`);
      }
      md.push("");
    }
    const uniqConsole = [...new Set(consoleErrors)];
    if (uniqConsole.length) {
      md.push("## ⚠️ Console errors (need triage)");
      md.push("");
      for (const e of uniqConsole.slice(0, 30)) md.push(`- ${e.slice(0, 250)}`);
      if (uniqConsole.length > 30) md.push(`- … and ${uniqConsole.length - 30} more (see JSON report)`);
      md.push("");
    }
    const uniqNet = [...new Set(netFails)];
    if (uniqNet.length) {
      md.push("## 🌐 Network issues (4xx/5xx/failed)");
      md.push("");
      for (const e of uniqNet.slice(0, 20)) md.push(`- ${e}`);
      if (uniqNet.length > 20) md.push(`- … and ${uniqNet.length - 20} more (see JSON report)`);
      md.push("");
    }
    if (dialogs.length) {
      md.push("## 💬 Dialogs (auto-cancelled by sweep)");
      md.push("");
      for (const d of dialogs) md.push(`- ${d.type}: ${d.message}`);
      md.push("");
    }
    if (shots.length) {
      md.push("## 📸 Screenshots");
      md.push("");
      for (const s of shots) md.push(`- \`${s}\``);
      md.push("");
    }
    if (notes.length) {
      md.push("## 📝 Notes");
      md.push("");
      for (const n of notes) md.push(`- ${n}`);
      md.push("");
    }
    fs.writeFileSync(path.join(REPORT_DIR, `sweep_${TODAY}.md`), md.join("\n"));
    console.log(`\nReport written: ${path.join(REPORT_DIR, `sweep_${TODAY}.md`)}`);
  } catch (e) {
    console.error("[report] failed to write reports:", e);
  }
}

// ---------------------------------------------------------------- main
async function main() {
  console.log(`Sweep start — ${APP_URL} @ ${VIEW_W}×${VIEW_H} (Node ${process.version})`);

  // Preflight: is the local server up?
  try {
    const r = await fetch(APP_URL);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
  } catch (e) {
    console.error(`Preflight failed: local server not reachable at ${APP_URL} (${e.message}).`);
    console.error("Start it first:  cd " + ROOT + " ; python -m http.server 8000");
    process.exit(2);
  }

  const port = await findFreePort(PORT_PREF);
  fs.mkdirSync(USER_DATA_DIR, { recursive: true });
  fs.mkdirSync(SHOT_DIR, { recursive: true });

  edgeProc = launchEdge(port);
  console.log(`Edge headless launched (pid ${edgeProc.pid}, debug port ${port})`);

  await waitForDevTools(port);
  const target = await getPageTarget(port);
  const ws = await connectWS(target.webSocketDebuggerUrl);
  cdp = new CDP(ws);
  wireEvents(cdp);

  await cdp.send("Runtime.enable");
  await cdp.send("Log.enable");
  await cdp.send("Page.enable");
  await cdp.send("Network.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: VIEW_W, height: VIEW_H, deviceScaleFactor: 1, mobile: true });

  await cdp.send("Page.navigate", { url: APP_URL });
  const readyMs = await waitForAppReady();
  console.log(`App ready after ${readyMs} ms`);

  // Verify the REAL page viewport (the about:blank page reports the 980px
  // mobile default — checking there would be a false alarm).
  const innerW = await evalJs("window.innerWidth");
  if (innerW !== VIEW_W) notes.push(`Viewport warning: window.innerWidth=${innerW} (expected ${VIEW_W})`);

  await phaseStand();
  await phaseModals();
  await phaseSearch();
  await phaseNav();
  await phaseFinal();

  notes.push("gameModal: backdrop-click close intentionally NOT supported (app.js:3389 list) — ✖️ button only.");
  notes.push("By design: any pointerdown outside an open filter dock collapses it (app.js:3396) — sweep reopens docks before re-entering modals.");
  notes.push("Headless clipboard: export may gracefully fail (⚠️ toast) — acceptable, not an app bug.");
  notes.push("Audio/recording use fake media streams; WebGL rendering not covered in Phase 1.");

  writeReports();
  cleanup();

  const summary = buildSummary();
  console.log(`\nSummary: ${summary.pass} pass / ${summary.fail} fail / ${summary.pageErrors} exceptions / ${summary.consoleErrors} console errors / ${summary.netFails} network issues`);
  process.exit(summary.fail > 0 || summary.pageErrors > 0 ? 1 : 0);
}

// Watchdog: never hang forever (partial report still gets written).
const watchdog = setTimeout(() => {
  console.error("\n[watchdog] Sweep exceeded 300 s — writing partial report and exiting.");
  writeReports();
  cleanup();
  process.exit(3);
}, 300000);
watchdog.unref();

process.on("uncaughtException", (e) => {
  console.error("[fatal]", e);
  writeReports();
  cleanup();
  process.exit(3);
});
process.on("unhandledRejection", (e) => {
  console.error("[fatal]", e);
  writeReports();
  cleanup();
  process.exit(3);
});

main().catch((e) => {
  console.error("[fatal]", e);
  writeReports();
  cleanup();
  process.exit(2);
});