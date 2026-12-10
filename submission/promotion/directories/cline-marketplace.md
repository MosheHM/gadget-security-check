# Cline MCP Marketplace

- Method: open a GitHub issue on https://github.com/cline/mcp-marketplace (use their "MCP server submission" template if the issue form offers one; I could not load the template from here, so verify the fields on the page).
- Logo: [`cline-logo-400x400.png`](cline-logo-400x400.png) (400x400 PNG, as the marketplace requires).
- Issue title: `Add Gadget Security Check`
- Body:

```
GitHub repo URL: https://github.com/MosheHM/gadget-security-check
Reason for adding: Lets Cline check whether a cheap gadget (camera, smart plug, CarPlay dongle...)
is a security risk before the user buys or installs it: 0-100 score, documented red flags, live CVEs
(NVD, CIRCL, GitHub advisories, CISA KEV). MIT licensed, read-only tools.
Install: remote Streamable HTTP, no auth, no API key.
  {"mcpServers": {"gadget-security-check": {"url": "https://gadget-security-check.vercel.app/mcp", "type": "streamableHttp"}}}
I tested that Cline can set it up from the README: see docs/INSTALL.md (not yet tested in Cline by the author; do this first).
Logo: attached (400x400 PNG).
```

Test the Cline config before filing (Cline is a VS Code extension; the author has not run it there).
