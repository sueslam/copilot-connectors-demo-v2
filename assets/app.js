import { TITLE, FACTS_CHECKED, TOTAL_SECS, DOCS, ALLOWLIST, STEPS, WALK, PROMPTS, QA_CATS, QA, PREFLIGHT, CHEAT, CONN_CATS, CONNECTORS, connectorUrl, SOURCES } from "./data.mjs";
import { ic, esc, md, RM } from "./util.js";
import { mockStage } from "./mock.js";
import { STATIC, readProgress, writeProgress, readShots, storeShot, removeShot } from "./storage.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const side = $("#side"), main = $("#main"), view = $("#view"), shell = $("#shell"), toastEl = $("#toast");
const INSTANCE = new URLSearchParams(location.search).get("instance") || "";
const LETTERS = "ABCDEFGH";
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const JSON_HDR = { "Content-Type": "application/json", "X-Demo": "1" };

// ---------- error reporting ----------
const report = (message) => STATIC
  ? console.error(String(message))
  : fetch("api/log", { method: "POST", headers: JSON_HDR, body: JSON.stringify({ message: String(message).slice(0, 600) }) }).catch(() => {});
addEventListener("error", (e) => report(`${e.message} @ ${e.filename}:${e.lineno}`));
addEventListener("unhandledrejection", (e) => report(`unhandled: ${e.reason?.stack || e.reason}`));

// ---------- state (browser storage on Pages; extension API in the app) ----------
const EMPTY = () => ({ version: 1, prefs: {}, quiz: {}, check: {}, done: {}, updatedAt: null });
let P = EMPTY();
let SHOTS = {};
let saveTimer = 0, savePending = false;
async function loadState() {
  if (STATIC) {
    try { P = { ...EMPTY(), ...(readProgress() || {}) }; }
    catch (e) { report(`loadState: ${e.message}`); toast("Saved progress couldn't be read. Browser storage may be unavailable.", "alert"); }
    try { SHOTS = await readShots(); }
    catch (e) { report(`readShots: ${e.message}`); toast("Screenshot storage is unavailable in this browser.", "alert"); }
    P.prefs ||= {};
    return;
  }
  try {
    const r = await fetch("api/state", { cache: "no-store" });
    const j = await r.json();
    P = { ...EMPTY(), ...j.state };
    SHOTS = j.shots || {};
  } catch (e) { report(`loadState: ${e.message}`); }
  P.prefs ||= {};
}
const post = (keepalive = false) => {
  savePending = false;
  if (STATIC) {
    P.timer = { base: T.base, running: T.running, startedAt: T.startedAt };
    try { writeProgress(P); }
    catch (e) { report(`save: ${e.message}`); toast("Progress couldn't be saved. Check browser storage settings.", "alert"); }
    return;
  }
  return fetch("api/state", { method: "POST", keepalive, headers: JSON_HDR, body: JSON.stringify(P) }).catch(() => {});
};
function save() {
  P.updatedAt = new Date().toISOString();
  savePending = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(post, 250);
}
addEventListener("pagehide", () => { if (savePending) { clearTimeout(saveTimer); post(true); } });

// ---------- theme ----------
function hostDark() {
  const a = document.documentElement.getAttribute("data-color-mode") || document.body?.getAttribute("data-color-mode");
  if (a === "dark") return true;
  if (a === "light") return false;
  const tone = document.documentElement.getAttribute("data-theme-tone");
  if (tone === "dark" || tone === "light") return tone === "dark";
  return matchMedia("(prefers-color-scheme: dark)").matches;
}
function applyTheme() {
  const t = P.prefs.theme || "light";
  const dark = t === "dark" || (t === "auto" && hostDark());
  document.documentElement.classList.toggle("dark", dark);
  const btn = $("#themeBtn");
  if (btn) { btn.innerHTML = ic(dark ? "sun" : "moon"); btn.title = dark ? "Switch to light mode" : "Switch to dark mode"; }
}
new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-color-mode", "data-theme-tone"] });
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyTheme);

// ---------- feedback ----------
let toastTimer = 0;
function toast(msg, icon = "check-circle-fill") {
  toastEl.innerHTML = `${ic(icon)}<span>${esc(msg)}</span>`;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}
function confetti(n = 90) {
  if (RM()) return;
  const colors = ["#2da160", "#57c785", "#a7e3be", "#1f7a4a", "#f4c15b", "#6fc3b2"];
  const box = document.createElement("div");
  box.className = "confetti";
  box.innerHTML = Array.from({ length: n }, () => `<i style="left:${Math.random() * 100}%;background:${colors[(Math.random() * colors.length) | 0]};--x:${(Math.random() * 2 - 1) * 180}px;--r:${360 + Math.random() * 720}deg;--d:${1.4 + Math.random() * 1.6}s;animation-delay:${Math.random() * 0.4}s"></i>`).join("");
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3800);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch {}
  ta.remove();
  if (!ok && STATIC) {
    const box = document.createElement("div");
    box.className = "modal-scrim";
    box.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="copyTitle">
      <h2 id="copyTitle">Copy manually</h2>
      <p>Clipboard access is unavailable. Select the text below and use your browser's Copy command.</p>
      <textarea readonly aria-label="Text to copy" style="width:100%;height:180px;margin-top:12px;font:inherit"></textarea>
      <div class="modal-actions"><button class="btn" type="button">Close</button></div>
    </div>`;
    const prev = document.activeElement;
    const close = () => { box.remove(); document.removeEventListener("keydown", onKey, true); prev?.focus?.(); };
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      if (e.key === "Tab") {
        e.preventDefault();
        ($("textarea", box) === document.activeElement ? $("button", box) : $("textarea", box)).focus();
      }
    };
    $("button", box).onclick = close;
    box.onclick = (e) => { if (e.target === box) close(); };
    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(box);
    const input = $("textarea", box);
    input.value = text;
    input.focus();
    input.select();
  }
  return ok;
}

// ---------- demo clock ----------
const T = { base: 0, startedAt: 0, running: false, id: 0 };
const elapsed = () => T.base + (T.running ? (Date.now() - T.startedAt) / 1000 : 0);
const timedIndex = (e) => { let k = 0; STEPS.forEach((s, i) => { if (e >= s.start) k = i; }); return k; };
function tick() {
  const e = elapsed();
  const card = $("#clockCard");
  if (!card) return;
  const over = e > TOTAL_SECS;
  card.classList.toggle("over", over);
  $("#clockTime").textContent = fmt(e);
  $("#clockBar").style.setProperty("--p", Math.min(1, e / TOTAL_SECS));
  $("#clockState").textContent = over ? "Over time" : T.running ? "Running" : e > 0 ? "Paused" : "Ready";
  const idx = timedIndex(e), s = STEPS[idx], left = s.start + s.secs - e;
  $("#clockNow").textContent = e === 0 && !T.running ? "Press Start when you begin." : over ? `Over by ${fmt(e - TOTAL_SECS)} — wrap up.` : `Step ${idx + 1} · ${s.short} · ${left >= 0 ? `${fmt(left)} left` : `over by ${fmt(-left)}`}`;
  $$(".nav-item[data-step]").forEach((a) => a.classList.toggle("now", (T.running || e > 0) && +a.dataset.step === idx && !over));
}
function paintClockButtons() {
  const b = $("#clockStart");
  if (b) b.innerHTML = T.running ? `${ic("hourglass")}Pause` : `${ic("play")}${elapsed() > 0 ? "Resume" : "Start"}`;
}
function timerStart() { if (T.running) return; T.running = true; T.startedAt = Date.now(); T.id = setInterval(tick, 250); tick(); paintClockButtons(); if (STATIC) save(); }
function timerPause() { if (!T.running) return; T.base = elapsed(); T.running = false; clearInterval(T.id); tick(); paintClockButtons(); if (STATIC) save(); }
function timerReset() { clearInterval(T.id); T.base = 0; T.running = false; tick(); paintClockButtons(); if (STATIC) save(); }

// ---------- sidebar ----------
const REVISE = [["qa", "Customer Q&A", "question"], ["cheatsheet", "Cheat sheet", "file-badge"], ["preflight", "Pre-flight checklist", "checklist"], ["directory", "Connector directory", "apps"]];
const doneCount = () => STEPS.filter((s) => P.done[s.id]).length;
function renderSide(route) {
  side.innerHTML = `
    <a class="brand" href="#/home" aria-label="${esc(TITLE)}: home" title="${esc(TITLE)}">
      <span class="brand-logo">
        <svg class="brand-octo" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1C5.923 1 1 5.923 1 12c0 4.867 3.149 8.979 7.521 10.436.55.096.756-.233.756-.522 0-.262-.013-1.128-.013-2.049-2.764.509-3.479-.674-3.699-1.292-.124-.317-.66-1.293-1.127-1.554-.385-.207-.936-.715-.014-.729.866-.014 1.485.797 1.691 1.128.99 1.663 2.571 1.196 3.204.907.096-.715.385-1.196.701-1.471-2.448-.275-5.005-1.224-5.005-5.432 0-1.196.426-2.186 1.128-2.956-.111-.275-.496-1.402.11-2.915 0 0 .921-.288 3.024 1.128a10.193 10.193 0 0 1 2.75-.371c.936 0 1.871.123 2.75.371 2.104-1.43 3.025-1.128 3.025-1.128.605 1.513.221 2.64.111 2.915.701.77 1.127 1.747 1.127 2.956 0 4.222-2.571 5.157-5.019 5.432.399.344.743 1.004.743 2.035 0 1.471-.014 2.654-.014 2.94 0 .289.206.632.756.522C19.851 20.979 23 16.854 23 12c0-6.077-4.922-11-11-11Z"/></svg>
        <span class="brand-word" aria-hidden="true">GitHub</span>
      </span>
    </a>
    <div class="clock-card" id="clockCard">
      <div class="clock-top"><div class="clock-time"><span id="clockTime">0:00</span> <small>/ ${fmt(TOTAL_SECS)}</small></div><span class="clock-state" id="clockState">Ready</span></div>
      <div class="bar"><i id="clockBar" style="--p:0"></i></div>
      <div class="clock-now" id="clockNow"></div>
      <div class="clock-btns"><button type="button" class="btn btn-primary btn-sm" id="clockStart"></button><button type="button" class="btn btn-sm" id="clockReset">${ic("undo")}Reset</button></div>
      <div class="clock-foot"><span>${ic("check-circle")} ${doneCount()} / ${STEPS.length} rehearsed</span><button type="button" class="link-btn" id="resetBtn">${ic("history")}Clear</button></div>
    </div>
    <nav class="side-nav">
      <a class="nav-item ${route.name === "home" ? "active" : ""}" href="#/home"><span class="nav-num">${ic("home")}</span><span class="nav-text">Welcome</span></a>
      <div class="nav-label">Run of show · 6:00</div>
      ${STEPS.map((s, i) => `<a class="nav-item ${route.name === "step" && route.i === i ? "active" : ""} ${P.done[s.id] ? "done" : ""}" href="#/s/${i + 1}" data-step="${i}">
        <span class="nav-num">${P.done[s.id] ? ic("check") : i + 1}</span>
        <span class="nav-text">${esc(s.short)}<div class="nav-mini">${fmt(s.start)}–${fmt(s.start + s.secs)} · ${s.secs}s</div></span></a>`).join("")}
      <div class="nav-label">Revise</div>
      ${REVISE.map(([id, t, icon]) => `<a class="nav-item ${route.name === id ? "active" : ""}" href="#/${id}"><span class="nav-num">${ic(icon)}</span><span class="nav-text">${t}</span></a>`).join("")}
      <div class="nav-label">Stay current</div>
      <a class="nav-item ${route.name === "sources" ? "active" : ""}" href="#/sources"><span class="nav-num">${ic("rss")}</span><span class="nav-text">Docs &amp; sources</span></a>
    </nav>
    <div class="side-foot">
      <button class="icon-btn" id="themeBtn" type="button" aria-label="Toggle theme"></button>
      <a class="icon-btn" href="${DOCS.connectors[0]}" target="_blank" rel="noopener" title="Copilot connectors docs" aria-label="GitHub docs">${ic("link-external")}</a>
      <span class="side-ver">Version 2 · Facts checked<br>${esc(FACTS_CHECKED)}</span>
    </div>`;
  $("#clockStart").onclick = () => (T.running ? timerPause() : timerStart());
  $("#clockReset").onclick = timerReset;
  $("#resetBtn").onclick = confirmReset;
  $("#themeBtn").onclick = () => {
    P.prefs.theme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    save();
    applyTheme();
  };
  applyTheme();
  paintClockButtons();
  tick();
  $(".nav-item.active", side)?.scrollIntoView({ block: "nearest" });
}

function confirmReset() {
  const prev = document.activeElement;
  const box = document.createElement("div");
  box.className = "modal-scrim";
  box.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="rsT">
    <span class="modal-ic">${ic("history")}</span>
    <h2 id="rsT" style="margin:14px 0 6px;font-size:20px">Clear rehearsal progress?</h2>
    <p style="margin:0;color:var(--text-2)">This clears rehearsed steps, quiz answers and checklists, and resets the clock. Your uploaded screenshots and theme are kept.</p>
    <div class="modal-actions"><button class="btn" type="button" data-m="cancel">Keep it</button><button class="btn btn-danger" type="button" data-m="ok">${ic("history")}Clear</button></div>
  </div>`;
  const close = () => { box.remove(); document.removeEventListener("keydown", onKey, true); prev?.focus?.(); };
  const onKey = (e) => { if (e.key === "Escape") { e.preventDefault(); close(); } };
  box.addEventListener("click", (e) => {
    if (e.target === box || e.target.closest("[data-m=cancel]")) return close();
    if (e.target.closest("[data-m=ok]")) { resetState(); close(); }
  });
  document.addEventListener("keydown", onKey, true);
  document.body.appendChild(box);
  $("[data-m=cancel]", box).focus();
}
function resetState() {
  P = { ...EMPTY(), prefs: P.prefs };
  save();
  timerReset();
  render();
  toast("Rehearsal progress cleared", "sync");
}

// ---------- hero ----------
const hero = ({ crumbs = [], icon, title, lead = "", chips = [] }) => `
  <header class="hero">
    <div class="blob b1"></div><div class="blob b2"></div>
    <div class="hero-inner">
      <div class="crumbs">${[["#/home", "Demo"], ...crumbs].map(([h, t]) => (h ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`)).join(`<span>${ic("chevron-right")}</span>`)}</div>
      <div class="hero-top">${icon ? `<div class="hero-icon">${ic(icon)}</div>` : ""}<h1>${esc(title)}</h1></div>
      ${lead ? `<p class="lead" style="margin-top:12px">${md(lead)}</p>` : ""}
      ${chips.length ? `<div class="chips">${chips.map(([i2, t, g]) => `<span class="chip ${g ? "green" : ""}">${ic(i2)}${esc(t)}</span>`).join("")}</div>` : ""}
    </div>
  </header>`;

const ATTRIB = `<div class="attrib">Facts checked ${esc(FACTS_CHECKED)} against <a href="${DOCS.connectors[0]}" target="_blank" rel="noopener">GitHub Docs</a>. Copilot connectors are in public preview and may change. The connector walkthrough is an illustration of the documented click path, not a live capture. Icons: <a href="https://primer.style/octicons" target="_blank" rel="noopener">Primer Octicons</a> (MIT). Typeface: Mona Sans (OFL).</div>`;

// ---------- pages ----------
function renderHome() {
  const sats = ["comment-discussion", "workflow", "shield-lock", "terminal", "people", "server", "cloud", "key"];
  return `
  <header class="hero home-hero">
    <div class="blob b1"></div><div class="blob b2"></div>
    <div class="hero-inner">
      <div>
        <span class="chip green">${ic("clock")}6-minute demo · ${STEPS.length} steps</span>
        <span class="chip">Version 2</span>
        <h1 style="margin-top:14px">Everything a Solutions Engineer needs to know about <span style="color:var(--g6)">Copilot Connectors</span></h1>
        <p class="lead">A timed, step-by-step demo: what connectors are, why they matter, how to connect and use them, how admins govern them — plus the customer questions to expect.</p>
        <div class="chips" style="margin-top:20px">
          <a class="btn btn-primary" href="#/s/1">${ic("play")}Start the demo</a>
          <a class="btn" href="#/qa">${ic("question")}Customer Q&amp;A</a>
          <a class="btn" href="#/cheatsheet">${ic("file-badge")}Cheat sheet</a>
        </div>
      </div>
      <div class="orbit" aria-hidden="true">
        <div class="ring-path"></div><div class="ring-path r2"></div>
        <div class="core">${ic("plug")}</div>
        ${sats.map((s, i) => `<div class="sat" style="--dur:32s;--delay:${(-(i / sats.length) * 32).toFixed(2)}s">${ic(s)}</div>`).join("")}
      </div>
    </div>
  </header>
  <div class="page page-enter">
    <div class="stats">
      <div class="stat reveal"><span class="s-ic">${ic("clock")}</span><div class="v">${fmt(TOTAL_SECS)}</div><div class="l">Demo length</div></div>
      <div class="stat reveal"><span class="s-ic">${ic("list-unordered")}</span><div class="v">${STEPS.length}</div><div class="l">Timed steps</div></div>
      <div class="stat reveal"><span class="s-ic">${ic("verified")}</span><div class="v">${CONNECTORS.length}</div><div class="l">Verified connectors</div></div>
      <div class="stat reveal"><span class="s-ic">${ic("question")}</span><div class="v">${QA.length}</div><div class="l">Customer Q&amp;As</div></div>
    </div>
    <div class="section-title"><h2>How this works</h2><span>Present, don't read</span></div>
    <div class="how">
      <div class="how-card reveal"><div class="n">${ic("clock")}</div><b>Follow the clock</b><span>Start the demo clock in the sidebar. Each step has a time box so the whole story lands in six minutes.</span></div>
      <div class="how-card reveal"><div class="n">${ic("comment-discussion")}</div><b>Say it, do it</b><span>Every step has a short talk track and a click path, plus interactive visuals and a quick check.</span></div>
      <div class="how-card reveal"><div class="n">${ic("shield-check")}</div><b>Be ready for questions</b><span>${QA.length} likely customer questions with short answers, details and a source — including what to take offline.</span></div>
    </div>
    <div class="section-title"><h2>Run of show</h2><span>${fmt(TOTAL_SECS)} total · tap any step</span></div>
    <div class="path">
      ${STEPS.map((s, i) => `<button class="mod-card reveal ${P.done[s.id] ? "complete" : ""}" data-go="#/s/${i + 1}" type="button">
        <div class="mi">${ic(P.done[s.id] ? "check" : s.icon)}</div>
        <div><div class="mt">${i + 1}. ${esc(s.title)}</div><div class="ms">${md(s.lead)}</div>
          <div class="mmeta"><span>${ic("clock")} ${fmt(s.start)}–${fmt(s.start + s.secs)}</span><span>${ic("hourglass")} ${s.secs}s</span></div></div>
        <span class="mod-badge">${s.secs}s</span>
      </button>`).join("")}
    </div>
    <div class="section-title"><h2>Before you present</h2></div>
    <div class="callout talk reveal"><div class="ci">${ic("checklist")}</div><div><div class="ct">Run the pre-flight checklist</div><div class="cbody"><p>Confirm policies, pre-connect one connector and stage a sample thread or document. Then rehearse once against the clock. <a href="#/preflight">Open the checklist →</a></p></div></div></div>
    ${ATTRIB}
  </div>`;
}

function renderStep(r) {
  const s = STEPS[r.i], n = STEPS.length, last = r.i === n - 1, done = !!P.done[s.id];
  const end = s.start + s.secs;
  return `${hero({ crumbs: [["", `Step ${r.i + 1}`]], icon: s.icon, title: s.title, lead: s.lead, chips: [["clock", `${fmt(s.start)} – ${fmt(end)} · ${s.secs}s`, true], ...s.chips] })}
  <div class="page page-enter">
    <div class="stepper" aria-label="Demo steps">${STEPS.map((x, k) => `<button type="button" class="step-dot ${k === r.i ? "current" : P.done[x.id] ? "done" : ""}" data-go="#/s/${k + 1}" title="${esc(x.title)}" aria-label="Step ${k + 1}: ${esc(x.title)}"></button>`).join("")}</div>
    <div class="lesson-kicker">Step ${r.i + 1} of ${n} · ${fmt(s.start)}–${fmt(end)}</div>
    <div class="present reveal" style="margin-top:14px">
      <section class="pr-card say"><h4>${ic("comment-discussion")}Say</h4><ul>${s.say.map((x) => `<li>${md(x)}</li>`).join("")}</ul></section>
      <section class="pr-card do"><h4>${ic("play")}Do</h4><ol>${s.doit.map((x) => `<li>${md(x)}</li>`).join("")}</ol></section>
    </div>
    <article class="prose" style="margin-top:6px">
      ${s.blocks.map((b, bi) => `<div class="block reveal">${renderBlock(b, `${s.id}/${bi}`)}</div>`).join("")}
    </article>
    ${STATIC ? `<div class="ask-box" role="note">Ask Copilot is unavailable on this static site. Copy a sample prompt into a supported Copilot client to run it.</div>` : `<form class="ask-box" id="askForm">
      <span class="ai">${ic("copilot")}</span>
      <input id="askInput" maxlength="600" placeholder="Still curious? Ask Copilot about “${esc(s.title)}”…" aria-label="Ask Copilot a question about this step">
      <button class="btn btn-sm" type="submit">${ic("arrow-right")}Ask</button>
    </form>`}
    <div class="lesson-foot">
      ${r.i > 0 ? `<a class="btn btn-ghost" href="#/s/${r.i}">${ic("arrow-left")}Previous</a>` : `<a class="btn btn-ghost" href="#/home">${ic("arrow-left")}Overview</a>`}
      <span class="spacer"></span>
      <button type="button" class="btn ${done ? "" : "btn-primary"}" id="completeBtn" data-next="${last ? "#/qa" : `#/s/${r.i + 2}`}">${ic(done ? "check-circle-fill" : "check")}${done ? (last ? "Next: customer Q&A" : "Next step") : `Mark rehearsed · ${last ? "customer Q&A" : "next step"}`}</button>
    </div>
  </div>`;
}

const checklistHtml = (id, items) => {
  const on = new Set(P.check[id] || []);
  return `<div class="checklist" data-check="${esc(id)}">${items.map((x, i) => `<button type="button" class="chk ${on.has(i) ? "on" : ""}" data-i="${i}"><span class="bx">${ic("check")}</span><span>${md(x)}</span></button>`).join("")}</div>`;
};

function renderQA() {
  return `${hero({ crumbs: [["", "Customer Q&A"]], icon: "question", title: "Customer questions & answers", lead: `${QA.length} questions you're likely to hear. Short answer first, detail underneath, always with a source. Items tagged **Take offline** are not covered by the docs — don't improvise.`, chips: [["shield-check", "Docs-backed", true], ["megaphone", "Public preview"]] })}
  <div class="page page-enter">
    <label class="search">${ic("search")}<input id="qaSearch" placeholder="Search questions — try “Slack”, “allowlist” or “Actions”" autocomplete="off"></label>
    <div class="toggles qa-filter" id="qaCats">${QA_CATS.map(([id, t], i) => `<button type="button" class="tg ${i === 0 ? "on" : ""}" data-cat="${id}">${esc(t)}</button>`).join("")}</div>
    <div class="qa-list" id="qaList"></div>
  </div>`;
}
const qaState = { cat: "all", q: "" };
function fillQA() {
  const q = qaState.q.trim().toLowerCase();
  const items = QA.filter((x) => (qaState.cat === "all" || x.c === qaState.cat) && (!q || `${x.q} ${x.short} ${x.more.join(" ")}`.toLowerCase().includes(q)));
  const label = Object.fromEntries(QA_CATS);
  $("#qaList").innerHTML = items.length
    ? items.map((x) => `<details class="qa-item"><summary><span class="q-ic">${ic("question")}</span><span class="qt">${md(x.q)}</span><span class="qa-tag ${x.c}">${esc(label[x.c])}</span><span class="chev">${ic("chevron-right")}</span></summary>
        <div class="qa-body"><p class="qa-short">${md(x.short)}</p>${x.more.length ? `<ul>${x.more.map((m) => `<li>${md(m)}</li>`).join("")}</ul>` : ""}<div class="qa-src">Source: <a href="${x.src[0]}" target="_blank" rel="noopener">${esc(x.src[1])}</a></div></div></details>`).join("")
    : `<div class="empty">No questions match “${esc(qaState.q)}”.</div>`;
}

function renderCheat() {
  return `${hero({ crumbs: [["", "Cheat sheet"]], icon: "file-badge", title: "Cheat sheet", lead: "Everything on one page for the minute before you present.", chips: [["clock", "6:00", true], ["verified", "Verified facts"]] })}
  <div class="page page-enter">
    <div class="cheat">${CHEAT.map(([icon, t, items]) => `<div class="cheat-card reveal"><h4>${ic(icon)}${esc(t)}</h4><ul>${items.map((x) => `<li>${md(x)}</li>`).join("")}</ul></div>`).join("")}</div>
    <div class="section-title"><h2>Copy-ready: allow all connectors</h2><span>managed-settings.json</span></div>
    <div class="block">${renderBlock({ t: "code", label: "allowedMcpServers — connector wildcard", x: ALLOWLIST })}</div>
    ${ATTRIB}
  </div>`;
}

function renderPreflight() {
  const on = (P.check.preflight || []).length;
  return `${hero({ crumbs: [["", "Pre-flight"]], icon: "checklist", title: "Pre-flight checklist", lead: "Five minutes now saves a bad minute live.", chips: [["check-circle", `${on} / ${PREFLIGHT.length} ready`, on === PREFLIGHT.length]] })}
  <div class="page page-enter"><div class="prose">${checklistHtml("preflight", PREFLIGHT)}
    <div class="block" style="margin-top:20px">${renderBlock({ t: "callout", k: "warn", title: "Have a fallback", x: "If sign-in or the network fails, use the walkthrough screenshots in Step 3 and the pre-run result for Step 4. Upload your own captures into the walkthrough slots ahead of time." })}</div>
  </div></div>`;
}

function renderDirectory() {
  return `${hero({ crumbs: [["", "Directory"]], icon: "apps", title: "Connector directory", lead: `${CONNECTORS.length} GitHub-verified connectors at last check (${FACTS_CHECKED}). Click one to copy its MCP URL for an allowlist. Category groupings are ours, not GitHub's.`, chips: [["verified", `${CONNECTORS.length} connectors`, true], ["link-external", "From GitHub Docs"]] })}
  <div class="page page-enter">
    <label class="search">${ic("search")}<input id="dirSearch" placeholder="Search connectors — try “Sentry” or “Azure”" autocomplete="off"></label>
    <div id="dirList"></div>
    <p style="color:var(--muted);font-size:13px;margin-top:16px">Authoritative list: <a href="${DOCS.supported[0]}" target="_blank" rel="noopener">${esc(DOCS.supported[1])}</a>. URL pattern: <code>https://api.github.com/copilot-connectors/api/v1/connectors/&lt;id&gt;/mcp</code></p>
  </div>`;
}
function fillDirectory(qs = "") {
  const q = qs.trim().toLowerCase();
  const out = CONN_CATS.map((c, ci) => {
    const items = CONNECTORS.filter((x) => x[2] === ci && (!q || x[0].toLowerCase().includes(q)));
    return items.length ? `<div class="dir-cat">${esc(c)} · ${items.length}</div><div class="dir-grid">${items.map((x) => `<button type="button" class="dir-item" data-url="${esc(connectorUrl(x[1]))}" title="Copy MCP URL"><span class="dot"></span>${esc(x[0])}<span class="cp">${ic("copy")}</span></button>`).join("")}</div>` : "";
  }).join("");
  $("#dirList").innerHTML = out || `<div class="empty">No connectors match “${esc(qs)}”.</div>`;
}

function renderSources() {
  return `${hero({ crumbs: [["", "Docs & sources"]], icon: "rss", title: "Docs & sources", lead: `Product facts are grounded in public GitHub Docs, checked **${FACTS_CHECKED}**. Demo scenarios and sample results are illustrative. Connectors are in public preview, so re-check before each session.`, chips: [["rss", "Stay current", true]] })}
  <div class="page page-enter">
    <div class="gloss">${SOURCES.map(([d, why]) => `<div class="gloss-item"><b>${esc(d[1])}</b><p>${esc(why)}</p><a href="${d[0]}" target="_blank" rel="noopener">${ic("link-external")} ${esc(d[0].replace("https://", ""))}</a></div>`).join("")}</div>
    <div class="section-title"><h2>Re-check before each session</h2></div>
    <div class="block">${checklistHtml("recheck", ["Are connectors still **public preview**?", "Has the **supported connector** list changed?", "Are the **policy names** and allowlist syntax unchanged?", "Do the **surfaces** (app, CLI, VS Code, cloud) and limits (e.g. GitHub Actions) still match?"])}</div>
    ${ATTRIB}
  </div>`;
}

const PAGES = { home: renderHome, step: renderStep, qa: renderQA, cheatsheet: renderCheat, preflight: renderPreflight, directory: renderDirectory, sources: renderSources };

// ---------- blocks ----------
const CALLOUT_ICONS = { tip: "light-bulb", analogy: "heart", warn: "alert", talk: "comment-discussion", ask: "question", new: "sparkle-fill" };
const cell = (c) => (c === "✓" ? `<span class="yes">✓</span>` : c === "—" || c === "-" ? `<span class="no">—</span>` : md(c));
function highlight(src) {
  return esc(src).replace(/(&quot;[^&]*?&quot;)(\s*:)/g, '<span class="k">$1</span>$2').replace(/:\s*(&quot;[^&]*?&quot;)/g, (m, s) => m.replace(s, `<span class="s">${s}</span>`)).replace(/^(\s*)(&quot;[^&]*?&quot;)(,?)$/gm, '$1<span class="s">$2</span>$3');
}
function renderBlock(b, key = "") {
  switch (b.t) {
    case "p": return `<p>${md(b.x)}</p>`;
    case "keys": return `<div class="keypoints"><h4>${ic("goal")}Key takeaways</h4><ul>${b.items.map((x) => `<li>${ic("check-circle-fill")}<span>${md(x)}</span></li>`).join("")}</ul></div>`;
    case "terms": return `<div class="terms">${b.items.map(([t, d]) => `<div class="term"><b>${md(t)}</b><span>${md(d)}</span></div>`).join("")}</div>`;
    case "table": return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${b.head.map((h) => `<th>${md(h)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${cell(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    case "diagram": return `<div class="diagram"><div class="diagram-head"><span class="dh-icon">${ic("zap")}</span><b>${esc(b.title)}</b><span class="hint">${ic("sparkle-fill")}${esc(b.hint || "Interactive")}</span></div><div class="diagram-body" data-dg="${esc(b.id)}"></div></div>`;
    case "walkthrough": return `<div class="diagram"><div class="diagram-head"><span class="dh-icon">${ic("sign-in")}</span><b>Connect a service — step by step</b><span class="hint">${ic("sparkle-fill")}Click through, or add your own screenshots</span></div><div class="diagram-body">${wkHtml()}</div></div>`;
    case "prompts": return `<div class="diagram"><div class="diagram-head"><span class="dh-icon">${ic("copilot")}</span><b>Live prompt player</b><span class="hint">${ic("sparkle-fill")}Pick one · ~90 seconds</span></div><div class="diagram-body"><div class="seg" id="ppTabs">${PROMPTS.map((p, i) => `<button type="button" class="${i === PR.i ? "on" : ""}" data-pp="${i}">${esc(p.tab)}</button>`).join("")}</div><div id="ppBody" style="margin-top:14px"></div></div></div>`;
    case "quiz": {
      const solved = P.quiz[key] === true;
      return `<div class="quiz" data-quiz="${esc(key)}" data-a="${b.a}" data-why="${esc(b.why)}">
        <div class="quiz-head">${ic("question")}Quick check${solved ? `<span class="mod-badge" style="margin-left:auto">${ic("check")}Answered</span>` : ""}</div>
        <div class="quiz-q">${md(b.q)}</div>
        <div class="quiz-opts">${b.opts.map((o, i) => `<button type="button" class="opt ${solved && i === b.a ? "correct" : ""}" data-i="${i}" ${solved ? "disabled" : ""}><span class="letter">${LETTERS[i]}</span><span>${md(o)}</span></button>`).join("")}</div>
        <div class="quiz-why-slot">${solved ? `<div class="quiz-why"><b>Why:</b> ${md(b.why)}</div>` : ""}</div>
      </div>`;
    }
    case "checklist": return `${b.title ? `<h3 style="margin:0 0 10px;font-size:17px">${esc(b.title)}</h3>` : ""}${checklistHtml(b.id, b.items)}`;
    case "code": return `<div class="codeblock"><div class="cb-head">${ic("file-code")}<span>${esc(b.label || "Example")}</span><button type="button" class="cb-copy">${ic("copy")}Copy</button></div><pre><code>${highlight(b.x)}</code></pre></div>`;
    case "callout": {
      const body = Array.isArray(b.x) ? `<ul>${b.x.map((x) => `<li>${md(x)}</li>`).join("")}</ul>` : `<p>${md(b.x)}</p>`;
      return `<div class="callout ${esc(b.k)}"><div class="ci">${ic(CALLOUT_ICONS[b.k] || "info")}</div><div><div class="ct">${esc(b.title)}</div><div class="cbody">${body}</div></div></div>`;
    }
    default: return "";
  }
}

// ---------- diagrams ----------
const ARCH = {
  surfaces: { icon: "terminal", title: "Where you use Copilot", points: ["**GitHub Copilot app** — Customize tab", "**Copilot CLI** — `/mcp` → Connectors view", "**Visual Studio Code** — Customizations in the Agents window", "**Copilot in the cloud** — github.com/copilot/customize", "Works locally and in cloud sandbox sessions — **not yet** in GitHub Actions sessions"] },
  connector: { icon: "verified", title: "The connector", points: ["A **GitHub-verified MCP server**", "GitHub handles **configuration and authentication**", "Connect once, reuse across supported surfaces", "Admins allow or block it by **URL** in policy"] },
  services: { icon: "plug", title: "Your team's services", points: ["Slack, Work IQ, Atlassian Rovo, Sentry, Grafana Cloud …", `${CONNECTORS.length} verified services at last check`, "Copilot uses their tools when relevant to your request"] },
};
const AUD = {
  dev: { label: "Developers", icon: "person", pain: "Copy-pasting specs, thread links and incident data into prompts. Constant context switching.", gain: "Ask once. Copilot uses the connected service's tools when relevant, then works on your code.", ex: "“Find requirements in Teams and SharePoint with Work IQ, then suggest the code changes and tests needed to implement them.”" },
  team: { label: "Teams", icon: "people", pain: "Decisions live in Slack and tickets, but the coding session can't see them. Everyone wires up tools differently.", gain: "Shared services like Slack, Atlassian Rovo and Sentry in the same workflow — connect once, reuse across the app, CLI, VS Code and cloud.", ex: "“Find and summarize the Slack thread where your team agreed on an API design before changing the implementation.”" },
  co: { label: "Companies", icon: "organization", pain: "Ad-hoc MCP servers, scattered credentials and no central say in what AI tools can reach.", gain: "GitHub-verified servers with managed setup and sign-in; admins govern with MCP policy, URL allowlists and denylists.", ex: "“To allow all connectors, including future ones, add one wildcard serverUrl entry to your allowlist.”" },
};
const RECAP = {
  connect: { icon: "sign-in", title: "1 · Connect (once)", text: "**Customize → MCP → GitHub verified → Connect**, then sign in and approve access. GitHub handles the MCP setup and authentication." },
  retrieve: { icon: "search", title: "2 · Retrieve (in context)", text: "Copilot uses the connected service's tools **when relevant** — find the Slack thread, read requirements from Teams and SharePoint, or query logs and metrics in Grafana Cloud." },
  act: { icon: "rocket", title: "3 · Act (in your repo)", text: "Copilot turns that context into a plan, code changes and tests — and **you review** the result like any other change." },
};
function initDiagram(el) {
  const id = el.dataset.dg;
  if (id === "arch") {
    el.innerHTML = `<div class="a3">
      <button type="button" class="a3-col sel" data-k="surfaces"><h6>${ic("terminal")}Copilot surfaces</h6>${["App", "CLI", "VS Code", "Cloud"].map((x) => `<span class="node small">${x}</span>`).join("")}</button>
      <div class="a3-mid">${ic("arrow-right")}</div>
      <button type="button" class="a3-col core" data-k="connector"><h6>${ic("verified")}Connector</h6><div class="a3-big">GitHub-verified MCP server</div><small>GitHub manages config + sign-in</small></button>
      <div class="a3-mid">${ic("arrow-right")}</div>
      <button type="button" class="a3-col" data-k="services"><h6>${ic("plug")}Your services</h6>${["Slack", "Work IQ", "Atlassian Rovo", "Sentry", "Grafana Cloud"].map((x) => `<span class="node small">${x}</span>`).join("")}<span class="node small">+${CONNECTORS.length - 5} more</span></button>
    </div><div class="dg-panel" id="archPanel"></div>`;
    const show = (k) => {
      $$(".a3-col", el).forEach((c) => c.classList.toggle("sel", c.dataset.k === k));
      const a = ARCH[k], p = $("#archPanel", el);
      p.innerHTML = `<b class="t">${ic(a.icon)}${esc(a.title)}</b><ul>${a.points.map((x) => `<li>${md(x)}</li>`).join("")}</ul>`;
      p.classList.remove("flash"); void p.offsetWidth; p.classList.add("flash");
    };
    el.onclick = (e) => { const c = e.target.closest(".a3-col"); if (c) show(c.dataset.k); };
    show("surfaces");
  } else if (id === "audience") {
    el.innerHTML = `<div class="seg" id="audSeg">${Object.entries(AUD).map(([k, a], i) => `<button type="button" class="${i === 0 ? "on" : ""}" data-k="${k}">${esc(a.label)}</button>`).join("")}</div><div id="audBody" style="margin-top:14px"></div>`;
    const show = (k) => {
      $$("#audSeg button", el).forEach((b) => b.classList.toggle("on", b.dataset.k === k));
      const a = AUD[k];
      $("#audBody", el).innerHTML = `<div class="how">
        <div class="how-card"><div class="n" style="background:var(--rose-bg);color:var(--rose)">${ic("alert")}</div><b>Pain today</b><span>${md(a.pain)}</span></div>
        <div class="how-card"><div class="n">${ic("check-circle")}</div><b>With connectors</b><span>${md(a.gain)}</span></div>
        <div class="how-card"><div class="n" style="background:var(--sky-bg);color:var(--sky)">${ic("book")}</div><b>From the docs</b><span>${md(a.ex)}</span></div></div>`;
    };
    el.onclick = (e) => { const b = e.target.closest("#audSeg button"); if (b) show(b.dataset.k); };
    show("dev");
  } else if (id === "recap") {
    el.innerHTML = `<div class="tier dg-flow">${Object.entries(RECAP).map(([k, r], i) => `${i ? `<span class="dg-arrow">${ic("arrow-right")}</span>` : ""}<button type="button" class="node ${i === 0 ? "sel" : ""}" data-k="${k}">${ic(r.icon)}${esc(r.title)}</button>`).join("")}</div><div class="dg-panel" id="recapPanel" style="margin-top:14px"></div>`;
    const show = (k) => {
      $$(".node", el).forEach((n) => n.classList.toggle("sel", n.dataset.k === k));
      const r = RECAP[k], p = $("#recapPanel", el);
      p.innerHTML = `<b class="t">${ic(r.icon)}${esc(r.title)}</b><p style="margin:4px 0 0">${md(r.text)}</p>`;
      p.classList.remove("flash"); void p.offsetWidth; p.classList.add("flash");
    };
    el.onclick = (e) => { const n = e.target.closest(".node"); if (n) show(n.dataset.k); };
    show("connect");
  }
}

// ---------- walkthrough ----------
let WK = 0;
function wkHtml() {
  return `<div class="wk"><div class="wk-steps" id="wkSteps"></div><div id="wkStage"></div></div>`;
}
function wkPaint() {
  const steps = $("#wkSteps"), stage = $("#wkStage");
  if (!steps || !stage) return;
  steps.innerHTML = WALK.map((w, i) => `<button type="button" class="wk-step ${i === WK ? "on" : ""}" data-wk="${i}"><span class="n">${i + 1}</span><span>${esc(w.title)}</span>${SHOTS[w.id] ? `<span class="cam" title="Your screenshot added">${ic("check-circle-fill")}</span>` : ""}</button>`).join("");
  const w = WALK[WK], mine = SHOTS[w.id];
  stage.innerHTML = `<figure class="shot">
      <div class="shot-bar"><i></i><i></i><i></i><span class="url">GitHub Copilot app · Customize</span></div>
      <div class="wk-say"><span class="n">${WK + 1}</span><span>${md(w.say)}</span></div>
      ${mine
        ? `<div class="shot-img user-shot" role="button" tabindex="0" aria-label="Enlarge screenshot"><span class="tag">Your screenshot</span><img src="${STATIC ? esc(mine.url) : `shots/${esc(w.id)}?v=${mine.v}`}" alt="Your screenshot: ${esc(w.title)}"><span class="zoom">${ic("search")}Click to zoom</span></div>`
        : `<div class="mock-wrap">${mockStage(w.id)}</div>`}
      <figcaption><span>${mine ? "Your own capture of this step." : `Step ${WK + 1} of ${WALK.length}: ${esc(w.title)}`}</span><span class="src ${mine ? "" : "illus"}">${mine ? "" : `${ic("alert")} Illustrative, not a live capture · `}Source: <a href="${w.doc[0]}" target="_blank" rel="noopener">GitHub Docs</a></span></figcaption>
    </figure>
    <div class="wk-tools">
      <button type="button" class="btn btn-sm" data-wk-nav="-1" ${WK === 0 ? "disabled" : ""}>${ic("arrow-left")}Previous</button>
      <button type="button" class="btn btn-primary btn-sm" data-wk-nav="1" ${WK === WALK.length - 1 ? "disabled" : ""}>Next click${ic("arrow-right")}</button>
      <span class="spacer"></span>
      <label class="btn btn-sm" for="wkFile">${ic("upload")}${mine ? "Replace screenshot" : "Use my screenshot"}</label><input id="wkFile" type="file" accept="image/png,image/jpeg,image/webp" hidden>
      ${mine ? `<button type="button" class="btn btn-ghost btn-sm" id="wkDel">${ic("undo")}Back to walkthrough</button>` : ""}
    </div>
    <div class="wk-hint" style="margin-top:8px">${ic("info")}Capture this step in your Copilot app, then paste it here (Ctrl+V) or choose a file. ${STATIC ? "Screenshots stay in this browser and never leave your device. Use public, non-sensitive captures only." : "Saved locally with this session."}</div>`;
}
async function uploadShot(id, file) {
  if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) return toast("Use a PNG, JPEG or WebP image", "alert");
  if (file.size > 8 * 1024 * 1024) return toast("That image is larger than 8 MB", "alert");
  try {
    if (STATIC) {
      const shot = await storeShot(id, file);
      if (SHOTS[id]) URL.revokeObjectURL(SHOTS[id].url);
      SHOTS[id] = shot;
      wkPaint();
      toast("Screenshot saved in this browser only");
      return;
    }
    const r = await fetch(`api/shot/${id}`, { method: "POST", headers: { "Content-Type": file.type, "X-Demo": "1" }, body: file });
    if (!r.ok) throw new Error(r.status);
    SHOTS[id] = (await r.json()).shot;
    wkPaint();
    toast("Screenshot saved for this step");
  } catch (e) { toast("Couldn't save the screenshot", "alert"); report(`uploadShot: ${e.message}`); }
}
async function deleteShot(id) {
  try {
    if (STATIC) { await removeShot(id); if (SHOTS[id]) URL.revokeObjectURL(SHOTS[id].url); }
    else {
      const r = await fetch(`api/shot/${id}`, { method: "DELETE", headers: JSON_HDR });
      if (!r.ok) throw new Error(r.status);
    }
    delete SHOTS[id];
    wkPaint();
  } catch (e) { toast("Couldn't remove the screenshot", "alert"); report(`deleteShot: ${e.message}`); }
}
document.addEventListener("paste", (e) => {
  if (!$("#wkStage") || /^(input|textarea)$/i.test(e.target?.tagName || "")) return;
  const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
  if (item) { e.preventDefault(); uploadShot(WALK[WK].id, item.getAsFile()); }
});

// ---------- prompt player ----------
const PR = { i: 0, s: 0 };
function ppPaint() {
  const body = $("#ppBody");
  if (!body) return;
  $$("#ppTabs button").forEach((b) => b.classList.toggle("on", +b.dataset.pp === PR.i));
  const p = PROMPTS[PR.i];
  const next = ["Play sample tool calls", "Show sample result", "Replay"][PR.s];
  body.innerHTML = `<div class="pp-meta"><span class="chip green">${ic("plug")}Needs the ${esc(p.service)} connector</span><span class="chip">${ic("people")}${esc(p.audience)}</span></div>
    <div class="pp-chat" style="margin-top:12px">
      <div class="pp-user">${esc(p.prompt)}</div>
      ${PR.s >= 1 ? `<div class="pp-tools"><span class="lbl">Copilot used</span>${p.tools.map(([a, b]) => `<span class="pp-tool">${ic("plug")}<b>${esc(a)}</b> · ${esc(b)}</span>`).join("")}</div>` : ""}
      ${PR.s >= 2 ? `<div class="pp-answer"><ul>${p.answer.map((x) => `<li>${md(x)}</li>`).join("")}</ul><div class="illus">Illustrative: tool names and output are sample data. Your live result will differ.</div></div>` : ""}
    </div>
    <div class="wk-tools">
      <button type="button" class="btn btn-sm" id="ppBack" ${PR.s === 0 ? "disabled" : ""}>${ic("arrow-left")}Back</button>
      <button type="button" class="btn btn-primary btn-sm" id="ppNext">${ic(PR.s === 2 ? "sync" : "play")}${next}</button>
      <span class="spacer"></span>
      <button type="button" class="btn btn-sm" id="ppCopy">${ic("copy")}Copy prompt</button>
    </div>
    <div class="pp-doc">This player uses illustrative tools and sample results; it does not call Copilot or connect a service. ${md(p.docs)}</div>`;
}

// ---------- interactions ----------
let ROUTE = null;
function enhance() {
  $$(".reveal", view).forEach((el, i) => setTimeout(() => el.classList.add("in"), RM() ? 0 : Math.min(i * 40, 300)));
  $$("[data-dg]", view).forEach(initDiagram);
  if ($("#wkStage")) wkPaint();
  if ($("#ppBody")) ppPaint();
  if (ROUTE.name === "qa") fillQA();
  if (ROUTE.name === "directory") fillDirectory();
  if (ROUTE.name === "step" && !STATIC) {
    const f = $("#askForm");
    f.onsubmit = async (e) => {
      e.preventDefault();
      const v = $("#askInput").value.trim();
      if (!v) return;
      const s = STEPS[ROUTE.i];
      try {
        const r = await fetch("api/ask", { method: "POST", headers: JSON_HDR, body: JSON.stringify({ prompt: `About the Copilot connectors demo, step "${s.title}": ${v}` }) });
        if (!r.ok) throw new Error(r.status);
        $("#askInput").value = "";
        toast("Sent to Copilot — check the chat", "copilot");
      } catch { toast("Couldn't reach Copilot", "alert"); }
    };
  }
}

view.addEventListener("click", async (e) => {
  const go = e.target.closest("[data-go]");
  if (go) { location.hash = go.dataset.go; return; }
  const opt = e.target.closest(".opt");
  if (opt && !opt.disabled) {
    const q = opt.closest(".quiz"), ok = +opt.dataset.i === +q.dataset.a;
    if (ok) {
      $$(".opt", q).forEach((o) => { o.disabled = true; o.classList.toggle("correct", +o.dataset.i === +q.dataset.a); });
      const why = document.createElement("div");
      why.className = "quiz-why";
      why.innerHTML = `<b>Why:</b> ${md(q.dataset.why)}`;
      $(".quiz-why-slot", q).replaceChildren(why);
      P.quiz[q.dataset.quiz] = true;
      save();
      toast("Correct — nicely done");
    } else { opt.disabled = true; opt.classList.add("wrong"); }
    return;
  }
  const chk = e.target.closest(".chk");
  if (chk) {
    const box = chk.closest("[data-check]"), id = box.dataset.check, i = +chk.dataset.i;
    const on = new Set(P.check[id] || []);
    on.has(i) ? on.delete(i) : on.add(i);
    P.check[id] = [...on];
    chk.classList.toggle("on");
    save();
    if (ROUTE.name === "preflight") render(true);
    return;
  }
  const cp = e.target.closest(".cb-copy");
  if (cp) { toast((await copyText($("code", cp.closest(".codeblock")).textContent)) ? "Copied to clipboard" : "Copy failed", "copy"); return; }
  const dir = e.target.closest(".dir-item");
  if (dir) { toast((await copyText(dir.dataset.url)) ? "MCP URL copied" : "Copy failed", "copy"); return; }
  const tg = e.target.closest("#qaCats .tg");
  if (tg) { qaState.cat = tg.dataset.cat; $$("#qaCats .tg").forEach((b) => b.classList.toggle("on", b === tg)); fillQA(); return; }
  const wk = e.target.closest("[data-wk]");
  if (wk) { WK = +wk.dataset.wk; wkPaint(); return; }
  const nav = e.target.closest("[data-wk-nav]");
  if (nav) { WK = Math.max(0, Math.min(WALK.length - 1, WK + +nav.dataset.wkNav)); wkPaint(); return; }
  if (e.target.closest("#wkDel")) { deleteShot(WALK[WK].id); return; }
  const pp = e.target.closest("[data-pp]");
  if (pp) { PR.i = +pp.dataset.pp; PR.s = 0; ppPaint(); return; }
  if (e.target.closest("#ppNext")) { PR.s = PR.s === 2 ? 0 : PR.s + 1; ppPaint(); return; }
  if (e.target.closest("#ppBack")) { PR.s = Math.max(0, PR.s - 1); ppPaint(); return; }
  if (e.target.closest("#ppCopy")) { toast((await copyText(PROMPTS[PR.i].prompt)) ? "Prompt copied" : "Copy failed", "copy"); return; }
  const shotImg = e.target.closest(".shot-img");
  if (shotImg && $("img", shotImg)) { lightbox($("img", shotImg)); return; }
  const done = e.target.closest("#completeBtn");
  if (done) {
    const s = STEPS[ROUTE.i];
    if (!P.done[s.id]) {
      P.done[s.id] = true;
      save();
      if (STEPS.every((x) => P.done[x.id])) { confetti(160); toast("All six steps rehearsed 🎉", "trophy"); } else toast("Step rehearsed");
    }
    location.hash = done.dataset.next;
  }
});
view.addEventListener("input", (e) => {
  if (e.target.id === "qaSearch") { qaState.q = e.target.value; fillQA(); }
  if (e.target.id === "dirSearch") fillDirectory(e.target.value);
});
view.addEventListener("change", (e) => {
  if (e.target.id === "wkFile") { uploadShot(WALK[WK].id, e.target.files?.[0]); e.target.value = ""; }
});
function lightbox(img) {
  const lb = document.createElement("div");
  lb.className = "lightbox";
  lb.innerHTML = `<img src="${esc(img.src)}" alt="${esc(img.alt)}">`;
  const close = () => { lb.remove(); document.removeEventListener("keydown", onKey, true); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  lb.onclick = close;
  document.addEventListener("keydown", onKey, true);
  document.body.appendChild(lb);
}

addEventListener("keydown", (e) => {
  if (/^(input|textarea|select)$/i.test(e.target?.tagName || "") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "ArrowRight" && ROUTE?.name === "step" && ROUTE.i < STEPS.length - 1) location.hash = `#/s/${ROUTE.i + 2}`;
  else if (e.key === "ArrowLeft" && ROUTE?.name === "step" && ROUTE.i > 0) location.hash = `#/s/${ROUTE.i}`;
  else if (e.key.toLowerCase() === "t") (T.running ? timerPause : timerStart)();
});

// ---------- router ----------
function parseRoute() {
  const h = location.hash || "#/home";
  const m = h.match(/^#\/s\/(\d+)$/);
  if (m && STEPS[+m[1] - 1]) return { name: "step", i: +m[1] - 1 };
  const n = h.replace(/^#\//, "");
  return PAGES[n] && n !== "step" ? { name: n } : { name: "home" };
}
function render(keepScroll = false) {
  const top = main.scrollTop;
  ROUTE = parseRoute();
  renderSide(ROUTE);
  view.innerHTML = PAGES[ROUTE.name](ROUTE);
  document.title = ROUTE.name === "step" ? `${STEPS[ROUTE.i].title} · ${TITLE}` : TITLE;
  main.scrollTo({ top: keepScroll === true ? top : 0 });
  enhance();
}

// ---------- live events from the extension ----------
function connectEvents() {
  if (STATIC || !("EventSource" in window)) return;
  const es = new EventSource(`events${INSTANCE ? `?instance=${encodeURIComponent(INSTANCE)}` : ""}`);
  es.onmessage = (e) => {
    let ev;
    try { ev = JSON.parse(e.data); } catch { return; }
    if (ev.type === "navigate" && typeof ev.route === "string") { if (location.hash === ev.route) render(); else location.hash = ev.route; }
    else if (ev.type === "step-delta") {
      const cur = ROUTE?.name === "step" ? ROUTE.i + 1 : 0;
      const next = Math.min(STEPS.length, Math.max(1, cur + (ev.delta === -1 ? -1 : 1)));
      location.hash = `#/s/${next}`;
    }
    else if (ev.type === "timer") { ev.action === "start" ? timerStart() : ev.action === "pause" ? timerPause() : timerReset(); }
    else if (ev.type === "reset") { P = { ...EMPTY(), prefs: P.prefs }; timerReset(); render(); toast("Demo reset", "sync"); }
  };
}

// ---------- boot ----------
$("#menuBtn").innerHTML = ic("three-bars");
$("#menuBtn").onclick = () => shell.classList.toggle("nav-open");
$("#scrim").onclick = () => shell.classList.remove("nav-open");
side.addEventListener("click", (e) => { if (e.target.closest("a.nav-item, a.brand")) shell.classList.remove("nav-open"); });
view.addEventListener("click", (e) => { if (e.target.closest("[data-go]")) shell.classList.remove("nav-open"); });
addEventListener("hashchange", () => render());

await loadState();
if (STATIC && P.timer && Number.isFinite(P.timer.base) && P.timer.base >= 0) {
  T.base = P.timer.base;
  if (P.timer.running && Number.isFinite(P.timer.startedAt) && P.timer.startedAt > 0 && P.timer.startedAt <= Date.now()) {
    T.running = true;
    T.startedAt = P.timer.startedAt;
    T.id = setInterval(tick, 250);
  }
}
applyTheme();
render();
connectEvents();
