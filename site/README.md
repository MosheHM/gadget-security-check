# Gadget Security Check: website

Marketing site for [Gadget Security Check](https://github.com/MosheHM/gadget-security-check). Next.js (App Router) + Tailwind CSS 4, with a [Remotion](https://www.remotion.dev) Player in the hero.

```bash
cd site
npm ci
npm run dev            # http://localhost:3000
npm run lint && npm run typecheck && npm run build
```

## The hero animation

`remotion/ScanDemo.tsx` is a normal Remotion composition (1080×1080, 30 fps, 14 s loop). The page embeds it with `@remotion/player` (`components/DemoPlayer.tsx`), lazy-loaded after the page is idle, paused when off-screen, and never auto-started when the visitor prefers reduced motion. A pre-rendered poster (`public/poster.webp`) paints first.

The data in the animation is real: `remotion/demo-data.ts` records the response of the live server for the CarPlay example (score 74, high) and the CVEs it returned for the vendor.

```bash
npm run remotion:studio                         # edit the composition interactively
npm run render:poster                           # public/poster.png (re-export to webp) and public/og.png
npm run render:video                            # ../submission/promotion/gadget-security-check-demo.mp4
npm run render:gif                              # needs ffmpeg, from the MP4
```

Remotion is free for individuals and companies of up to three people; larger companies need a license (https://www.remotion.dev/license).

## Other notes

- `lib/install.ts` holds the one-click links and config snippets (mirrors `docs/INSTALL.md`).
- `lib/heuristics-data.json` is generated from the server's `src/heuristics.ts` (categories, issue titles, signals).
- The "try it" box calls `POST https://gadget-security-check.vercel.app/v1/score_product` from the browser (the API sends `Access-Control-Allow-Origin: *`; it is public, read-only and rate-limited).
- No cookies, analytics or third-party scripts.
