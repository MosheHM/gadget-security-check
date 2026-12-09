# Security problems in cheap marketplace electronics (AliExpress & co.): research brief

_Compiled 7 Dec 2026 for the `gadget-security-check` scorer. Every source below was opened or found through web search while this was written. CVE IDs appear only where an advisory, CVE record or the original researcher confirmed them. Each section ends with the heuristic it feeds in `src/heuristics.ts`._

## TL;DR

1. **Most problems repeat across product categories.** The same white-label firmware and the same P2P/cloud SDKs ship under dozens of brand names. So one vulnerable SDK or reference firmware means millions of devices are affected (iLnkP2P, Kalay, Eken, BADBOX).
2. **The worst cases are devices that run their own Wi‑Fi hotspot or a P2P cloud**: CarPlay dongles, dashcams, cameras and trackers. The research keeps finding the same flaws in them:
   - fixed shared passwords
   - an HTTP admin page with no login
   - unsigned firmware updates
   - hardcoded cloud keys
3. **Supply-chain backdoors are real and documented**, not hypothetical. The FBI's BADBOX 2.0 PSA (2025) covers off-brand Android TV boxes, projectors and aftermarket car infotainment units. The T95 TV box was found with malware in its ROM.
4. **Regulation is catching up**, but listings rarely show it. Since April 2024 the UK PSTI rules ban universal default passwords and require a published support period. EU RED 2022/30 applies from 1 Aug 2025.

---

## 1. Wireless CarPlay / Android Auto dongles

| Finding | Source |
|---|---|
| **Mayton AutoPro2 / Lylink (ly2601, Allwinner V831).** GainSec found 9 issues: <ul><li>unauthenticated, **unsigned firmware update over HTTP CGI** (CVSS 8.8–9.8, CWE-494)</li><li>**hardcoded root and Wi‑Fi credentials** shared across the model family (CWE-798)</li><li>DES-crypt root hash</li><li>unauthenticated Bluetooth RFCOMM services</li><li>CarPlay libs that predate the 2025 "AirBorne" patches</li><li>**hardcoded Aliyun STS cloud material**</li><li>`/dev/random` symlinked to urandom</li></ul>The device's hotspot IP is `192.168.1.101`. | [GainSec repo](https://github.com/GainSec/3rdParty-Carplay-AndroidAuto-Dongle-Security-Research) |
| **Herilary C‑4.** <ul><li>Fixed Wi‑Fi password that can't be changed</li><li>no web authentication</li><li>firmware upload checked only by MD5, giving **root in under a minute from Wi‑Fi range**</li><li>default DES root password</li><li>hardcoded Alibaba Cloud key used for log uploads</li><li>`CORS: *`</li><li>counterfeit MFi chip</li><li>everything runs as root, with no firewall</li></ul> | [louis-e, Medium](https://medium.com/@louis-e/from-wi-fi-access-to-root-reverse-engineering-a-50-carplay-dongle-a3fbeeeb0be9) |
| **V851S "Pionray" Android Auto dongle.** ADB is exposed for a few seconds at boot, enough to get a passwordless root shell. | [gxcreator/aa-smartbox-re](https://github.com/gxcreator/aa-smartbox-re) |
| **Carlinkit.** Firmware was only obfuscated tarballs, rooted in 2020. The repacking change in 2021 was defeated in 2025. | [ludwig-v](https://github.com/ludwig-v/wireless-carplay-dongle-reverse-engineering) |

No CVE IDs were confirmed for these dongles. GainSec lists CVE submissions but not assigned IDs, so the scorer cites the writeups instead.

**Heuristic:** category `carplay-dongle`, base 68. Extra signals: the device runs its own hotspot, very low price, no brand.

## 2. IP cameras, baby monitors, video doorbells

| Finding | IDs | Source |
|---|---|---|
| **iLnkP2P (Shenzhen Yunni)**, inside millions of cameras sold as HiChip, VStarcam, Wanscam, SV3C and more: <ul><li>predictable UIDs let attackers enumerate devices</li><li>forged heartbeats enable MITM, which captures plaintext admin credentials and video over the Internet</li></ul>More than 2M devices were affected in 2019 and more than 3.6M by 2020. The vendor never responded. | CVE-2019-11219, CVE-2019-11220 | [Krebs](https://krebsonsecurity.com/2019/04/p2p-weakness-exposes-millions-of-iot-devices/), [Marrapese DEF CON 28](https://media.defcon.org/DEF%20CON%2028/DEF%20CON%20Safe%20Mode%20presentations/DEF%20CON%20Safe%20Mode%20-%20Paul%20Marrapese%20-%20Abusing%20P2P%20to%20Hack%203%20Million%20Cameras%20Ain%27t%20Nobody%20Got%20Time%20for%20NAT.pdf) |
| The **CS2 Network P2P** login-forgery MITM. | CVE-2020-9525 | Marrapese DEF CON 28 (same deck) |
| **ThroughTek Kalay P2P SDK**, used on more than 83M devices: anyone who knows a UID can impersonate the device and steal credentials. Possible RCE, and the binaries run as root without ASLR, NX or canaries. CVSS 9.6/9.8. | CVE-2021-28372, ICSA-21-229-01 | [CISA](https://www.cisa.gov/news-events/ics-advisories/icsa-21-229-01), [Mandiant](https://cloud.google.com/blog/topics/threat-intelligence/mandiant-discloses-critical-vulnerability-affecting-iot-devices) |
| **Hikvision** unauthenticated command injection as root (`PUT /SDK/webLanguage`). Listed in CISA's KEV catalog. | CVE-2021-36260 | [CISA alert](https://www.cisa.gov/news-events/alerts/2021/09/28/rce-vulnerability-hikvision-cameras-cve-2021-36260), [NVD](https://nvd.nist.gov/vuln/detail/cve-2021-36260) |
| **XiongMai cameras and DVRs**: hardcoded Telnet `root/xc3511` that users couldn't change, which powered Mirai and the 2016 Dyn outage. The later "fix" could be bypassed through port 9527. | none | [Krebs](https://krebsonsecurity.com/2016/10/hacked-cameras-dvrs-powered-todays-massive-internet-outage/), [Pen Test Partners](https://www.pentestpartners.com/security-blog/unbrickerbot-xiongmai-fix-mirai-dvr-security-issues-and-fail/) |
| **Eken-made doorbells** (sold as Eken, Tuck, Fishbot and others on Amazon and Temu): <ul><li>takeover through re-pairing</li><li>still images exposed to anyone with the serial number</li><li>home IP and SSID leaked</li><li>no FCC ID</li></ul>Fixed in firmware 2.4.1. | none | [Consumer Reports](https://www.consumerreports.org/home-garden/home-security-cameras/video-doorbells-sold-by-major-retailers-have-security-flaws-a2579288796/) |

**Heuristic:** category `camera`, base 60. Signals:
- **+10** when the listing names a P2P app (CamHi, V380, iCSee, YCC365, CloudEdge, XMEye and so on)
- **+8** for XiongMai or HiSilicon
- **+4** for Hikvision or Dahua (grey-market firmware)
- **−6** when RTSP/ONVIF is supported, because local operation is possible

## 3. GPS trackers and kids' smartwatches

| Finding | IDs | Source |
|---|---|---|
| **MiCODUS MV720**: <ul><li>hardcoded master API password (`7DU2DJFDR8321` in the Android app)</li><li>unauthenticated SMS commands</li><li>default PIN `123456`</li></ul>Together these allow live tracking and **remote fuel cut-off** of any vehicle. CVSS 9.8. | CVE-2022-2107, CVE-2022-2141 (+ CVE-2022-2199, CVE-2022-34150, CVE-2022-33944) | [CISA ICSA-22-200-01](https://www.cisa.gov/news-events/ics-advisories/icsa-22-200-01), [Bitsight report](https://www.bitsight.com/sites/default/files/2022-07/MiCODUS-GPS-Report-Final.pdf) |
| **T8 Mini-type trackers (Shenzhen i365)**: about 600k devices with password `123456`, predictable IMEI-derived IDs and plain HTTP. They also had commands for eavesdropping, SMS abuse and malicious firmware. | none | [Ars Technica / Avast](https://arstechnica.com/information-technology/2019/09/600000-gps-trackers-for-people-and-pets-are-using-123456-as-a-password/) |
| **Kids' smartwatches (Gator, Viksfjord)**: account takeover with only the IMEI, location spoofing, and **unencrypted location sent to China**. The flaws were still there at the retest. | none | [Norwegian Consumer Council #WatchOut](https://www.forbrukerradet.no/side/significant-security-flaws-in-smartwatches-for-children/) |

**Heuristic:** category `gps-tracker`, base 66. Signals:
- **+8** for safety-critical remote functions (fuel cut-off, remote listening)
- **+4** for an SMS command channel
- **+4** when the product targets children or the elderly

## 4. Dashcams

**Black Hat Asia 2025, "DriveThru Car Hacking".** Researchers found that 14 of 15 brands shared identical default Wi‑Fi passwords. The cameras exposed HTTP, FTP, Telnet, RTSP and vendor APIs (for example port 7777 file listings), so video, audio and GPS could be pulled from nearby. They compromised 11 of 40 dashcams in field tests. Source: [whitepaper PDF](https://i.blackhat.com/Asia-25/Asia-25-Chen-Drive-Thru-Car-Hacking-wp.pdf).

**Heuristic:** category `dashcam`, base 55, plus **+5** for a hotspot.

## 5. Android TV boxes, projectors, AOSP tablets, aftermarket head units

| Finding | Source |
|---|---|
| **BADBOX 2.0.** Millions of off-brand AOSP devices (TV boxes, projectors, car infotainment, picture frames) are backdoored before sale or at first boot. They become residential proxies and ad-fraud bots. Traffic was seen from 222 countries, and EFF notes the devices are sold on Amazon and AliExpress. The FBI's listed indicators are:<ul><li>"unlocked" or free-content boxes</li><li>devices not certified by Play Protect</li><li>unknown brands</li><li>having to disable Play Protect</li></ul> | [FBI PSA I-060525-PSA](https://www.fbi.gov/investigate/cyber/alerts/2025/home-internet-connected-devices-facilitate-criminal-activity), [HUMAN Satori](https://www.humansecurity.com/learn/blog/satori-threat-intelligence-disruption-badbox-2-0/), [EFF](https://www.eff.org/deeplinks/2025/06/fbi-warning-iot-devices-how-tell-if-you-are-impacted) |
| **T95 box (Allwinner H616).** Malware was found in the ROM (Corejava downloader, botnet C2), and a component injected into system_server survived removal. | [BleepingComputer](https://www.bleepingcomputer.com/news/security/android-tv-box-on-amazon-came-pre-installed-with-malware/), [DesktopECHO/T95-H616-Malware](https://github.com/DesktopECHO/T95-H616-Malware) |

**Heuristic:** category `tv-box`, base 72. Signals: **+14** for the FBI's "unlocked / free channels" indicator, and **+6** for the H616/H618/RK3328 SoC family.

## 6. Smart plugs, bulbs, hubs

| Finding | IDs | Source |
|---|---|---|
| **Tuya-Convert (35C3).** Tuya's provisioning (SmartConfig) was unencrypted, and the OTA path could be redirected. Anyone in Wi‑Fi range could flash arbitrary firmware onto ESP-based plugs and bulbs. It was patched in 2019, but the white-label cloud dependency remains. | none | [tuya-convert](https://github.com/ct-Open-Source/tuya-convert), [35C3 talk](https://media.ccc.de/v/35c3-9723-smart_home_-_smart_hack) |
| **TP-Link Tapo L530E bulb.** The app didn't authenticate the bulb, so an attacker could impersonate it and steal Wi‑Fi and app credentials. Fixed in fw 1.2.4. | CVE-2023-38906 | [BleepingComputer](https://www.bleepingcomputer.com/news/security/tp-link-smart-bulbs-can-let-hackers-steal-your-wifi-password/), [Univ. Catania paper](https://www.dmi.unict.it/giamp/smartbulbscanbehackedtohackintoyourhousehold/) |
| **Hidden comms in supply-chain hardware.** Reuters (May 2025) reported undocumented cellular radios found in some Chinese-made solar inverters and batteries. | none | [Reuters](https://www.reuters.com/sustainability/climate-energy/ghost-machine-rogue-communication-devices-found-chinese-inverters-2025-05-14/) |

**Heuristic:**
- Base scores: `smart-plug` 42, `smart-bulb` 38, `smart-home-hub` 50.
- **+3** for Tuya / Smart Life.
- **−8** for local-first ecosystems (Matter, Tasmota, ESPHome, Zigbee, Home Assistant).

## 7. USB chargers and cables

**ChoiceJacking (TU Graz, USENIX Security 2025).** A malicious charger spoofs input events to approve USB data access. It worked on 11 phones from 8 vendors and was mitigated in iOS 18.4 and Android 15; vendor Android skins may still be exposed. Source: [USENIX](https://www.usenix.org/conference/usenixsecurity25/presentation/draschbacher).

**Heuristic:** category `usb-charging`, base 25.
- **−10** for charge-only or data-blocking products.
- **+20** when a listing advertises "hidden / spy / keylogger / BadUSB" features.

## 8. Cross-cutting: no security updates, default passwords, regulation

- **UK PSTI Regulations 2023** (in force 29 Apr 2024). Universal or guessable default passwords are banned, and manufacturers must publish a minimum security-update support period. ETSI EN 303 645 provisions 5.1‑1/5.1‑2 and 5.3‑13 can be used to show compliance. Source: [legislation.gov.uk](https://www.legislation.gov.uk/uksi/2023/1007/schedule/2).
- **EU Delegated Regulation 2022/30 (RED Art. 3(3)(d)(e)(f))** applies from 1 Aug 2025. The EN 18031‑1/‑2/‑3 harmonised standards support it. Source: [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32022R0030).

**Heuristic:** every category except USB adds a "no published security-update period" issue. A listing that mentions signed firmware, a support period, ETSI EN 303 645 or EN 18031 gets **−6**. Generic or no-brand listings get **+6**. Known brands with a public update history get **−6**, but the warning about grey-market units still applies.

## 9. Risk classes mapped to examples

| Risk class | Documented examples |
|---|---|
| Unsigned / unauthenticated firmware update | Mayton AutoPro2, Herilary C‑4, Tuya-Convert, T8 Mini (malicious FW command) |
| Hardcoded / default credentials | XiongMai `xc3511`, MiCODUS (CVE-2022-2107), T8 `123456`, dashcams (14/15 brands), CarPlay dongles |
| Open Telnet/SSH/ADB/debug | XiongMai Telnet, V851S ADB at boot, dashcam Telnet/FTP, Allwinner FEL (AutoPro2) |
| HTTP-only admin / no auth | Herilary C‑4 CGI, AutoPro2 BusyBox httpd, MiCODUS API on HTTP :80 |
| Data flows to vendor or China-based clouds | Aliyun keys in CarPlay dongles, Gator watch location to China unencrypted, iLnkP2P/Kalay relays, BADBOX C2 |
| Known CVEs | CVE-2019-11219/11220, CVE-2020-9525, CVE-2021-28372, CVE-2021-36260, CVE-2022-2107/2141, CVE-2023-38906 |
| Supply-chain implants / backdoors | BADBOX/BADBOX 2.0, T95 ROM malware, rogue radios in inverters, counterfeit MFi chips |
| Apps with excessive access | White-label P2P camera apps (UID-only auth), Aiwit (Eken) re-pairing takeover, MiCODUS app shared key |
| No security updates | iLnkP2P never patched; WatchOut retest still vulnerable; PSTI/RED now require support periods |

## 10. Refresh, 7 December 2026: 2025–2026 findings wired into the heuristics

Every item below was checked with live web tools on 7 Dec 2026. Dates are publication dates.
When a finding was seen only in search snippets and its primary page was not opened, the entry says so.
Each item is mapped to a heuristic id in `src/heuristics.ts`.

**CarPlay / Android Auto adapters and head units** (`carplay-airborne`, new category `car-head-unit`)
- **AirBorne / CVE-2025-24132 (Oligo).** The AirPlay SDK and CarPlay plug-in allowed zero-click RCE.
  - Apple's fixes: AirPlay SDK 2.7.1 and CarPlay Communication Plug-in R18.1 (Apr 2025).
  - Oligo's CarPlay follow-up (Sep 2025): few vendors, and no car makers, had shipped the fix.
  - Sources: https://www.oligo.security/blog/pwn-my-ride-exploring-the-carplay-attack-surface ; https://support.apple.com/en-us/122403
- **CarlinKit CPC200-CCPA, CVE-2025-2763 (ZDI-25-179, found by VicOne).** Firmware update packages are not signature-checked, so an attacker gets root. https://www.zerodayinitiative.com/advisories/ZDI-25-179/
- **Pwn2Own Automotive 2026 (Jan 2026).** Alpine and Kenwood aftermarket head units were rooted during the contest. https://www.thezdi.com/blog/2026/1/23/pwn2own-automotive-2026-day-three-results-and-the-master-of-pwn

**Cameras, baby monitors, doorbells** (`cam-shared-cloud-2026`, signal `white-label-cloud-2026`)
- **Meari / CloudEdge (The Verge, May 2026).** About 1.1M white-label cameras and baby monitors were exposed. One MQTT key extracted from the app gave access to the shared platform. https://www.theverge.com/tech/926487/meari-technology-hack-baby-monitor-security-camera
- **Naxclow / "X Smart Home" doorbell sold on Temu (ABGEO, 6 May 2026).**
  - CISA ICSA-26-162-02 (11 Jun 2026) lists 7 CVEs; the vendor did not respond.
  - https://www.abgeo.dev/blog/anyone-can-ring-your-doorbell/
- **EseeCloud (Guangzhou Juan), CISA ICSA-26-288-02 (15 Oct 2026).** Hard-coded credentials in the app and firmware; the vendor did not respond. https://www.cisa.gov/news-events/ics-advisories/icsa-26-288-02
- **Edimax, CVE-2025-1316.**
  - Added to CISA KEV on 19 Mar 2025. The product is end-of-life and will not be patched.
  - Mirai botnets exploit it using the default login admin:1234 (Akamai).
  - https://www.akamai.com/blog/security-research/march-edimax-cameras-command-injection-mirai
- **Other 2026 CISA camera advisories** (VIVOTEK, Milesight, KMW, ZKTeco) confirm the same pattern: hard-coded credentials and command injection.

**GPS trackers and kids' watches** (`gps-platform-2025-26`, signal `tracker-platforms`)
- **SinoTrack, CISA ICSA-25-160-01 / CVE-2025-5484 (Jun 2025).** The default password 123456 plus the device ID is enough to log in. https://www.cisa.gov/news-events/ics-advisories/icsa-25-160-01
- **DEF CON 34 (2026), "Tracking the Trackers".** About 36M devices on the SETracker, SinoTrack and TKSTAR/Thinkrace platforms; 45 CVEs, 19 of them critical. https://cybertalks.org/talks/main-how-we-took-over-36-million-gps-devices
- **Xplora kids' smartwatches at 39C3 (Dec 2025).** Static firmware secrets led to API keys and spoofed locations. https://www.heise.de/en/news/39C3-Vulnerabilities-in-Xplora-smartwatches-endangered-millions-of-children-11126151.html

**Android TV boxes** (`tvbox-2026`, signal `badbox-models`)
- **Vo1d botnet:** about 1.6M Android TV devices (XLab, 2025). https://blog.xlab.qianxin.com/long-live-the-vo1d_botnet/
- **BADBOX 3.0 (HUMAN Satori, 2026).** New backdoors in uncertified AOSP boxes. https://www.humansecurity.com/learn/blog/satori-threat-intelligence-disruption-badbox-3-0-hides-the-largest-ad-fraud-operation-ever-disclosed-inside-infected-tv-boxes/
- **Search snippets only (primary pages not opened):**
  - Google won a default judgment in its BADBOX 2.0 lawsuit (Sep 2025).
  - Google took action in 2026 against Videostrong boxes with the "XCPE" backdoor.
  - These items are not used for scoring on their own.

**Bluetooth audio** (new category `bluetooth-audio`, signal `airoha-chip`)
- **Airoha CVE-2025-20700, -20701 and -20702.**
  - Flaws in the RACE debug protocol and pairing; the bulletin is dated Aug 2025.
  - ERNW published full disclosure in Dec 2025.
  - Affected: chipsets AB156x–AB159x and AB1627, SDK ≤ 5.5.0. Many white-label earbuds and headphones use these chips.
  - https://www.airoha.com/product-security-bulletin/2025 ; https://insinuator.net/2025/12/bluetooth-headphone-jacking-full-disclosure-of-airoha-race-vulnerabilities/

**Smart locks** (new category `smart-lock`, signal `ttlock`)
- **TTLock / Sciener.**
  - DEF CON 34 (2026), "The Ghost Key": the locks accept deleted or unregistered keys.
  - CERT/CC VU#949046: encryption downgrade and arbitrary file upload.
  - https://kb.cert.org/vuls/id/949046

**Platforms and chips** (live `COMPONENTS`)
- **TuyaOpen, CVE-2026-28519 to CVE-2026-28522 (SecMate, Feb 2026).** A LAN DNS heap overflow leads to RCE; fixed in 1.2.1. https://blog.secmate.dev/posts/tuya-arduino-tuyaopen-vulnerabilities-disclosure/
- **ESP32, CVE-2025-27840 (Tarlogic, Mar 2025).** Undocumented HCI commands.
  - Espressif says they are not remotely reachable, and fixed them in ESP-IDF 5.4.1 / 5.3.3 / 5.0.9.
  - The tool shows this as **info only (weight 0)** to avoid hype.
  - https://www.espressif.com/en/news/response_esp32_bluetooth

## 11. Live sources (queried at run time, not frozen in this brief)

| Source | What | Without a key | With a key |
|---|---|---|---|
| NVD API 2.0 (`services.nvd.nist.gov/rest/json/cves/2.0`) | CVEs, CVSS, dates | 5 req / 30 s (server throttles) | `NVD_API_KEY`: 50 req / 30 s |
| CIRCL Vulnerability-Lookup (`vulnerability.circl.lu`) | CVE 5.x + OSV/GHSA + EUVD aggregation, full-text search | ~20 req/min | — |
| GitHub Security Advisories | GHSA for libraries/SDKs | REST, 60 req/h, package-name match only | `GITHUB_TOKEN`: GraphQL |
| CISA KEV JSON feed | known-exploited flag (catalog 2026.12.07, 1,815 entries) | free | — |

How `score_product` uses them:
- It detects components (P2P SDKs, camera platforms, tracker platforms, SoCs, BusyBox/GoAhead, brands) in the full page text.
- It queries up to 4 of them live.
- Each **high/critical CVE published within the last 365 days** adds +3, up to +9 per component.
- Any **CISA KEV** entry adds +8.
- The total live bump is capped at +20.
- When nothing specific is detected, it uses a category-level query (for example "CarPlay") at half weight.

Keyword matches are evidence about the **vendor or component family**, not proof about the exact unit and firmware being sold. The output says this.

## Limitations

- The scorer is a **prior based on product category and listing text**. It does not inspect the actual device.
- A CVE listed in a result belongs to a device family or SDK with similar characteristics. It does not prove the exact product is affected.
- AliExpress usually renders product data client-side or serves bot challenges, so a URL-only result has **low confidence**. Pasting the title and specs improves it.
