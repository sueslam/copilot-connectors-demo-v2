import { ic, esc } from "./util.js";

const SERVICES = [
  ["Slack", "S", "#4a154b", "Messages and threads"],
  ["Work IQ", "W", "#0b6a9d", "Teams and SharePoint context"],
  ["Atlassian Rovo", "A", "#1d5fd1", "Jira and Confluence"],
  ["Sentry", "S", "#6a4fb3", "Errors and performance"],
  ["Grafana Cloud", "G", "#d4601a", "Logs and metrics"],
];
const OTHER = [["Example MCP server", "E", "#5b6b60", "Standard MCP server — Install"]];

const side = (hl) => `<aside class="mk-side">
  <div class="mk-brand">${ic("mark-github")}<span>Copilot</span></div>
  <div class="mk-nav">
    <span>${ic("comment-discussion")}Sessions</span>
    <span>${ic("workflow")}Automations</span>
    <span class="on ${hl ? "hl" : ""}" ${hl ? 'data-n="1"' : ""}>${ic("sliders")}Customize</span>
    <span>${ic("gear")}Settings</span>
  </div>
</aside>`;

const badge = (hover) => `<span class="mk-badge" title="Verified">${ic("verified")}${hover ? "<em>Verified</em>" : ""}</span>`;

const card = (s, { btn = "Connect", hlBtn = false, hover = false, connected = false } = {}) => `
  <div class="mk-card ${connected ? "ok" : ""}">
    <span class="mk-ico" style="--c:${s[2]}">${esc(s[1])}</span>
    <div class="mk-txt"><b>${esc(s[0])}${s.verified === false ? "" : badge(hover)}</b><small>${esc(s[3])}</small></div>
    ${connected
      ? `<span class="mk-btn done">${ic("check")}Connected</span>`
      : `<span class="mk-btn ${s.verified === false ? "ghost" : ""} ${hlBtn ? "hl" : ""}" ${hlBtn ? 'data-n="4"' : ""}>${esc(s.verified === false ? "Install" : btn)}</span>`}
  </div>`;

const tools = ({ type = "All", hlType = false, filter = false, hlFilter = false, open = false } = {}) => `
  <div class="mk-tools">
    <span class="mk-select ${hlType ? "hl" : ""}" ${hlType ? 'data-n="2"' : ""}>${esc(type)}${ic("chevron-down")}</span>
    <span class="mk-search">${ic("search")}Search</span>
    <span class="mk-chip ${filter ? "on" : ""} ${hlFilter ? "hl" : ""}" ${hlFilter ? 'data-n="3"' : ""}>${ic("verified")}GitHub verified</span>
    ${open ? `<div class="mk-menu"><span>All</span><span class="on">${ic("check")}MCP</span><span>Plugins</span><span>Skills</span><span>Canvas</span></div>` : ""}
  </div>`;

const head = (installedHl = false, installedOn = false) => `
  <div class="mk-h">Customize</div>
  <div class="mk-tabs"><span class="${installedOn ? "" : "on"}">Browse</span><span class="${installedOn ? "on" : ""} ${installedHl ? "hl" : ""}" ${installedHl ? 'data-n="6"' : ""}>Installed</span></div>`;

const verified = (extra) => SERVICES.map((s, i) => card(s, i === 0 ? extra : {})).join("");
const mixed = () => SERVICES.slice(0, 3).map((s) => card(s)).join("") + OTHER.map((s) => card(Object.assign([...s], { verified: false }))).join("");

export function mockStage(id) {
  const frame = (main) => `<div class="mock">${side(id === "customize")}<section class="mk-main">${main}</section></div>`;
  switch (id) {
    case "customize":
      return frame(`${head()}${tools()}<div class="mk-tiles"><div class="mk-tile"><b>Featured</b><small>Starting points</small></div><div class="mk-tile"><b>MCP servers</b><small>Trending · by category</small></div><div class="mk-tile"><b>Plugins</b><small>Skills · agents · hooks</small></div></div>`);
    case "mcp":
      return frame(`${head()}${tools({ type: "MCP", hlType: true, open: true })}<div class="mk-list dim">${mixed()}</div>`);
    case "verified":
      return frame(`${head()}${tools({ type: "MCP", filter: true, hlFilter: true })}<div class="mk-list">${verified({ hover: true })}</div>`);
    case "connect":
      return frame(`${head()}${tools({ type: "MCP", filter: true })}<div class="mk-list">${verified({ hlBtn: true, hover: true })}</div>`);
    case "approve":
      return frame(`${head()}${tools({ type: "MCP", filter: true })}<div class="mk-list dim">${verified({})}</div>
        <div class="mk-modal-scrim"><div class="mk-modal hl" data-n="5"><span class="mk-ico" style="--c:#4a154b">S</span><b>Sign in to Slack</b><p>Review the access being requested, then approve.</p><div class="mk-modal-act"><span class="mk-btn ghost">Cancel</span><span class="mk-btn">Approve</span></div><small>Screen provided by the service</small></div></div>`);
    case "done":
      return frame(`${head(true, true)}<div class="mk-list">${card(SERVICES[0], { connected: true })}</div><div class="mk-note">${ic("check-circle-fill")}Slack tools and context are now available to Copilot.</div>`);
    default:
      return "";
  }
}
