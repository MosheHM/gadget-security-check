# ChatGPT directory submission: steps that need the owner's OpenAI account

Everything else (package, listing text, review cases, privacy policy, terms, domain-verification route, screenshots) is already prepared in this folder. Official process: [Submit plugins](https://developers.openai.com/plugins/deploy/submission), [Plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines), [App review](https://developers.openai.com/plugins/deploy/app-review), [Connect and test](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt).

0. **Server:** production already runs the code in this package at `https://gadget-security-check.vercel.app/mcp` (the older host `aliexpress-security-mcp.vercel.app` is kept as an alias).
1. **Verify your identity.** In [organization settings](https://platform.openai.com/settings/organization/general), complete individual verification (or business verification to publish under a company name). The directory shows the verified name. You must be an organization owner, or have **Apps Management Write** ([roles](https://platform.openai.com/settings/organization/people/roles)). Use a project with global data residency.
2. **Test in ChatGPT and record the demo video.** In ChatGPT, open Plugins → **+** → **Add custom MCP server**. Name: Gadget Security Check. URL: `https://gadget-security-check.vercel.app/mcp`. Authentication: none. Select **Create as a plugin**. In a new chat, run the 5 positive and 3 negative prompts from [TEST_CASES.md](TEST_CASES.md) while screen-recording. Upload the recording somewhere reviewers can open without signing in (for example an unlisted YouTube video) and keep the link.
3. **Upload the ZIP.** Open [Plugins](https://platform.openai.com/plugins) → **Upload new or existing plugin** → choose your verified developer identity → **Upload plugin** → `gadget-security-check-chatgpt-plugin.zip` from this folder. Check **Metadata & Skills** for issues.
4. **Domain verification.** Open **MCPs** → select `gadget-security-check` → **Connect**. Copy the challenge token the portal shows and send it to the bot. The bot sets `OPENAI_APPS_CHALLENGE` on Vercel, redeploys, and confirms `https://gadget-security-check.vercel.app/.well-known/openai-apps-challenge` returns the token. Then finish **Connect** and wait for the tool scan (6 tools).
5. **Review details.** In **Metadata & Skills** → **Review information → Review details**: paste the demo video link, check the imported test cases, leave reviewer credentials empty (no sign-in), and select **Save details**.
6. **Submit for review.** Select the draft → **Submit for review** → accept the policy attestations. Feedback comes by email.
7. **Publish** after approval (you choose when).

## Decisions for the owner

- **Listing name.** Decided: *Gadget Security Check* (`gadget-security-check`). It has no store name in it (guideline 1.1) and no "MCP" or "Plugin" (1.3). The package `name` can't be changed after publishing. The descriptions do name AliExpress, Amazon, Temu, eBay, Shein, Banggood and Wish as example sources, with a clear no-affiliation statement. Reviewers can still object to store names in a description (guideline 1.1); if so, remove the store list from `plugin.json` and re-upload.
- **Category.** `Security` (one of the dashboard categories). `Shopping` is not an accepted category.

## Known review risks

- Guideline 3.5 (no unauthorized scraping, no circumventing access controls): the server makes one plain request to a product page the user supplied, has no headless browser on the hosted instance, and doesn't solve bot checks. This is described in [TERMS.md](../../TERMS.md) and [PRIVACY.md](../../PRIVACY.md).
- Marketplace links such as AliExpress often answer the hosted server with a bot check, so the result is URL-only with low confidence. The default prompts and test cases therefore use pasted listings and a public product page, which return reliable results (guideline 1.2).
