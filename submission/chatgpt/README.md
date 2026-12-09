# ChatGPT directory submission materials

| File | What it is |
|---|---|
| [STEPS.md](STEPS.md) | The steps that need the owner's OpenAI account, in order, with links |
| [FIELDS.md](FIELDS.md) | Every listing and review field value |
| [TEST_CASES.md](TEST_CASES.md) | The 5 positive and 3 negative review cases, with observed results |
| `gadget-security-check-chatgpt-plugin.zip` | The package to upload (built by `npm run build:chatgpt`) |
| [screenshots/](screenshots/) | Score card renders from real tool results (positive cases 1-3) |
| [verify/](verify/) | Scripts that ran the cases and rendered the screenshots, plus raw results |

`verify/live/` holds the tool results from the production server (`https://gadget-security-check.vercel.app/mcp`, v0.4.0, 9 December 2026). `verify/prod-check.mjs` is the production smoke check (initialize, 6 tools, score, Shelly fix, private-URL refusal).

Re-run:

```bash
node submission/chatgpt/verify/run-cases.mjs https://gadget-security-check.vercel.app/mcp submission/chatgpt/verify/live
node submission/chatgpt/verify/screenshots.mjs https://gadget-security-check.vercel.app/mcp submission/chatgpt/verify/live submission/chatgpt/screenshots 1-carplay 2-camera 3-shelly-url
node submission/chatgpt/verify/prod-check.mjs https://gadget-security-check.vercel.app
```
