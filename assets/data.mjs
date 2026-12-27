// Public-source Copilot Connectors presenter guide (verified against GitHub Docs Dec 27, 2026).
// Demo scenarios, audience groupings and sample outputs are illustrative, not product guarantees.
// Sources:
//  - https://docs.github.com/en/copilot/concepts/customizations/copilot-connectors
//  - https://docs.github.com/en/copilot/reference/supported-connectors
//  - https://docs.github.com/en/copilot/how-tos/github-copilot-app/customize-github-copilot-app
//  - https://docs.github.com/en/copilot/concepts/customizations/mcp
//  - https://docs.github.com/en/copilot/concepts/enterprise/mcp-management
//  - https://docs.github.com/en/copilot/how-tos/administer-copilot/manage-mcp-usage/configure-enterprise-allowlist
// Inline markup in strings: **bold**, `code`, [label](https://url).

export const TITLE = "Everything a Solutions Engineer needs to know about Copilot Connectors";
export const FACTS_CHECKED = "Dec 27, 2026";
export const TOTAL_SECS = 360;

const D = "https://docs.github.com/en/copilot";
export const DOCS = {
  connectors: [`${D}/concepts/customizations/copilot-connectors`, "Copilot connectors"],
  supported: [`${D}/reference/supported-connectors`, "Supported Copilot connectors"],
  app: [`${D}/how-tos/github-copilot-app/customize-github-copilot-app`, "Customizing the GitHub Copilot app"],
  mcp: [`${D}/concepts/customizations/mcp`, "Model Context Protocol (MCP)"],
  mgmt: [`${D}/concepts/enterprise/mcp-management`, "MCP server usage in your company"],
  allow: [`${D}/how-tos/administer-copilot/manage-mcp-usage/configure-enterprise-allowlist`, "Configuring an MCP server allowlist"],
  repo: [`${D}/how-tos/copilot-on-github/customize-copilot/configure-mcp-servers`, "Configure MCP servers for your repository"],
  surfaces: [`${D}/reference/supported-surfaces-for-policies`, "Supported surfaces for Copilot policies"],
};

export const ALLOWLIST = `{
  "allowedMcpServers": [
    { "serverUrl": "https://api.github.com/copilot-connectors/api/v1/connectors/*/mcp" }
  ]
}`;
const DENYLIST = `{
  "deniedMcpServers": [
    { "serverUrl": "https://api.github.com/copilot-connectors/api/v1/connectors/githubcopilotslackmcp/mcp" }
  ]
}`;

// ---------------------------------------------------------------- the 6-minute run of show
export const STEPS = [
  {
    id: "what", title: "What is a connector?", short: "What it is", icon: "plug", start: 0, secs: 45,
    lead: "Connect a service once. Copilot can then use its tools and context wherever connectors are supported.",
    chips: [["verified", "GitHub-verified MCP", true], ["megaphone", "Public preview"]],
    say: [
      "Most of what a developer needs to ship a change is **not in the repo** — it's in Slack threads, Teams and SharePoint docs, Jira tickets and Sentry alerts.",
      "A Copilot connector is a **GitHub-verified Model Context Protocol (MCP) server**. GitHub handles the MCP configuration and authentication. You sign in once, approve access, and Copilot can use that service's tools and context.",
      "Connect once; reuse it across supported Copilot surfaces without repeating setup.",
    ],
    doit: ["Open the architecture diagram below and click each layer.", "Land the one-liner: “Connectors bring your team's tools into the conversation.”"],
    blocks: [
      { t: "diagram", id: "arch", title: "How a connector fits together", hint: "Click a layer" },
      { t: "terms", items: [
        ["MCP", "Open standard for sharing tools and context with AI models."],
        ["Connector", "A GitHub-verified MCP server. GitHub manages its configuration and sign-in."],
        ["Surface", "Where you use Copilot: the app, CLI, VS Code, or the cloud."],
        ["Cloud sandbox session", "A Copilot session in the cloud, including sessions started on GitHub.com."],
      ] },
      { t: "callout", k: "analogy", title: "Analogy", x: "MCP is the standard plug. A connector is a plug GitHub has already wired up, verified and set up to sign in for you." },
      { t: "callout", k: "new", title: "Public preview", x: "Copilot connectors are in **public preview** and subject to change. Re-check the docs before each customer session (facts checked " + FACTS_CHECKED + ")." },
      { t: "quiz", q: "What makes a Copilot connector different from a generic MCP server?", opts: [
        "It only works inside GitHub Actions.",
        "It is a GitHub-verified MCP server, and GitHub handles configuration and authentication.",
        "It replaces MCP with a proprietary protocol.",
        "Every developer must paste their own API key.",
      ], a: 1, why: "Connectors are GitHub-verified MCP servers. GitHub handles the setup and sign-in, you connect once, and you reuse it across supported surfaces. Other MCP servers you configure yourself." },
    ],
  },
  {
    id: "why", title: "Why it matters", short: "Why it matters", icon: "light-bulb", start: 45, secs: 45,
    lead: "The gap isn't code generation. It's context. Connectors close it for developers, teams and companies.",
    chips: [["people", "Developers · Teams · Companies", true], ["comment-discussion", "Context, not copy-paste"]],
    say: [
      "Developers lose time copying requirements, chat decisions and incident data into prompts.",
      "With a connector, Copilot can find the Slack thread where your team agreed on an API design, pull requirements from Teams and SharePoint through Work IQ, or query logs and metrics in Grafana Cloud — then work on the code.",
      "Copilot can use a connected service's tools when they're **relevant to the request, even if you don't name the service**.",
    ],
    doit: ["Click the Developers, Teams and Companies tabs.", "Read one docs example aloud as proof."],
    blocks: [
      { t: "diagram", id: "audience", title: "Who benefits, and how", hint: "Click an audience" },
      { t: "table", head: ["", "Without connectors", "With connectors"], rows: [
        ["Finding context", "Search Slack, Teams, Jira by hand, then paste into chat", "Ask once; Copilot uses the connected service's tools when relevant"],
        ["Setup", "Each person wires up and authenticates their own MCP server", "GitHub handles MCP config and sign-in; you approve access once"],
        ["Reuse", "Repeat setup per client", "Connect once, use across supported surfaces"],
        ["Control", "Ad-hoc servers and secrets", "Admin policies and URL allowlists apply"],
      ] },
      { t: "callout", k: "talk", title: "Executive talk track", x: "Connectors shorten the path from “where was that decided?” to a reviewed change, with admin controls your security team already knows: MCP policy and allowlists." },
      { t: "quiz", q: "A developer asks “What did we decide about retries?” without naming Slack. The Slack connector is connected. What can Copilot do?", opts: [
        "Nothing. The prompt must name Slack.",
        "Use the connector's tools if they're relevant to the request, even though Slack wasn't named.",
        "Only answer from files in the repo.",
        "Only admins can trigger connector tools.",
      ], a: 1, why: "The docs say Copilot can use tools from a connected service when they are relevant to your request, even if you don't mention the service by name." },
    ],
  },
  {
    id: "connect", title: "Connect it live", short: "Connect it", icon: "sign-in", start: 90, secs: 90,
    lead: "Find the verified connector, click Connect, sign in, approve. Same idea on every surface.",
    chips: [["clock", "Walk 6 clicks", true], ["verified", "GitHub verified filter"]],
    say: [
      "Setup is a few clicks. In the Copilot app: **Customize**, choose **MCP** in the dropdown next to the search field, apply the **GitHub verified** filter, and click **Connect** next to the service.",
      "Then you **sign in and approve access**. Pause on that screen and read what you're granting.",
      "It's the same idea in the CLI, VS Code and in the cloud.",
    ],
    doit: ["Step through the walkthrough below (or connect live).", "Drop your own screenshots into the slots as a backup.", "If connecting Slack live, make sure its admin has enabled MCP connections."],
    blocks: [
      { t: "walkthrough" },
      { t: "table", head: ["Surface", "Where to connect"], rows: [
        ["GitHub Copilot app", "**Customize** tab → **MCP** dropdown next to the search field → **GitHub verified** filter"],
        ["Copilot CLI", "**Connectors** view of the MCP server dashboard, opened with `/mcp`"],
        ["Visual Studio Code", "**Customizations** section of the Agents window"],
        ["Copilot in the cloud", "The [Copilot customization page](https://github.com/copilot/customize) on GitHub.com"],
        ["GitHub Mobile / mobile browser", "Connect first elsewhere; then use the connector with Copilot in the cloud"],
      ] },
      { t: "callout", k: "warn", title: "Before you click Connect", x: [
        "**Editor preview features** policy enabled (connectors are in public preview).",
        "**MCP servers in Copilot** policy enabled. If disabled, connectors can't be used.",
        "**Restrict MCP access to registry servers** must be **Allow all** on clients that enforce it.",
        "If an **allowlist** exists, it must include the connector URL (or the wildcard).",
        "The service may need its own admin approval — e.g. a Slack administrator may have to enable MCP connections.",
      ] },
      { t: "callout", k: "tip", title: "No Connect button?", x: "**Connect** only appears for services that have a GitHub-verified MCP server. Other services are listed as standard MCP servers that you install instead." },
      { t: "quiz", q: "In the Copilot app, which filter shows connectors?", opts: ["Installed", "GitHub verified", "Trending", "Plugins"], a: 1, why: "Customize → MCP → GitHub verified. Verified servers carry a Mona badge that shows “Verified” on hover, and a Connect button." },
    ],
  },
  {
    id: "use", title: "Use it live", short: "Use it", icon: "copilot", start: 180, secs: 90,
    lead: "Ask in plain language. Let Copilot choose the connector's tools, then turn the context into code.",
    chips: [["clock", "One prompt · 90 sec", true], ["terminal", "App · CLI · IDE · cloud"]],
    say: [
      "Now the payoff. I'll ask in plain language and let Copilot decide which connector tools it needs.",
      "Watch the tool calls: Copilot pulls the context first, then works on the code.",
      "This works locally and in cloud sandbox sessions.",
    ],
    doit: ["Pick **one** prompt below and run it live (90 seconds max).", "Don't name the service in the first ask — show Copilot choosing the connector.", "Follow up: “Now implement the smallest change and add tests.”"],
    blocks: [
      { t: "prompts" },
      { t: "callout", k: "tip", title: "Demo craft", x: [
        "Prepare a real Slack thread or Teams document with 2–3 clear decisions.",
        "Use a small repo so the answer lands in under a minute.",
        "Keep a pre-run result as a screenshot in case of network or sign-in issues.",
      ] },
      { t: "callout", k: "warn", title: "Don't demo this path", x: "Connectors are **not yet supported** in sessions that run on **GitHub Actions**, such as when you assign an issue to Copilot." },
      { t: "keys", items: [
        "Copilot **retrieves** context from the connected service, then **acts** on your code.",
        "You review the proposed change like any other Copilot output.",
        "The same connection works across the app, CLI, VS Code and cloud sandbox sessions.",
      ] },
    ],
  },
  {
    id: "govern", title: "Govern & roll out", short: "Govern it", icon: "shield-check", start: 270, secs: 60,
    lead: "Admins stay in control: policies, URL allowlists and a clear rollout path.",
    chips: [["shield-lock", "Policy · allowlist · denylist", true], ["checklist", "Rollout checklist"]],
    say: [
      "Four things must line up: the **editor preview** policy, the **MCP servers** policy, the **registry** setting and — if you use one — the **allowlist**.",
      "Connectors are remote MCP servers, so you allow or block them **by URL**. One wildcard allows all; deny entries always win.",
      "The service itself may need an admin switch, like Slack.",
    ],
    doit: ["Show the policy table, then the allowlist snippet.", "Offer to share the rollout checklist."],
    blocks: [
      { t: "table", head: ["Policy / setting", "Required for connectors", "Why"], rows: [
        ["Editor preview features", "Enabled", "Connectors are in public preview"],
        ["MCP servers in Copilot", "Enabled", "If disabled, you can't use connectors"],
        ["Restrict MCP access to registry servers", "**Allow all**", "“Registry only” blocks connectors on clients that enforce it"],
        ["MCP allowlist (`allowedMcpServers`)", "Include connector URLs or the wildcard", "Defined list ⇒ anything not matching is blocked"],
        ["Denylist (`deniedMcpServers`)", "Optional", "A matching deny entry blocks a connector even if allowed"],
        ["Service-side admin", "Service dependent", "e.g. a Slack admin may need to enable MCP connections"],
      ] },
      { t: "code", label: "managed-settings.json — allow all connectors (including future ones)", x: ALLOWLIST },
      { t: "code", label: "managed-settings.json — block one connector (deny wins)", x: DENYLIST },
      { t: "callout", k: "warn", title: "Check enforcement on each client", x: [
        "Policy coverage varies by surface. The connectors overview lists prerequisites; the supported-surfaces table records where each policy is enforced.",
        "Managed allowlists and denylists apply to user and repository MCP settings, not repository custom-agent profiles.",
        "Keep existing allowlist entries for other approved servers. Built-in default servers are exempt; a malformed list blocks other servers.",
      ] },
      { t: "checklist", id: "rollout", title: "Rollout checklist", items: [
        "Pick 1–2 high-value connectors and one real workflow",
        "Confirm Editor preview features and MCP servers in Copilot policies",
        "Set Restrict MCP access to registry servers = Allow all (if used)",
        "Add the connector URLs (or wildcard) to your allowlist",
        "Check service-side admin settings (e.g. Slack MCP enablement)",
        "Pilot with a small team, gather feedback, then expand",
      ] },
      { t: "callout", k: "talk", title: "When there's no verified connector", x: [
        "**Personal MCP server** — available in every cloud session you start; key-based auth only; up to 50 MCP servers across personal + repository configs.",
        "**Repository-level MCP** — admin-configured in repo settings; shared with anyone with write access; the cloud agent uses its tools **without asking approval**, so allow only the tools you need.",
      ] },
      { t: "quiz", q: "An enterprise defines `allowedMcpServers` but none of its entries match connector URLs. What happens?", opts: [
        "Connectors still work.",
        "Connectors are blocked until a matching URL (or the wildcard) is added.",
        "Only Slack works.",
        "Only admins can connect.",
      ], a: 1, why: "If you define allowedMcpServers, connectors are blocked unless their URLs match an entry. Without an allowlist they're allowed unless a deniedMcpServers entry matches." },
    ],
  },
  {
    id: "close", title: "Close & next steps", short: "Close", icon: "rocket", start: 330, secs: 30,
    lead: "Connect → retrieve → act. Pick one connector and one workflow, and pilot it.",
    chips: [["clock", "30 sec", true], ["rocket", "Pilot next"]],
    say: [
      "Recap: **connect** once, **retrieve** context where it lives, **act** in your code.",
      "The ask: choose one connector and one real workflow, and pilot it with a small team.",
      "It's in public preview, so we'll confirm policies with your admins first.",
    ],
    doit: ["Show the three-step recap.", "Agree the pilot scope, policy check and a review date."],
    blocks: [
      { t: "diagram", id: "recap", title: "Connect → Retrieve → Act", hint: "Click a step" },
      { t: "table", head: ["Where", "Supported?"], rows: [
        ["Local sessions (GitHub Copilot app, CLI, VS Code)", "✓"],
        ["Cloud sandbox sessions (incl. started on GitHub.com)", "✓"],
        ["GitHub Mobile / mobile browser (after connecting)", "✓"],
        ["Sessions running on GitHub Actions (e.g. assign an issue to Copilot)", "—"],
      ] },
      { t: "checklist", id: "nextsteps", title: "Proposed next steps with the customer", items: [
        "Choose 1–2 connectors and one workflow",
        "Confirm policy and allowlist readiness with admins",
        "Name a pilot group and a success measure",
        "Schedule a 2-week review",
      ] },
      { t: "quiz", q: "Where are connectors not yet supported?", opts: ["The GitHub Copilot app", "Copilot CLI", "Sessions running on GitHub Actions", "Cloud sandbox sessions"], a: 2, why: "Connectors work locally and in cloud sandbox sessions, but not yet in sessions that run on GitHub Actions, such as when you assign an issue to Copilot." },
    ],
  },
];

// ---------------------------------------------------------------- walkthrough (screenshots)
export const WALK = [
  { id: "customize", title: "Open Customize", say: "In the app sidebar, click **Customize**. This is where MCP servers, plugins, skills and canvases live.", doc: DOCS.app },
  { id: "mcp", title: "Choose MCP", say: "Select **MCP** from the dropdown next to the search field.", doc: DOCS.app },
  { id: "verified", title: "Filter: GitHub verified", say: "Select the **GitHub verified** filter. Connectors carry a Mona badge that shows **Verified** on hover.", doc: DOCS.app },
  { id: "connect", title: "Click Connect", say: "Next to the service, click **Connect**. It only appears for services with a GitHub-verified MCP server.", doc: DOCS.app },
  { id: "approve", title: "Sign in & approve", say: "Follow the prompts to **sign in to the service and approve access**. Pause here and read what you're granting.", doc: DOCS.app },
  { id: "done", title: "Verify in Installed", say: "Confirm it under **Installed**. Now Copilot can use the service's tools and context.", doc: DOCS.app },
];

// ---------------------------------------------------------------- live prompts
export const PROMPTS = [
  {
    id: "slack", tab: "Slack → code", service: "Slack", audience: "Engineering teams",
    prompt: "What did we agree on for retry and timeout behavior in the payments API? Check our design discussion, then compare it with this repo and list the gaps.",
    tools: [["Slack", "Search messages"], ["Slack", "Read thread"], ["Repo", "Read files"]],
    answer: ["**Decisions in the thread** (sample): 3 retries, exponential backoff capped at 30 s, idempotency key required on POST /payments.", "**Gaps in this repo** (sample): no idempotency header; retries set to 5; client timeout is 30 s.", "**Next:** “Want me to make the smallest change and add tests?”"],
    docs: "Docs example: “Find and summarize the Slack thread where your team agreed on an API design before changing the implementation.”",
  },
  {
    id: "workiq", tab: "Work IQ → tests", service: "Work IQ", audience: "Microsoft 365 customers",
    prompt: "Find the requirements for the new onboarding flow in Teams and SharePoint, then suggest the code changes and tests needed to implement them.",
    tools: [["Work IQ", "Search Teams & SharePoint"], ["Repo", "Read files"]],
    answer: ["**Requirements found** (sample): email verification before first login; SSO users skip the welcome step; audit event on completion.", "**Suggested changes** (sample): add a verification state to the onboarding service; branch on SSO in the router.", "**Tests** (sample): unverified user is blocked; SSO user skips welcome; audit event is emitted."],
    docs: "Docs example: “Find requirements in Teams and SharePoint with Work IQ, then suggest the code changes and tests needed to implement them.”",
  },
  {
    id: "grafana", tab: "Grafana → fix", service: "Grafana Cloud", audience: "SRE / platform teams",
    prompt: "Checkout latency spiked after yesterday's deploy. Query logs and metrics in Grafana Cloud, find the likely cause, and propose a fix.",
    tools: [["Grafana Cloud", "Query metrics"], ["Grafana Cloud", "Query logs"], ["Repo", "Read files"]],
    answer: ["**Likely cause** (sample): p95 latency rose right after the deploy; logs show repeated cache misses on the pricing lookup.", "**Proposed fix** (sample): restore the cache key format and add a regression test.", "**Next:** “Want me to prepare the change?”"],
    docs: "Docs example: “Investigate a failing service by querying logs and metrics in Grafana Cloud.”",
  },
];

// ---------------------------------------------------------------- customer Q&A
export const QA_CATS = [["all", "All"], ["basics", "Basics"], ["setup", "Setup"], ["security", "Security & admin"], ["limits", "Limits"], ["offline", "Take offline"]];
export const QA = [
  { c: "basics", q: "What is a Copilot connector, in one sentence?", short: "A GitHub-verified MCP server that lets Copilot use a service's tools and context — GitHub handles the MCP configuration and authentication.", more: ["You connect once by signing in and approving access, then reuse it across supported Copilot surfaces without repeating setup.", "Docs name Slack, Work IQ, Atlassian Rovo, Sentry and Grafana Cloud as examples."], src: DOCS.connectors },
  { c: "basics", q: "Is this generally available?", short: "No. Copilot connectors are in public preview and subject to change.", more: ["For subscriptions provided by an org or enterprise, the **Editor preview features** policy must be enabled.", "Re-check the docs before each customer session."], src: DOCS.connectors },
  { c: "basics", q: "How is a connector different from the MCP servers we can already add?", short: "A connector is a GitHub-verified MCP server that GitHub configures and authenticates for you. Other MCP servers, you configure yourself.", more: ["In the app, verified servers show a Mona badge (“Verified”) and a **Connect** button; other servers are installed as standard MCP servers.", "Personal MCP servers support key-based auth only and run only in cloud sandboxes; GitHub-verified servers work in both cloud and local sessions."], src: DOCS.mcp },
  { c: "basics", q: "Which services are supported?", short: "51 GitHub-verified connectors at last check — including Slack, Work IQ, Atlassian Rovo, Azure DevOps, Linear, Notion, Sentry, Grafana Cloud and Figma.", more: ["See the Connector directory tab. The docs list is authoritative and will grow."], src: DOCS.supported },
  { c: "basics", q: "Do I have to name the service in my prompt?", short: "No. Copilot can use a connected service's tools when they're relevant to your request, even if you don't mention the service.", more: ["Naming the service can still help when you want to steer Copilot to a specific source."], src: DOCS.connectors },
  { c: "setup", q: "How do we connect one?", short: "Copilot app: Customize → MCP (dropdown next to the search field) → GitHub verified filter → Connect → sign in and approve.", more: ["CLI: `/mcp` → Connectors view. VS Code: Customizations section of the Agents window. Cloud: github.com/copilot/customize.", "**Connect** appears only for services with a GitHub-verified MCP server."], src: DOCS.app },
  { c: "setup", q: "Do we have to connect separately on every surface?", short: "No. Connect once and use it across supported surfaces without repeating setup or signing in separately.", more: ["After you connect, you can also use it with Copilot in the cloud in GitHub Mobile (iOS/Android) or a mobile browser."], src: DOCS.connectors },
  { c: "setup", q: "Slack won't let us connect. Why?", short: "The service may have its own MCP access requirements — a Slack administrator may need to enable MCP connections first.", more: ["Also confirm the Copilot-side policies: preview features, MCP servers in Copilot, registry setting and allowlist."], src: DOCS.connectors },
  { c: "setup", q: "I don't see a Connect button.", short: "Connect only appears for services with a GitHub-verified MCP server. Others are listed as standard MCP servers you install — or a policy is blocking connectors.", more: ["Check the policy table on the Govern step."], src: DOCS.app },
  { c: "limits", q: "Where can't we use connectors?", short: "Not yet in sessions that run on GitHub Actions, such as when you assign an issue to Copilot.", more: ["They do work locally and in Copilot sessions on a cloud sandbox, including sessions started on GitHub.com."], src: DOCS.connectors },
  { c: "limits", q: "What if there's no verified connector for our tool?", short: "Use a custom MCP server: personal (every cloud session, key-based auth) or repository-level (admin-configured, shared with users who have write access).", more: ["Up to 50 MCP servers in total across personal and repository-level configuration.", "Repository-level: use a service account rather than personal credentials. Remote servers that use OAuth aren't supported there for cloud agent and code review.", "Custom HTTP/SSE servers don't support query parameters in URLs — pass values as headers."], src: DOCS.mcp },
  { c: "limits", q: "Can servers expose resources and prompts too?", short: "For Copilot cloud agent and code review, only MCP **tools** are supported — not resources or prompts.", more: ["This is stated for MCP configured for the cloud agent and code review. Confirm client behavior for other surfaces."], src: DOCS.repo },
  { c: "security", q: "How do admins control connectors?", short: "For organization-provided subscriptions, confirm the preview and MCP policies, registry = Allow all on enforcing clients, and connector URLs in any applicable allowlist.", more: ["Connectors are remote MCP servers, so match them by `serverUrl`.", "Allow all, including future connectors: `https://api.github.com/copilot-connectors/api/v1/connectors/*/mcp`. Deny entries take precedence.", "If you don't define `allowedMcpServers`, connectors are allowed unless a `deniedMcpServers` entry matches.", "Policy coverage varies by client. Managed MCP lists apply to user and repository settings, not repository custom-agent profiles. Use the supported-surfaces reference before rollout."], src: DOCS.allow },
  { c: "security", q: "Can we allow only Slack and Sentry?", short: "Yes, on clients that support MCP managed settings. Add one `serverUrl` entry per connector to `allowedMcpServers`.", more: ["Use the Connector directory for each URL. Keep existing entries for other approved MCP servers; unmatched servers are blocked."], src: DOCS.allow },
  { c: "security", q: "Does the MCP policy apply to all our users?", short: "It governs users who get Copilot Business or Enterprise from an organization or enterprise that configures it. Free, Pro, Pro+ and Max users aren't governed by that policy.", more: ["The policy is disabled by default."], src: DOCS.mcp },
  { c: "security", q: "Will Copilot ask before calling a tool?", short: "Be precise: for repository-configured MCP tools used by the cloud agent (including when you delegate by @mention or assignment), Copilot uses them autonomously with no approval prompt.", more: ["The docs advise allowing only the tools and access needed, and preferring read-only tools.", "For interactive connector use in the app or CLI, show the prompts live and confirm current permission behavior in your client."], src: DOCS.repo },
  { c: "offline", q: "Where does our Slack / Teams data go, and is it retained?", short: "The cited connector overview does not specify residency or retention. Record the requirements rather than assume an answer.", more: ["Verify the current public GitHub and service-provider privacy and security documentation for the proposed workflow. No data-handling guarantee is made here."], src: DOCS.connectors },
  { c: "offline", q: "What does it cost?", short: "Separate connector pricing and entitlement are not specified in the cited overview. Verify current public pricing and the connected service's terms.", more: [], src: DOCS.connectors },
  { c: "offline", q: "When is it generally available?", short: "No GA date is specified in the cited connector overview. It remains public preview; check current public documentation and the GitHub changelog before making commitments.", more: [], src: DOCS.connectors },
];

// ---------------------------------------------------------------- pre-flight
export const PREFLIGHT = [
  "GitHub Copilot app is signed in; **Customize → MCP → GitHub verified** is visible",
  "Policies allow connectors: Editor preview features, MCP servers in Copilot, registry = Allow all, allowlist includes connector URLs",
  "Pre-connect one connector (e.g. Slack or Work IQ) and run a test prompt",
  "Service admin has enabled MCP connections (e.g. Slack)",
  "Sample data ready: a Slack thread or Teams/SharePoint doc with 2–3 clear decisions",
  "Small demo repo open and building",
  "Backup: screenshots uploaded into the walkthrough slots; pre-run result saved",
  "Rehearsed once against the 6:00 clock",
];

// ---------------------------------------------------------------- cheat sheet
export const CHEAT = [
  ["rocket", "30-second pitch", ["Connectors are GitHub-verified MCP servers.", "Sign in once, approve access.", "Copilot uses Slack, Work IQ, Atlassian Rovo, Sentry… across the app, CLI, VS Code and cloud.", "GitHub handles config and auth; admins govern with policy and allowlists."]],
  ["sign-in", "Click path (app)", ["Customize", "MCP (dropdown next to search)", "GitHub verified filter", "Connect", "Sign in and approve"]],
  ["globe", "Surfaces", ["App: Customize tab", "CLI: `/mcp` → Connectors", "VS Code: Agents window → Customizations", "Cloud: github.com/copilot/customize", "Mobile: after connecting"]],
  ["shield-lock", "Admin must-haves", ["Editor preview features ON", "MCP servers in Copilot ON", "Registry setting = Allow all", "Allowlist includes connector URLs", "Service-side admin (e.g. Slack)"]],
  ["alert", "Limits", ["Public preview", "Not yet in GitHub Actions sessions", "Cloud agent / code review: MCP tools only", "Max 50 custom MCP servers (personal + repo)"]],
  ["comment-discussion", "Three prompts", ["Slack: summarize the API-design thread, compare with repo", "Work IQ: requirements → code changes + tests", "Grafana Cloud: investigate failing service, propose fix"]],
];

// ---------------------------------------------------------------- connector directory (51 at last check)
export const CONN_CATS = ["Collaboration & knowledge", "Planning & delivery", "Observability & security", "Data & backend", "Web, design & marketing"];
// [name, url id, category index] — category grouping is ours, not GitHub's.
export const CONNECTORS = [
  ["Airtable", "githubcopilotairtablemcp", 1], ["Algolia", "githubcopilotalgoliamcp", 3], ["Amplitude", "githubcopilotamplitudemcp", 3],
  ["Apify", "githubcopilotapifymcp", 3], ["Atlassian Rovo", "githubcopilotatlassianrovomcp", 1], ["Attio", "githubcopilotattiomcp", 4],
  ["Azure Data Explorer", "kusto", 2], ["Azure DevOps", "adomcpserver", 1], ["Bitly", "githubcopilotbitlymcp", 4],
  ["Box", "githubcopilotboxmcp", 0], ["BrowserStack", "githubcopilotbrowserstackmcp", 2], ["Buildkite", "githubcopilotbuildkitemcp", 1],
  ["Calendly", "githubcopilotcalendlymcp", 0], ["Canva", "githubcopilotcanvamcp", 4], ["ClickHouse", "githubcopilotclickhousemcp", 3],
  ["ClickUp", "githubcopilotclickupmcp", 1], ["Cloudflare", "githubcopilotcloudflaremcp", 2], ["Composio", "githubcopilotcomposiomcp", 3],
  ["Cypress", "githubcopilotcypressmcp", 2], ["Evernote", "githubcopilotevernotemcp", 0], ["Fathom", "githubcopilotfathommcp", 0],
  ["Figma", "githubcopilotfigmamcp", 4], ["Fireflies", "githubcopilotfirefliesmcp", 0], ["Grafana Cloud", "githubcopilotgrafanamcp", 2],
  ["Granola", "githubcopilotgranolamcp", 0], ["Klaviyo", "githubcopilotklaviyomcp", 4], ["LaunchDarkly", "githubcopilotlaunchdarklymcp", 1],
  ["Linear", "githubcopilotlinearmcp", 1], ["Lucid", "githubcopilotlucidmcp", 0], ["Microsoft Learn Docs", "microsoftlearndocsmcpserver", 0],
  ["Miro", "githubcopilotmiromcp", 0], ["Mixpanel", "githubcopilotmixpanelmcp", 3], ["Neon", "githubcopilotneonmcp", 3],
  ["Netlify", "githubcopilotnetlifymcp", 4], ["Notion", "githubcopilotnotionmcp", 0], ["Plaid", "githubcopilotplaidmcp", 3],
  ["PlanetScale", "githubcopilotplanetscalemcp", 3], ["Port", "githubcopilotportmcp", 1], ["Postman", "githubcopilotpostmanmcp", 2],
  ["Sanity", "githubcopilotsanitymcp", 4], ["Semgrep", "githubcopilotsemgrepmcp", 2], ["Sentry", "githubcopilotsentrymcp", 2],
  ["Slack", "githubcopilotslackmcp", 0], ["Statsig", "githubcopilotstatsigmcp", 1], ["Supabase", "githubcopilotsupabasemcp", 3],
  ["Todoist", "githubcopilottodoistmcp", 1], ["Trello", "githubcopilottrellomcp", 1], ["Vercel", "githubcopilotvercelmcp", 4],
  ["Webflow", "githubcopilotwebflowmcp", 4], ["Wix", "githubcopilotwixmcp", 4], ["Work IQ", "workiqmcp", 0],
];
export const connectorUrl = (id) => `https://api.github.com/copilot-connectors/api/v1/connectors/${id}/mcp`;

// ---------------------------------------------------------------- sources page
export const SOURCES = [
  [DOCS.connectors, "What connectors are, where they work, org policies, limits."],
  [DOCS.supported, "Current list of GitHub-verified connectors and their MCP URLs."],
  [DOCS.app, "Customize tab and the exact click path to connect a service in the app."],
  [DOCS.mcp, "MCP across Copilot surfaces, personal and repository-level servers, limits."],
  [DOCS.mgmt, "Enterprise MCP policy, allowlists, registries and marketplaces."],
  [DOCS.allow, "allowedMcpServers / deniedMcpServers, including connector wildcard entries."],
  [DOCS.repo, "Repository-level MCP configuration for cloud agent and code review."],
  [DOCS.surfaces, "Which policies apply to which Copilot surfaces."],
];
