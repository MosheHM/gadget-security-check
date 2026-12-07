# Security policy

## Reporting a vulnerability in this project

Please report vulnerabilities in **aliexpress-security-mcp itself** privately, through GitHub's **"Report a vulnerability"** button (Security → Advisories) on this repository. Don't open a public issue. You should get an answer within 7 days.

## Scope notes

- The server's tools are read-only. The hosted demo has no authentication by design and is rate-limited.
- Keys are environment-only and must never appear in logs or tool output. A leak path counts as a vulnerability.
- Vulnerabilities in **products scored by this tool** are out of scope here. Report those to the vendor, CISA or CERT/CC.
