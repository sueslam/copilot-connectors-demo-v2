# Copilot Connectors - Version 2

**Everything a Solutions Engineer needs to know about Copilot Connectors**

An unofficial community presenter guide built from public GitHub Docs. This is not GitHub-endorsed. Product facts were checked December 27, 2026; connectors are in public preview and may change. Verify against current documentation before presenting.

Planned live site: https://sueslam.github.io/copilot-connectors-demo-v2/ (publication pending).

## Run the six-minute demo

Open the site in a modern browser. Start the sidebar clock (or press **T**), then follow the six steps: What (45s), Why (45s), Connect (90s), Use (90s), Govern (60s), Close (30s). Arrow keys navigate between steps. Mark steps rehearsed, answer the quick checks, and prepare the pre-flight checklist.

The connection walkthrough is an illustration, not a live app capture. The prompt player uses labeled sample tools and results; it does not call Copilot. Copy a prompt into a supported Copilot client to run it with a real connection. **Ask Copilot is unavailable on this static site.**

Customer Q&A, the cheat sheet, connector directory and source links are available independently of the timed run. The directory contains 51 verified connectors and their public MCP URLs as of the check date; category groupings are editorial.

Serve the root directory with any static HTTP server to preview locally. Assets use relative URLs and navigation uses hash routes, so the site works under a GitHub Pages project sub-path. No build step, package installation or backend is required.

## Privacy

Progress, preferences, quiz answers, checklists and timer state are stored in browser localStorage. Added or pasted screenshots are stored in browser IndexedDB and never uploaded by this site. Use only public, non-sensitive screenshots. Browser storage is per browser/device and can be removed by clearing site data; private browsing or storage restrictions may prevent persistence.

The site uses bundled fonts and icons, no CDN, no analytics, no remote AI and no API connections. Opening a source link intentionally navigates to that external public website; the demo itself does not fetch those websites.

## Sources

- [Copilot connectors](https://docs.github.com/en/copilot/concepts/customizations/copilot-connectors)
- [Supported Copilot connectors](https://docs.github.com/en/copilot/reference/supported-connectors)
- [Customizing the GitHub Copilot app](https://docs.github.com/en/copilot/how-tos/github-copilot-app/customize-github-copilot-app)
- [Model Context Protocol](https://docs.github.com/en/copilot/concepts/customizations/mcp)
- [MCP server usage in your company](https://docs.github.com/en/copilot/concepts/enterprise/mcp-management)
- [Configuring an MCP server allowlist](https://docs.github.com/en/copilot/how-tos/administer-copilot/manage-mcp-usage/configure-enterprise-allowlist)
- [Repository-level MCP configuration](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/configure-mcp-servers)
- [Supported surfaces for Copilot policies](https://docs.github.com/en/copilot/reference/supported-surfaces-for-policies)

## Credits and notices

The visual design is adapted from the public [RizzosDemoOrg/ghe-academy](https://github.com/RizzosDemoOrg/ghe-academy) project, which has no declared license. The repository owner confirmed they are authorized to publish the adapted design. This statement is not a legal guarantee.

Third-party components retain their own licenses:

- Mona Sans and Mona Sans Mono: SIL Open Font License 1.1, included in [OFL.txt](OFL.txt).
- Primer Octicons: MIT, included in [OCTICONS-LICENSE.txt](OCTICONS-LICENSE.txt).

GitHub and service names are used descriptively; no affiliation or endorsement is implied. This repository contains only the static presenter guide and notices, not Copilot SDK or runtime code.
