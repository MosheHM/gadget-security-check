# 30-second demo video script (draft)

Format: screen recording, 16:9 and a 9:16 crop for Reels/Shorts/X. Voice-over in English (or Mosh's cloned Hebrew voice for a Hebrew cut, see `say.sh` on the box). Captions on. Music: quiet, no lyrics.

| Time | Screen | Voice-over |
|---|---|---|
| 0-3s | Marketplace listing of a $15 wireless CarPlay adapter, price highlighted | "Fifteen dollars. Looks like a bargain." |
| 3-7s | Cursor (or Claude) chat. User pastes the link: "Is this safe to plug into my car?" | "Before you buy, ask your AI." |
| 7-10s | Tool call `score_product` running | |
| 10-18s | The score card appears: 88 / 100 HIGH, red flag "Unsigned firmware over Wi-Fi", "Shared hard-coded credentials" | "Gadget Security Check scores it: high risk. Unsigned firmware, shared hard-coded passwords." |
| 18-23s | Scroll to live CVEs (CISA KEV badge) and the mitigation line | "With live CVEs and what to do about it." |
| 23-27s | README with the one-click install buttons, then the terminal line `claude mcp add --transport http ...` | "Free, open source, one click in Cursor, VS Code, Claude and more." |
| 27-30s | Logo + `github.com/MosheHM/gadget-security-check` | "Gadget Security Check. Link below." |

Capture notes: use the production URL, a title that returns a stable result (the CarPlay example in `examples/3-apps-host-carplay.json`), and the real score card (`examples/screenshot-mcp-apps.png` shows the final frame). Do not show store logos large; keep the not-affiliated line in the description.
