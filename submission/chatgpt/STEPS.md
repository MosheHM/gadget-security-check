# ChatGPT directory submission: steps that need the owner's OpenAI account

Everything else (package, listing text, review cases, privacy policy, terms, domain-verification route, screenshots) is already prepared in this folder. Official process: [Submit plugins](https://developers.openai.com/plugins/deploy/submission), [Plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines), [App review](https://developers.openai.com/plugins/deploy/app-review), [Connect and test](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt).

0. **Before the steps below: redeploy the server.** The UI-resource `domain`/CSP metadata, the CVE-relevance fix and the private-URL error in this commit are server-side. The OpenAI tool scan reads the live server, so production must run this commit before step 4.
1. **Verify your identity.** In [organization settings](https://platform.openai.com/settings/organization/general), complete individual verification (or business verification to publish under a company name). The directory shows the verified name. You must be an organization owner, or have **Apps Management Write** ([roles](https://platform.openai.com/settings/organization/people/roles)). Use a project with global data residency.
2. **Test in ChatGPT and record the demo video.** In ChatGPT, open Plugins → **+** → **Add custom MCP server**. Name: Gadget Security Check. URL: `https://aliexpress-security-mcp.vercel.app/mcp`. Authentication: none. Select **Create as a plugin**. In a new chat, run the 5 positive and 3 negative prompts from [TEST_CASES.md](TEST_CASES.md) while screen-recording. Upload the recording somewhere reviewers can open without signing in (for example an unlisted YouTube video) and keep the link.
3. **Upload the ZIP.** Open [Plugins](https://platform.openai.com/plugins) → **Upload new or existing plugin** → choose your verified developer identity → **Upload plugin** → `gadget-security-check-chatgpt-plugin.zip` from this folder. Check **Metadata & Skills** for issues.
4. **Domain verification.** Open **MCPs** → select `gadget-security-check` → **Connect**. Copy the challenge token the portal shows and send it to the bot. The bot sets `OPENAI_APPS_CHALLENGE` on Vercel, redeploys, and confirms `https://aliexpress-security-mcp.vercel.app/.well-known/openai-apps-challenge` returns the token. Then finish **Connect** and wait for the tool scan (6 tools).
5. **Review details.** In **Metadata & Skills** → **Review information → Review details**: paste the demo video link, check the imported test cases, leave reviewer credentials empty (no sign-in), and select **Save details**.
6. **Submit for review.** Select the draft → **Submit for review** → accept the policy attestations. Feedback comes by email.
7. **Publish** after approval (you choose when).

## Decisions for the owner

- **Listing name.** The package uses the neutral name *Gadget Security Check* (`gadget-security-check`), because guideline 1.1 forbids implying affiliation through someone else's trademark, and 1.3 forbids "MCP" or "Plugin" in the name. The package `name` can't be changed after publishing. To use another name, change `packages/chatgpt/plugin.json` and rebuild before step 3.
- **Category.** `Security` (one of the dashboard categories). `Shopping` is not an accepted category.

## Known review risks

- Guideline 3.5 (no unauthorized scraping, no circumventing access controls): the server makes one plain request to a product page the user supplied, has no headless browser on the hosted instance, and doesn't solve bot checks. This is described in [TERMS.md](../../TERMS.md) and [PRIVACY.md](../../PRIVACY.md).
- Marketplace links such as AliExpress often answer the hosted server with a bot check, so the result is URL-only with low confidence. The default prompts and test cases therefore use pasted listings and a public product page, which return reliable results (guideline 1.2).
