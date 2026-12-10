# punkpeye/awesome-mcp-servers (the biggest list; synced with the Glama directory)

- Method: fork -> edit `README.md` -> pull request. Guide: https://github.com/punkpeye/awesome-mcp-servers/blob/main/CONTRIBUTING.md
- Requirement: the PR must include a backlink to the Glama listing. The repo README now has the Glama card (`## Listings`), and the PR description must say so.
- Listing already exists: https://glama.ai/mcp/servers/MosheHM/gadget-security-check (shows the old name until Glama re-syncs; claim it with the Claim button, signed in as MosheHM, `glama.json` is already in the repo).
- Section: `### 🔒 Security`, add one line, alphabetical order by repo path within the section.
- Legend: 📇 TypeScript, ☁️ cloud service (the hosted endpoint), 🏠 local service (stdio from a clone).

## Line to add

```markdown
- [MosheHM/gadget-security-check](https://github.com/MosheHM/gadget-security-check) [![MosheHM/gadget-security-check MCP server](https://glama.ai/mcp/servers/MosheHM/gadget-security-check/badges/score.svg)](https://glama.ai/mcp/servers/MosheHM/gadget-security-check) 📇 ☁️ 🏠 - Scores consumer gadgets from AliExpress, Amazon, Temu, eBay and more for security risk (0-100) and cross-references live CVEs from NVD, CIRCL, GitHub advisories and CISA KEV. Hosted endpoint, no key needed.
```

## PR title and description

Title: `Add MosheHM/gadget-security-check (Security)`

```
Adds Gadget Security Check, an MIT-licensed MCP server that scores cheap consumer gadgets
(cameras, smart plugs, CarPlay dongles...) for security risk and cross-references live CVEs.

- Repo: https://github.com/MosheHM/gadget-security-check
- Glama listing: https://glama.ai/mcp/servers/MosheHM/gadget-security-check
- Backlink: the repo README has a "Listings" section with the Glama card linking to the listing.
- Also in the official MCP Registry: io.github.MosheHM/gadget-security-check
```

Who submits: Mosh (his GitHub account) or me with his explicit go-ahead. Do this after the Glama claim, so the listing shows the new name and a score.

## awesome-remote-mcp-servers (optional second list)

Stricter: needs a Glama *connector* listing (https://glama.ai/mcp/connectors) and a link from a website page back to it, and CI performs an MCP `initialize` against the URL. Not worth it until Glama and the main list are done.
