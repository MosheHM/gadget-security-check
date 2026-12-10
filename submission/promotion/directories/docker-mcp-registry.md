# Docker MCP Catalog (docker/mcp-registry)

- Method: fork https://github.com/docker/mcp-registry, add the folder `servers/gadget-security-check/` with the three files prepared in [`docker-mcp-registry/gadget-security-check/`](docker-mcp-registry/gadget-security-check/) (`server.yaml`, `tools.json` = `[]`, `readme.md`), open a PR. CI validates it; a Docker team member reviews. Their guide: https://github.com/docker/mcp-registry/blob/main/CONTRIBUTING.md (section "Adding a Remote MCP Server"). License must be permissive (ours is MIT).
- Optional local test (needs Docker Desktop and Task): `task catalog -- gadget-security-check`, then `docker mcp catalog import $PWD/catalogs/gadget-security-check/catalog.yaml`, `docker mcp server enable gadget-security-check`.
- PR title: `Add gadget-security-check (remote)`
- PR description:

```
Adds Gadget Security Check, a remote (streamable-http, no auth) MCP server that scores consumer
gadgets for security risk and cross-references live CVEs. MIT licensed, read-only tools.
Repo: https://github.com/MosheHM/gadget-security-check
Endpoint: https://gadget-security-check.vercel.app/mcp
```

A local-image entry (`type: server` with `image: ghcr.io/moshehm/gadget-security-check`) is possible after the first `v*` tag publishes the GHCR image (workflow `.github/workflows/docker.yml`); the remote entry is simpler and enough.
