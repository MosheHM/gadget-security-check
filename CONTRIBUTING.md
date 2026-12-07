# Contributing

Thanks for helping make cheap electronics a little less scary! Contributions are welcome: new heuristics, research references, fetchers and UI improvements.

## Ground rules

1. **Evidence first.** Every new heuristic must cite a **verifiable public source**: CVE/NVD record, CISA advisory, vendor bulletin, conference talk or researcher write-up. Add it to `REFERENCES` in `src/heuristics.ts` with its date, and to `RESEARCH.md`. Never invent CVE ids or numbers.
2. **No secrets.** Never commit `.env`, API keys or tokens, and never print them. Configuration is environment-only. Use `redact()` for any string that may contain a secret.
3. **Read-only.** Tools must stay side-effect free (`readOnlyHint: true`).
4. **Be fair.** Scores describe documented risk patterns for a product class. Wording must not claim that a specific seller or unit is malicious.

## Development

```bash
npm ci
npm run build
npm run test:http      # fast, used in CI
npm test               # full: stdio smoke (live sources + a real AliExpress URL), HTTP, UI render (needs Chrome)
```

- `src/heuristics.ts`: categories, signals, components, live rules and references. **Most contributions only touch this file.**
- `src/scoring.ts`: the engine. Check `breakdown[]` in tool output to see what each rule contributed.
- `src/vulnSearch.ts`: live CVE sources. Each source must fail independently and be cached.
- `src/mcp.ts`: tool and resource registration. `src/http.ts`: HTTP transport.

### Adding a heuristic

1. Add the reference to `REFERENCES` (id, title, url, date).
2. Add or extend a `CATEGORIES[].issues` entry, or add a `SIGNALS` rule with `patterns` (regex strings), a `weight` and `refs`.
3. If the rule names a component with a CVE history (SDK, chipset, platform), add it to `COMPONENTS` so the live cross-reference picks it up.
4. Run `npm test` and include the before/after score in your PR description.

## Pull requests

- Keep PRs focused, and use English for code and comments.
- CI must pass (build + HTTP transport tests on Node 20/22 + Docker build).
- For security issues in this project itself, see [SECURITY.md](SECURITY.md). Please don't open a public issue.
