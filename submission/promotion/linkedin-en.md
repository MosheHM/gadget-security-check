# LinkedIn post, English (draft: do not post without Mosh's approval)

**I built a free tool that tells your AI assistant whether a cheap gadget is safe to plug in.**

Cheap Wi-Fi cameras, baby monitors, smart plugs and wireless CarPlay dongles from online marketplaces keep showing up in security advisories: hard-coded passwords, firmware updates with no signature check, cloud back-ends shared by a million devices.

So I built **Gadget Security Check**, an open-source MCP server. Give your AI assistant a product link from AliExpress, Amazon, Temu, eBay or any other shop, and it returns:

- a 0-100 security risk score
- the documented red flags, with practical mitigations and references
- live CVEs for the brand, chipset and companion app (NVD, CIRCL, GitHub advisories, CISA KEV)

It works in Claude, ChatGPT, Cursor, VS Code with Copilot, Codex, Gemini CLI and any other MCP client. There is a free hosted endpoint, so there is nothing to install or sign up for.

It is a heuristic estimate, not a lab test, and I say so in every answer. It is read-only, stores nothing about you, and is not affiliated with any store.

Try it, break it, tell me which devices I should add next:
https://github.com/MosheHM/gadget-security-check

#MCP #CyberSecurity #IoT #OpenSource #AI #InfoSec
