# Other directories (lower priority)

| Target | Method | Notes |
|---|---|---|
| Kiro registry | Form at https://kiro.dev/registry/submit/ | Repo URL + the install config from `docs/INSTALL.md`. The README already has an Add-to-Kiro button. |
| Gemini CLI extensions gallery | Nothing to submit. Auto-indexed from GitHub repos with the topic `gemini-cli-extension` and a root `gemini-extension.json` | Done: topic set and manifest added. It can take a day or so to show up at https://geminicli.com/extensions/. |
| skills.sh / `npx skills add` | Nothing to submit. The repo now has `skills/product-security-check/SKILL.md`; `npx skills add MosheHM/gadget-security-check` installs it, and the leaderboard is fed by install telemetry | |
| Anthropic skills / Claude plugin directory | Pending in the Claude submission | Leave as is. |
| LobeHub MCP marketplace | Import/submit at https://lobehub.com/mcp (GitHub repo URL) | Verify the form; it also auto-ingests some registries. |
| mcp.so | Free: comment on the intake issue. Paid: $39 form | Do not pay without Mosh's explicit approval. Nothing new posted. |
| npm (`gadget-security-check`) | `npm login && npm publish` from a clone | Name is free as of 10 Dec 2026. Needs Mosh's npm account (2FA). After publishing, add the `packages` block to `server.json` (see `docs/PUBLISHING.md`) and bump the registry entry. Unlocks `npx -y gadget-security-check` for every stdio-only client. |
| PyPI | Not needed | The server is TypeScript; `uvx` users can use the hosted URL. |
| A2A agent card | Deferred | A card describes an agent that takes tasks; this is a tool server. Publishing a card without a real A2A endpoint would be misleading. |
| Product Hunt | https://www.producthunt.com/posts/new (needs Mosh's account) | See `product-hunt.md`. |
