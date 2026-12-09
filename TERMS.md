# Terms of Service

_Last updated: 9 December 2026_

These terms cover the public hosted instance of Gadget Security Check at `https://gadget-security-check.vercel.app` (the "Service", also reachable at the older alias `aliexpress-security-mcp.vercel.app`), operated by Moshe Haim Makies ("the maintainer"), and the ChatGPT, Claude and other client packages that connect to it. The source code is licensed separately under the [MIT License](LICENSE). If you self-host it, these terms don't apply to your deployment.

## What the Service does

The Service gives an automated, heuristic security risk estimate for consumer electronics and IoT products, based on product text you provide (a listing URL, or pasted title and specs) and on public vulnerability databases (NVD, CIRCL, GitHub Advisory Database and CISA KEV). It is read-only: it doesn't buy, sell, sign in to marketplaces, or change anything on your behalf.

## No warranty

Scores, risk signals and CVE matches are informational estimates, not a security audit, certification or purchase advice. They can be incomplete or wrong (for example, when a product page can't be read, or when public databases are missing data). The Service is provided "as is", without warranty of any kind, as stated in the MIT License. You decide what to buy and how to secure your devices.

## Acceptable use

You agree not to:

- use the Service to attack, scan or gain unauthorized access to any system or device, or to develop exploits against devices you don't own or aren't authorized to test;
- submit URLs to private networks, internal services or systems you aren't authorized to access (the Service blocks these);
- overload the Service or get around its rate limits;
- submit content you don't have the right to share, or personal data about other people.

The Service only reads the single page you point it to, the same way a browser would. It doesn't log in, solve bot checks, or bypass access controls. When a site refuses the request, the Service falls back to the text you supply.

## Availability

The Service is free, runs on best-effort infrastructure, and may be rate-limited, changed or discontinued at any time without notice.

## Privacy

See the [Privacy Policy](PRIVACY.md).

## Trademarks

AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish and other store and brand names are trademarks of their respective owners. They are used only to say which product pages the Service can read. This project is independent and isn't affiliated with, endorsed by, or sponsored by any of these stores, their parent companies or any brand it mentions.

## Liability

To the maximum extent permitted by law, the maintainer isn't liable for any damages arising from your use of the Service or its results.

## Changes

These terms may be updated. Changes are published in this file in the GitHub repository, and the date above is updated.

## Contact

Open an issue at <https://github.com/MosheHM/gadget-security-check/issues>.
