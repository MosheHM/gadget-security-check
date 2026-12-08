# ChatGPT directory submission materials

| File | What it is |
|---|---|
| [STEPS.md](STEPS.md) | The steps that need the owner's OpenAI account, in order, with links |
| [FIELDS.md](FIELDS.md) | Every listing and review field value |
| [TEST_CASES.md](TEST_CASES.md) | The 5 positive and 3 negative review cases, with observed results |
| `gadget-security-check-chatgpt-plugin.zip` | The package to upload (built by `npm run build:chatgpt`) |
| [screenshots/](screenshots/) | Score card renders from real tool results (positive cases 1-3) |
| [verify/](verify/) | Scripts that ran the cases and rendered the screenshots, plus raw results |

`verify/local/` holds results from this commit's code with live CVE sources; `verify/live/` holds results from the production deployment before this commit (it still shows unrelated CVEs that the relevance fix removes).

Re-run:

```bash
npm run build && PORT=8917 node dist/server.js --http &
node submission/chatgpt/verify/run-cases.mjs http://127.0.0.1:8917/mcp submission/chatgpt/verify/local
node submission/chatgpt/verify/screenshots.mjs http://127.0.0.1:8917/mcp submission/chatgpt/verify/local submission/chatgpt/screenshots 1-carplay 2-camera 3-shelly-url
```
