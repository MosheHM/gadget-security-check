---
name: product-security-check
description: Estimate the security risk of a consumer electronics or IoT product sold on AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish or a similar marketplace. Use when the user shares a product link, pastes a listing, or asks whether a device (camera, baby monitor, CarPlay dongle, GPS tracker, TV box, smart lock, Bluetooth speaker) is safe, has vulnerabilities, or is a privacy risk.
license: MIT
---

# Product security check

Use the **gadget-security-check** tools to give the user a clear, evidence-based security risk score for a marketplace electronics product.

## When to use

- The user shares a product link from AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish or a similar marketplace.
- The user pastes a listing title or specifications for an electronic or IoT device.
- The user asks things like "Is this camera safe?", "Does this dongle have security issues?", "Any CVEs for brand X model Y?"

Do not use it for non-electronic goods, or when the user only wants price or shipping comparisons.

## How to use

1. **Score the product.** Call `score_product`:
   - If you have a link, pass it as `url`.
   - If the user pasted details, pass `title` and `description` (plus `specs` when available).
   - If fetching the link fails (anti-bot pages are common), ask the user to paste the title and specifications, then call `score_product` again with those fields.
2. **Look up known vulnerabilities.** When a brand, model, chipset or SDK is known, call `search_vulnerabilities` with that query. Mention fresh high/critical CVEs and anything listed in CISA KEV.
3. **Read the score card.** Report the result in this order:
   - Score (0-100) and risk level.
   - Product category that was detected.
   - Top risk signals, with a short "why it matters".
   - Live CVE matches, if any.
   - Practical mitigations (e.g. isolate on a guest network, change default passwords, disable cloud features, update firmware).

## Rules

- The score is a **heuristic estimate based on listing text and public CVE data**, not a penetration test. Say so in one short sentence.
- Never invent CVEs, scores or product details. If data is missing, say what is missing.
- Keep the answer short and practical. Lead with the score and the most important risk.
