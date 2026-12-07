/**
 * heuristics.ts — the ONLY file you need to edit to tune scoring.
 *
 * Everything here is plain data: references, product categories, and
 * keyword "signals". Each entry is traceable to RESEARCH.md.
 *
 * Score model (see scoring.ts):
 *   score = clamp(category.baseScore + Σ signal.weight, 0, 100)
 *   band  = score >= BANDS.high ? "high" : score >= BANDS.medium ? "medium" : "low"
 * Positive weights add risk, negative weights reduce it.
 */

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export interface Reference {
  title: string;
  url: string;
  ids?: string[]; // CVE / advisory ids, only ones verified in RESEARCH.md
}

export interface IssueTemplate {
  id: string;
  severity: Severity;
  title: string;
  explanation: string;
  mitigation?: string;
  refs?: string[]; // keys into REFERENCES
}

export interface Category {
  id: string;
  label: string;
  /** Case-insensitive regex sources matched against title/category/specs/url words. */
  keywords: string[];
  baseScore: number;
  /** Typical, documented issues for the category (always reported when category matches). */
  issues: IssueTemplate[];
}

export interface Signal {
  id: string;
  /** Regex sources (case-insensitive) matched against the combined product text. */
  patterns: string[];
  weight: number;
  /** If set, the signal only applies when the detected category is in this list. */
  categories?: string[];
  /** Issue emitted when weight > 0, or a "positive" note when weight < 0. */
  issue: IssueTemplate;
}

export const BANDS = { medium: 35, high: 65 } as const;

/** Applied when no specific category matched. */
export const DEFAULT_BASE_SCORE = 40;

/** Seller / listing metadata heuristics (see scoring.ts for how they're used). */
export const METADATA_RULES = {
  /** Price below this fraction of the category's typical "floor" price → extra risk. */
  veryCheapUsd: { camera: 12, "carplay-dongle": 18, "gps-tracker": 10, "tv-box": 20, dashcam: 15, "smart-plug": 4, "smart-bulb": 4 } as Record<string, number>,
  veryCheapWeight: 6,
  unknownBrandWeight: 6,
  lowRatingThreshold: 4.5, // store positive-feedback/rating (0–5 scale) below this → risk
  lowRatingWeight: 4,
  /** When the page could not be fetched, we stay conservative: confidence = low. */
};

/* ------------------------------------------------------------------ */
/* References (all verified while writing RESEARCH.md)                 */
/* ------------------------------------------------------------------ */
export const REFERENCES: Record<string, Reference> = {
  gainsec_carplay: {
    title: "GainSec — Mayton AutoPro2 / Lylink wireless CarPlay adapter research (9 findings)",
    url: "https://github.com/GainSec/3rdParty-Carplay-AndroidAuto-Dongle-Security-Research",
  },
  herilary_carplay: {
    title: "louis-e — From Wi-Fi access to root: reverse engineering a $50 CarPlay dongle (Herilary C-4)",
    url: "https://medium.com/@louis-e/from-wi-fi-access-to-root-reverse-engineering-a-50-carplay-dongle-a3fbeeeb0be9",
  },
  aa_smartbox: {
    title: "gxcreator/aa-smartbox-re — V851S Android Auto dongle exposes ADB at boot",
    url: "https://github.com/gxcreator/aa-smartbox-re",
  },
  carlinkit_re: {
    title: "ludwig-v — Carlinkit wireless CarPlay dongle reverse engineering",
    url: "https://github.com/ludwig-v/wireless-carplay-dongle-reverse-engineering",
  },
  micodus: {
    title: "CISA ICSA-22-200-01 — MiCODUS MV720 GPS tracker",
    url: "https://www.cisa.gov/news-events/ics-advisories/icsa-22-200-01",
    ids: ["CVE-2022-2107", "CVE-2022-2141", "ICSA-22-200-01"],
  },
  bitsight_micodus: {
    title: "Bitsight — Critical vulnerabilities in MiCODUS MV720 (report)",
    url: "https://www.bitsight.com/sites/default/files/2022-07/MiCODUS-GPS-Report-Final.pdf",
  },
  avast_t8: {
    title: "Ars Technica / Avast — 600,000 GPS trackers use 123456 as password (T8 Mini)",
    url: "https://arstechnica.com/information-technology/2019/09/600000-gps-trackers-for-people-and-pets-are-using-123456-as-a-password/",
  },
  ilnkp2p: {
    title: "KrebsOnSecurity — P2P weakness (iLnkP2P) exposes millions of IoT devices",
    url: "https://krebsonsecurity.com/2019/04/p2p-weakness-exposes-millions-of-iot-devices/",
    ids: ["CVE-2019-11219", "CVE-2019-11220"],
  },
  marrapese_defcon: {
    title: "Paul Marrapese, DEF CON 28 — Abusing P2P to hack 3 million cameras (iLnkP2P, CS2)",
    url: "https://media.defcon.org/DEF%20CON%2028/DEF%20CON%20Safe%20Mode%20presentations/DEF%20CON%20Safe%20Mode%20-%20Paul%20Marrapese%20-%20Abusing%20P2P%20to%20Hack%203%20Million%20Cameras%20Ain%27t%20Nobody%20Got%20Time%20for%20NAT.pdf",
    ids: ["CVE-2020-9525"],
  },
  kalay: {
    title: "CISA ICSA-21-229-01 — ThroughTek Kalay P2P SDK (Mandiant)",
    url: "https://www.cisa.gov/news-events/ics-advisories/icsa-21-229-01",
    ids: ["CVE-2021-28372", "ICSA-21-229-01"],
  },
  hikvision_rce: {
    title: "CISA — RCE vulnerability in Hikvision cameras (in KEV catalog)",
    url: "https://www.cisa.gov/news-events/alerts/2021/09/28/rce-vulnerability-hikvision-cameras-cve-2021-36260",
    ids: ["CVE-2021-36260"],
  },
  mirai_xiongmai: {
    title: "KrebsOnSecurity — Hacked cameras, DVRs powered the Dyn outage (Mirai, XiongMai root/xc3511)",
    url: "https://krebsonsecurity.com/2016/10/hacked-cameras-dvrs-powered-todays-massive-internet-outage/",
  },
  eken_doorbells: {
    title: "Consumer Reports — Video doorbells sold by big retailers have major security flaws (Eken/Tuck)",
    url: "https://www.consumerreports.org/home-garden/home-security-cameras/video-doorbells-sold-by-major-retailers-have-security-flaws-a2579288796/",
  },
  dashcam_bha25: {
    title: "Black Hat Asia 2025 — DriveThru Car Hacking (dashcams, whitepaper)",
    url: "https://i.blackhat.com/Asia-25/Asia-25-Chen-Drive-Thru-Car-Hacking-wp.pdf",
  },
  tuya_convert: {
    title: "ct-Open-Source/tuya-convert — OTA-flash Tuya devices without soldering (35C3 'Smart Home – Smart Hack')",
    url: "https://github.com/ct-Open-Source/tuya-convert",
  },
  tapo_bulb: {
    title: "BleepingComputer — TP-Link Tapo L530E smart bulb flaws let attackers steal Wi-Fi password",
    url: "https://www.bleepingcomputer.com/news/security/tp-link-smart-bulbs-can-let-hackers-steal-your-wifi-password/",
    ids: ["CVE-2023-38906"],
  },
  badbox2_fbi: {
    title: "FBI PSA I-060525-PSA — BADBOX 2.0: home IoT devices facilitate criminal activity",
    url: "https://www.fbi.gov/investigate/cyber/alerts/2025/home-internet-connected-devices-facilitate-criminal-activity",
    ids: ["I-060525-PSA"],
  },
  badbox2_human: {
    title: "HUMAN Satori — BADBOX 2.0 targets consumer devices",
    url: "https://www.humansecurity.com/learn/blog/satori-threat-intelligence-disruption-badbox-2-0/",
  },
  t95_malware: {
    title: "BleepingComputer — Android TV box (T95) came pre-installed with malware",
    url: "https://www.bleepingcomputer.com/news/security/android-tv-box-on-amazon-came-pre-installed-with-malware/",
  },
  choicejacking: {
    title: "USENIX Security 2025 — ChoiceJacking: compromising mobile devices through malicious chargers",
    url: "https://www.usenix.org/conference/usenixsecurity25/presentation/draschbacher",
  },
  watchout: {
    title: "Norwegian Consumer Council — #WatchOut: security flaws in kids' smartwatches",
    url: "https://www.forbrukerradet.no/side/significant-security-flaws-in-smartwatches-for-children/",
  },
  inverters_reuters: {
    title: "Reuters — Rogue communication devices found in Chinese solar inverters (May 2025)",
    url: "https://www.reuters.com/sustainability/climate-energy/ghost-machine-rogue-communication-devices-found-chinese-inverters-2025-05-14/",
  },
  uk_psti: {
    title: "UK PSTI Regulations 2023, Schedule 1–2 (no universal default passwords, published support period)",
    url: "https://www.legislation.gov.uk/uksi/2023/1007/schedule/2",
  },
  eu_red: {
    title: "EU Delegated Regulation 2022/30 (RED cybersecurity, applies from 1 Aug 2025)",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32022R0030",
  },
  /* ---- 2025–2026 refresh (verified 7 Dec 2026) ---- */
  carlinkit_zdi: {
    title: "ZDI-25-179 — CarlinKit CPC200-CCPA improper signature verification (unsigned update → root)",
    url: "https://www.zerodayinitiative.com/advisories/ZDI-25-179/",
    ids: ["CVE-2025-2763", "ZDI-25-179"],
  },
  airborne_carplay: {
    title: "Oligo — Pwn My Ride: CarPlay attack surface (AirBorne, CVE-2025-24132; Apple patched SDK Apr 2025, few vendors shipped it)",
    url: "https://www.oligo.security/blog/pwn-my-ride-exploring-the-carplay-attack-surface",
    ids: ["CVE-2025-24132"],
  },
  apple_airplay_sdk: {
    title: "Apple — security content of AirPlay SDK 2.7.1 / CarPlay Communication Plug-in R18.1",
    url: "https://support.apple.com/en-us/122403",
    ids: ["CVE-2025-24132"],
  },
  pwn2own_auto_2026: {
    title: "ZDI — Pwn2Own Automotive 2026 results (Alpine / Kenwood head units, EV chargers)",
    url: "https://www.thezdi.com/blog/2026/1/23/pwn2own-automotive-2026-day-three-results-and-the-master-of-pwn",
  },
  meari_2026: {
    title: "The Verge (May 2026) — ~1.1M Meari/CloudEdge white-label cameras & baby monitors exposed via shared MQTT key",
    url: "https://www.theverge.com/tech/926487/meari-technology-hack-baby-monitor-security-camera",
  },
  eseecloud_2026: {
    title: "CISA ICSA-26-288-02 — Guangzhou Juan EseeCloud app/firmware: hard-coded credential (Oct 2026, vendor unresponsive)",
    url: "https://www.cisa.gov/news-events/ics-advisories/icsa-26-288-02",
    ids: ["CVE-2026-107617", "CVE-2026-97858", "CVE-2026-105664", "ICSA-26-288-02"],
  },
  naxclow_2026: {
    title: "ABGEO (May 2026) — Temu $12 doorbell / Naxclow platform takeover; CISA ICSA-26-162-02 (7 CVEs, vendor unresponsive)",
    url: "https://www.abgeo.dev/blog/anyone-can-ring-your-doorbell/",
    ids: ["ICSA-26-162-02"],
  },
  edimax_kev: {
    title: "Akamai (Mar 2025) — Edimax cameras exploited by Mirai; EOL, no patch (CISA KEV)",
    url: "https://www.akamai.com/blog/security-research/march-edimax-cameras-command-injection-mirai",
    ids: ["CVE-2025-1316"],
  },
  sinotrack_2025: {
    title: "CISA ICSA-25-160-01 — SinoTrack GPS receiver (default password 123456 = device ID login)",
    url: "https://www.cisa.gov/news-events/ics-advisories/icsa-25-160-01",
    ids: ["CVE-2025-5484", "ICSA-25-160-01"],
  },
  defcon34_trackers: {
    title: "DEF CON 34 (2026) — Tracking the Trackers: taking over ~36M GPS devices (SETracker, SinoTrack, TKSTAR/Thinkrace; 45 CVEs)",
    url: "https://cybertalks.org/talks/main-how-we-took-over-36-million-gps-devices",
  },
  xplora_39c3: {
    title: "heise (39C3, Dec 2025) — Xplora kids' smartwatch flaws: static firmware secrets → API keys, spoofed location",
    url: "https://www.heise.de/en/news/39C3-Vulnerabilities-in-Xplora-smartwatches-endangered-millions-of-children-11126151.html",
  },
  badbox3: {
    title: "HUMAN Satori — BADBOX 3.0 (2026): new backdoors in uncertified AOSP TV boxes, up to 40B ad requests/day",
    url: "https://www.humansecurity.com/learn/blog/satori-threat-intelligence-disruption-badbox-3-0-hides-the-largest-ad-fraud-operation-ever-disclosed-inside-infected-tv-boxes/",
  },
  vo1d: {
    title: "XLab — Vo1d botnet: 1.6M Android TV devices (2025)",
    url: "https://blog.xlab.qianxin.com/long-live-the-vo1d_botnet/",
  },
  airoha: {
    title: "Airoha 2025 security bulletin / ERNW — Bluetooth audio SDK RACE flaws (headphone jacking)",
    url: "https://www.airoha.com/product-security-bulletin/2025",
    ids: ["CVE-2025-20700", "CVE-2025-20701", "CVE-2025-20702"],
  },
  ernw_airoha: {
    title: "ERNW Insinuator — Bluetooth Headphone Jacking: full disclosure of Airoha RACE vulnerabilities (Dec 2025)",
    url: "https://insinuator.net/2025/12/bluetooth-headphone-jacking-full-disclosure-of-airoha-race-vulnerabilities/",
  },
  ttlock_dc34: {
    title: "DEF CON 34 (2026) — The Ghost Key: TTLock/Sciener locks accept deleted/unregistered keys",
    url: "https://media.defcon.org/DEF%20CON%2034/DEF%20CON%2034%20presentations/DEF%20CON%2034%20-%20Yang%20Liu%2C%20Zhenghan%20Wang%20-%20The%20Ghost%20Key%20Illusions%20of%20Time%20Management%20in%20TTLock%20Smart%20Locks%20-%20V1.pdf",
  },
  sciener_cert: {
    title: "CERT/CC VU#949046 — Sciener firmware locks: encryption downgrade & arbitrary file upload",
    url: "https://kb.cert.org/vuls/id/949046",
  },
  tuyaopen_2026: {
    title: "SecMate (2026) — four TuyaOpen framework vulnerabilities (LAN DNS heap overflow → RCE), fixed in 1.2.1",
    url: "https://blog.secmate.dev/posts/tuya-arduino-tuyaopen-vulnerabilities-disclosure/",
    ids: ["CVE-2026-28519", "CVE-2026-28520", "CVE-2026-28521", "CVE-2026-28522"],
  },
  esp32_hci: {
    title: "Espressif — response on undocumented ESP32 HCI commands (not remotely reachable; fixed in ESP-IDF 5.4.1)",
    url: "https://www.espressif.com/en/news/response_esp32_bluetooth",
    ids: ["CVE-2025-27840"],
  },
  cisa_kev: {
    title: "CISA Known Exploited Vulnerabilities catalog (live)",
    url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
  },
};

/* ------------------------------------------------------------------ */
/* Reusable issue snippets                                             */
/* ------------------------------------------------------------------ */
const NO_UPDATES: IssueTemplate = {
  id: "no-security-update-commitment",
  severity: "medium",
  title: "No published security-update period",
  explanation:
    "Cheap marketplace devices rarely state how long they will get security fixes. UK PSTI rules and EU RED 2022/30 now require this for products sold there; listings without it usually never get patched.",
  mitigation: "Prefer vendors that publish a support end-date and a firmware changelog; assume no patches otherwise.",
  refs: ["uk_psti", "eu_red"],
};

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */
export const CATEGORIES: Category[] = [
  {
    id: "carplay-dongle",
    label: "Wireless CarPlay / Android Auto adapter",
    keywords: ["carplay", "android\\s*auto", "ai\\s*box", "carlinkit", "wireless\\s+adapter.*car", "car\\s*play"],
    baseScore: 68,
    issues: [
      {
        id: "carplay-unsigned-fw",
        severity: "critical",
        title: "Unauthenticated, unsigned firmware update over Wi-Fi",
        explanation:
          "Researched dongles (Mayton AutoPro2/Lylink, Herilary C-4) accept firmware uploads on an unauthenticated HTTP CGI endpoint with no signature check (MD5 only) — anyone on the dongle's hotspot can get persistent root in about a minute.",
        mitigation: "Treat the dongle's Wi-Fi as hostile; prefer a wired USB connection; unplug when parked.",
        refs: ["gainsec_carplay", "herilary_carplay"],
      },
      {
        id: "carplay-shared-creds",
        severity: "high",
        title: "Shared hardcoded Wi-Fi/root credentials across the model family",
        explanation:
          "The same Wi-Fi password and root password (weak DES crypt) were found across all units of a model, often not changeable from the UI. Default IP 192.168.1.101 with HTTP-only admin is typical.",
        mitigation: "Change the hotspot password if the UI allows it; if not, assume anyone nearby can join.",
        refs: ["gainsec_carplay", "herilary_carplay"],
      },
      {
        id: "carplay-cloud-keys",
        severity: "medium",
        title: "Hardcoded cloud (Alibaba/Aliyun) credentials and log uploads",
        explanation:
          "Firmware contained embedded Alibaba Cloud keys used to upload device logs (serials, dmesg) — a data-exfiltration path with no privacy disclosure.",
        refs: ["gainsec_carplay", "herilary_carplay"],
      },
      {
        id: "carplay-bt-unauth",
        severity: "high",
        title: "Unauthenticated Bluetooth services / outdated CarPlay stack",
        explanation:
          "RFCOMM channels accepted connections without pairing and the CarPlay libraries predated 2025 AirBorne patches. Some models expose ADB/root shell at boot.",
        refs: ["gainsec_carplay", "aa_smartbox"],
      },
      {
        id: "carplay-airborne",
        severity: "high",
        title: "CarPlay/AirPlay SDK RCE (AirBorne, CVE-2025-24132) unlikely to be patched",
        explanation:
          "Apple fixed the AirPlay SDK / CarPlay plug-in in April 2025, but Oligo reported that few vendors shipped it. Dongles with a known Wi-Fi password and 'Just Works' Bluetooth pairing are reachable for zero-click RCE. CarlinKit CPC200-CCPA also accepted unsigned USB update packages (CVE-2025-2763).",
        refs: ["airborne_carplay", "apple_airplay_sdk", "carlinkit_zdi"],
      },
      NO_UPDATES,
    ],
  },
  {
    id: "camera",
    label: "IP / Wi-Fi security camera, baby monitor, video doorbell",
    keywords: ["ip\\s*cam", "camera", "cctv", "webcam", "baby\\s*monitor", "doorbell", "\\bptz\\b", "surveillance", "nvr", "dvr", "security\\s*cam"],
    baseScore: 60,
    issues: [
      {
        id: "cam-p2p",
        severity: "critical",
        title: "Insecure P2P cloud relay (UID-based access)",
        explanation:
          "Many cheap cameras use P2P SDKs (iLnkP2P, CS2, ThroughTek Kalay) where knowing/guessing the device UID lets attackers find the device and MITM logins or video over the Internet (CVE-2019-11219/11220, CVE-2020-9525, CVE-2021-28372).",
        mitigation: "Block the camera from the Internet (VLAN/firewall), disable P2P/cloud, use local RTSP/ONVIF via an NVR you control.",
        refs: ["ilnkp2p", "marrapese_defcon", "kalay"],
      },
      {
        id: "cam-default-creds",
        severity: "high",
        title: "Default/hardcoded credentials and Telnet",
        explanation:
          "Mirai hijacked XiongMai-based cameras/DVRs via hardcoded Telnet root/xc3511 that users could not change; similar defaults remain common in white-label cameras.",
        mitigation: "Set a unique admin password at setup; port-scan for Telnet (23) / RTSP (554) / 9527 and block from WAN.",
        refs: ["mirai_xiongmai"],
      },
      {
        id: "cam-weak-pairing",
        severity: "high",
        title: "Weak account pairing / stills leaked by serial number",
        explanation:
          "Consumer Reports found Eken-made doorbells (sold under many brand names) could be taken over by re-pairing and leaked still images to anyone with the serial number.",
        refs: ["eken_doorbells"],
      },
      {
        id: "cam-shared-cloud-2026",
        severity: "critical",
        title: "Shared white-label cloud platforms still being broken in 2026",
        explanation:
          "2026 cases: Meari/CloudEdge (~1.1M cameras and baby monitors readable through one key pulled from the app, photos on public Alibaba storage), EseeCloud (hard-coded credential, CISA ICSA-26-288-02, vendor unresponsive), and the Naxclow / X Smart Home doorbells sold on Temu (account takeover, ICSA-26-162-02). Edimax cameras are EOL and exploited by Mirai (KEV) with no patch.",
        mitigation: "Check the companion app name in the listing; avoid platforms with open advisories; keep cameras off the Internet.",
        refs: ["meari_2026", "eseecloud_2026", "naxclow_2026", "edimax_kev"],
      },
      NO_UPDATES,
    ],
  },
  {
    id: "gps-tracker",
    label: "GPS tracker (vehicle / kids / pets)",
    keywords: ["gps\\s*tracker", "\\bgps\\b.*locator", "tracker", "anti[- ]?theft.*gps", "\\bgsm\\b.*gps", "kids?\\s*smart\\s*watch", "child.*watch"],
    baseScore: 66,
    issues: [
      {
        id: "gps-hardcoded",
        severity: "critical",
        title: "Hardcoded master password / broken API auth",
        explanation:
          "MiCODUS MV720: hardcoded master API password (CVE-2022-2107, CVSS 9.8) and unauthenticated SMS commands (CVE-2022-2141) allowed control of any tracker, live location and remote fuel cut-off.",
        refs: ["micodus", "bitsight_micodus"],
      },
      {
        id: "gps-default-pin",
        severity: "high",
        title: "Universal default password 123456 and unencrypted HTTP",
        explanation:
          "Avast found ~600,000 T8 Mini-type trackers with default password 123456, predictable IDs and plain-HTTP traffic; kids' smartwatches (Gator) leaked location and sent it unencrypted to China.",
        mitigation: "Change the device PIN immediately; restrict SMS commands to your number; avoid models with an HTTP-only cloud.",
        refs: ["avast_t8", "watchout"],
      },
      {
        id: "gps-platform-2025-26",
        severity: "critical",
        title: "Tracker cloud platforms with mass-takeover flaws (2025–2026)",
        explanation:
          "SinoTrack: the device ID printed on the unit plus the default password 123456 logs into the account (CISA ICSA-25-160-01, CVE-2025-5484). DEF CON 34 (2026): RCE and backend takeover on SETracker, SinoTrack and TKSTAR/Thinkrace (~36M devices, 45 CVEs), including silent listening, SOS redirection and fuel cut-off. Xplora kids' watches (39C3) let attackers derive API keys from firmware.",
        refs: ["sinotrack_2025", "defcon34_trackers", "xplora_39c3"],
      },
      NO_UPDATES,
    ],
  },
  {
    id: "dashcam",
    label: "Dashcam",
    keywords: ["dash\\s*cam", "dashcam", "car\\s*dvr", "driving\\s*recorder", "car\\s*camera"],
    baseScore: 55,
    issues: [
      {
        id: "dashcam-wifi",
        severity: "high",
        title: "Fixed default Wi-Fi password and unauthenticated file APIs",
        explanation:
          "Black Hat Asia 2025 research: 14 of 15 dashcam brands shared identical default passwords and exposed HTTP/FTP/Telnet/RTSP; nearby attackers could pull video, audio and GPS traces.",
        mitigation: "Change the Wi-Fi password, disable Wi-Fi when not offloading, don't keep the app auto-connecting.",
        refs: ["dashcam_bha25"],
      },
      NO_UPDATES,
    ],
  },
  {
    id: "tv-box",
    label: "Android TV box / projector / tablet (AOSP, uncertified)",
    keywords: ["tv\\s*box", "android\\s*box", "set[- ]?top", "\\bx96", "\\bt95\\b", "mecool", "projector", "streaming\\s*box", "iptv"],
    baseScore: 72,
    issues: [
      {
        id: "tvbox-badbox",
        severity: "critical",
        title: "Pre-installed backdoor (BADBOX / BADBOX 2.0)",
        explanation:
          "FBI PSA I-060525-PSA: millions of off-brand Android TV boxes, projectors, tablets and aftermarket car infotainment units ship with backdoors that turn them into residential proxies/ad-fraud bots. T95 boxes were found with malware in ROM.",
        mitigation: "Prefer Google-certified Android TV / Play Protect certified devices; never connect such a box to a trusted LAN; monitor egress.",
        refs: ["badbox2_fbi", "badbox2_human", "t95_malware"],
      },
      {
        id: "tvbox-2026",
        severity: "critical",
        title: "New generations keep appearing (Vo1d 2025, BADBOX 3.0 2026)",
        explanation:
          "XLab counted 1.6M Android TV devices in the Vo1d botnet (2025). HUMAN's BADBOX 3.0 (2026) ships new backdoors on uncertified AOSP boxes. Certified Android TV OS / Play Protect devices were not affected.",
        refs: ["vo1d", "badbox3"],
      },
      NO_UPDATES,
    ],
  },
  {
    id: "smart-plug",
    label: "Smart plug / switch / relay",
    keywords: ["smart\\s*plug", "smart\\s*socket", "wi-?fi\\s*plug", "smart\\s*switch", "relay\\s*module", "smart\\s*breaker", "power\\s*strip.*wi-?fi"],
    baseScore: 42,
    issues: [
      {
        id: "plug-cloud-ota",
        severity: "medium",
        title: "Vendor-cloud dependency; white-label (Tuya-type) plugs had weak OTA/provisioning",
        explanation:
          "Tuya-Convert (35C3) showed unencrypted SmartConfig provisioning and an OTA path that let anyone in Wi-Fi range flash arbitrary firmware; patched since, but white-label plugs still depend on a vendor cloud.",
        mitigation: "Put on an IoT VLAN/guest Wi-Fi; prefer local-control firmware (Tasmota/ESPHome) or Matter/Zigbee devices.",
        refs: ["tuya_convert", "tuyaopen_2026"],
      },
      NO_UPDATES,
    ],
  },
  {
    id: "smart-bulb",
    label: "Smart bulb / LED strip",
    keywords: ["smart\\s*bulb", "wi-?fi\\s*bulb", "smart\\s*light", "led\\s*strip.*(wifi|app|smart)", "rgb.*bulb.*app"],
    baseScore: 38,
    issues: [
      {
        id: "bulb-cred-leak",
        severity: "medium",
        title: "Pairing flaws can leak your Wi-Fi password",
        explanation:
          "Even a branded bulb (TP-Link Tapo L530E, CVE-2023-38906 and related) let attackers impersonate the bulb and steal Wi-Fi/app credentials; no-name bulbs get far less scrutiny.",
        mitigation: "Use a separate IoT Wi-Fi so a leaked PSK doesn't expose your main LAN.",
        refs: ["tapo_bulb"],
      },
      NO_UPDATES,
    ],
  },
  {
    id: "usb-charging",
    label: "USB charger / cable / power bank",
    keywords: ["usb\\s*(cable|charger|hub)", "charging\\s*cable", "charger", "power\\s*bank", "type[- ]?c\\s*cable", "lightning\\s*cable", "magnetic\\s*cable"],
    baseScore: 25,
    issues: [
      {
        id: "usb-juicejacking",
        severity: "medium",
        title: "Malicious charger/cable can bypass phone USB-data prompts (ChoiceJacking)",
        explanation:
          "USENIX Security 2025 showed malicious chargers spoofing input to approve data access on 11 phones from 8 vendors. Cables with hidden electronics exist; cheap unbranded data cables are an implant vector.",
        mitigation: "Use charge-only (data-blocking) cables or adapters for untrusted chargers; keep the phone OS updated (iOS 18.4 / Android 15 added fixes).",
        refs: ["choicejacking"],
      },
    ],
  },
  {
    id: "car-head-unit",
    label: "Aftermarket car stereo / Android head unit",
    keywords: ["car\\s*radio", "car\\s*stereo", "head\\s*unit", "2\\s*din", "1\\s*din", "android\\s*(car|auto)\\s*(radio|multimedia|player)", "car\\s*multimedia", "autoradio", "navigation\\s*player"],
    baseScore: 62,
    issues: [
      {
        id: "hu-badbox",
        severity: "high",
        title: "Aftermarket infotainment named in the BADBOX 2.0 FBI PSA",
        explanation: "The FBI lists aftermarket vehicle infotainment among the device types shipped with backdoors. Many no-name units run uncertified AOSP builds.",
        refs: ["badbox2_fbi"],
      },
      {
        id: "hu-pwn2own",
        severity: "high",
        title: "Head units are routinely rooted (Pwn2Own Automotive 2026)",
        explanation: "Even branded Alpine and Kenwood units were rooted repeatedly at Pwn2Own Automotive 2026 (buffer overflows, command injection). No-name units get no such scrutiny or patches.",
        refs: ["pwn2own_auto_2026"],
      },
      NO_UPDATES,
    ],
  },
  {
    id: "bluetooth-audio",
    label: "Bluetooth earbuds / headphones / speaker",
    keywords: ["earbuds?", "headphones?", "headset", "\\btws\\b", "bluetooth\\s*speaker", "earphones?", "neckband"],
    baseScore: 35,
    issues: [
      {
        id: "bt-airoha",
        severity: "high",
        title: "Airoha-chipset audio: unauthenticated RACE protocol (headphone jacking)",
        explanation: "Airoha SDK ≤5.5.0 (AB156x–AB159x, AB1627) accepts BLE/Classic connections without pairing and exposes RACE commands that read/write flash and RAM (CVE-2025-20700/20701/20702). Attackers nearby can listen through the mic or steal the phone link keys.",
        mitigation: "Update the earbud firmware through the vendor app; unbranded TWS with Airoha chips rarely get fixes.",
        refs: ["airoha", "ernw_airoha"],
      },
      NO_UPDATES,
    ],
  },
  {
    id: "smart-lock",
    label: "Smart lock / fingerprint lock",
    keywords: ["smart\\s*lock", "fingerprint\\s*(door\\s*)?lock", "keyless\\s*lock", "ttlock", "padlock.*(bluetooth|app|fingerprint)", "door\\s*lock.*(app|wifi|bluetooth)"],
    baseScore: 58,
    issues: [
      {
        id: "lock-ttlock",
        severity: "high",
        title: "TTLock/Sciener-platform locks: deleted or forged keys still open the lock",
        explanation: "DEF CON 34 (2026): TTLock locks didn't check whether a key's UID was registered, and deleting a key only removed it in the cloud and app, not on the lock. CERT VU#949046 also documents encryption downgrade and arbitrary file upload in Sciener firmware.",
        mitigation: "Don't rely on a cheap app lock as the only lock; prefer locks with published security testing.",
        refs: ["ttlock_dc34", "sciener_cert"],
      },
      NO_UPDATES,
    ],
  },
  {
    id: "smart-home-hub",
    label: "Smart-home hub / gateway / sensor / smart lock",
    keywords: ["gateway", "\\bhub\\b", "zigbee", "door\\s*sensor", "smart\\s*home", "alarm\\s*system", "ir\\s*blaster", "inverter", "solar"],
    baseScore: 50,
    issues: [
      {
        id: "hub-cloud",
        severity: "medium",
        title: "Always-on vendor cloud with broad network position",
        explanation:
          "Hubs and gateways sit on your LAN with a persistent link to an opaque vendor cloud. Reuters (2025) reported undocumented cellular radios found in some Chinese-made inverters/batteries — a reminder that hidden comms channels exist in supply chains.",
        mitigation: "Isolate on an IoT VLAN, block unexpected egress, prefer local-first (Matter/Zigbee + Home Assistant).",
        refs: ["inverters_reuters"],
      },
      NO_UPDATES,
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Signals (keyword red flags / green flags)                            */
/* ------------------------------------------------------------------ */
export const SIGNALS: Signal[] = [
  {
    id: "white-label-cloud-2026",
    patterns: ["cloudedge", "meari", "eseecloud", "esee\\s*cloud", "x\\s*smart\\s*home", "\\bv720\\b", "ix\\s*cam", "naxclow"],
    weight: 10,
    issue: {
      id: "sig-2026-platform",
      severity: "critical",
      title: "Companion platform with a 2026 public compromise / CISA advisory",
      explanation: "Meari/CloudEdge, EseeCloud and Naxclow (X Smart Home / V720 / ix cam) had fleet-wide flaws disclosed in 2026. For EseeCloud and Naxclow, the vendor did not respond to CISA.",
      refs: ["meari_2026", "eseecloud_2026", "naxclow_2026"],
    },
  },
  {
    id: "tracker-platforms",
    patterns: ["setracker", "sinotrack", "tkstar", "thinkrace", "\\bst-?90\\d\\b"],
    weight: 10,
    issue: {
      id: "sig-tracker-platform",
      severity: "critical",
      title: "Tracker platform with mass-takeover research (SETracker / SinoTrack / TKSTAR)",
      explanation: "Covered by CISA ICSA-25-160-01 and DEF CON 34 (2026, ~36M devices).",
      refs: ["sinotrack_2025", "defcon34_trackers"],
    },
  },
  {
    id: "ttlock",
    patterns: ["ttlock", "sciener"],
    weight: 8,
    issue: {
      id: "sig-ttlock",
      severity: "high",
      title: "TTLock / Sciener app ecosystem",
      explanation: "Lock logic flaws (DEF CON 34) and a CERT/CC advisory.",
      refs: ["ttlock_dc34", "sciener_cert"],
    },
  },
  {
    id: "airoha-chip",
    patterns: ["airoha", "\\bab15[6-9]\\d", "\\bab1627"],
    weight: 8,
    issue: {
      id: "sig-airoha",
      severity: "high",
      title: "Airoha Bluetooth audio chipset named",
      explanation: "CVE-2025-20700/20701/20702 (RACE protocol) affect these chipsets unless the vendor shipped the fixed SDK.",
      refs: ["airoha"],
    },
  },
  {
    id: "badbox-models",
    patterns: ["\\bx96", "mecool", "\\bt95\\b", "\\bh96\\b", "\\btx\\d{1,2}\\b", "videostrong"],
    weight: 6,
    categories: ["tv-box"],
    issue: {
      id: "sig-badbox-models",
      severity: "high",
      title: "Model family named in BADBOX / T95 reports",
      explanation: "X96 and Mecool variants are listed among BADBOX 2.0 infected models; T95 shipped with ROM malware.",
      refs: ["badbox2_human", "t95_malware", "badbox3"],
    },
  },
  {
    id: "esp32-note",
    patterns: ["esp32", "esp8266", "espressif"],
    weight: 0,
    issue: {
      id: "info-esp32",
      severity: "info",
      title: "Espressif ESP32/ESP8266 module",
      explanation: "The 2025 'ESP32 backdoor' headlines (CVE-2025-27840) concern HCI debug commands that can't be reached over the air. It is not a remote risk by itself. These modules can be reflashed with local firmware (Tasmota/ESPHome).",
      refs: ["esp32_hci"],
    },
  },
  {
    id: "p2p-app",
    patterns: ["\\bp2p\\b", "camhi", "v380", "icsee", "ycc365", "cloudedge", "ipc360", "yoosee", "carecam", "\\bxmeye\\b", "little\\s*stars", "tuya.*camera", "o-?kam"],
    weight: 10,
    issue: {
      id: "sig-p2p-app",
      severity: "high",
      title: "Listing mentions a P2P / white-label camera app",
      explanation: "These apps typically rely on UID-based P2P relays of the kind affected by iLnkP2P / CS2 / Kalay CVEs.",
      mitigation: "Disable cloud/P2P and firewall the device from the Internet.",
      refs: ["ilnkp2p", "kalay"],
    },
  },
  {
    id: "xiongmai",
    patterns: ["xiongmai", "\\bxm\\b.*(camera|dvr)", "xmeye", "hi3518", "hi3516"],
    weight: 8,
    issue: {
      id: "sig-xiongmai",
      severity: "high",
      title: "XiongMai / HiSilicon white-label platform",
      explanation: "Platform family historically shipped with hardcoded Telnet credentials exploited by Mirai.",
      refs: ["mirai_xiongmai"],
    },
  },
  {
    id: "hikvision-dahua",
    patterns: ["hikvision", "hik-?connect", "dahua", "imou"],
    weight: 4,
    issue: {
      id: "sig-hikvision",
      severity: "medium",
      title: "Vendor with critical, actively exploited camera CVEs",
      explanation: "Hikvision CVE-2021-36260 (unauthenticated root command injection) is in CISA's KEV catalog; grey-market units often run old firmware.",
      mitigation: "Verify firmware is current; never port-forward the web UI.",
      refs: ["hikvision_rce"],
    },
  },
  {
    id: "unlocked-free-content",
    patterns: ["free\\s*(channels|tv|movies|iptv)", "unlocked", "fully\\s*loaded", "jailbroken", "rooted", "no\\s*subscription.*channels", "no\\s*play\\s*protect"],
    weight: 14,
    issue: {
      id: "sig-badbox-indicator",
      severity: "critical",
      title: "FBI BADBOX 2.0 indicator: 'unlocked' / free-content device",
      explanation: "The FBI lists 'generic streaming devices advertised as unlocked or capable of accessing free content' as an indicator of BADBOX 2.0 backdoors.",
      refs: ["badbox2_fbi"],
    },
  },
  {
    id: "aosp-uncertified",
    patterns: ["android\\s*1[0-4]\\b.*(box|tablet|projector)", "allwinner\\s*h6\\d\\d", "\\bh616\\b", "\\bh618\\b", "rk3318", "rk3328", "amlogic\\s*s905"],
    weight: 6,
    categories: ["tv-box"],
    issue: {
      id: "sig-aosp-soc",
      severity: "high",
      title: "SoC/OS combo seen in pre-infected AOSP boxes",
      explanation: "Allwinner H616/H618 and RockChip RK3328 boxes were documented with malware in ROM (T95 case).",
      refs: ["t95_malware"],
    },
  },
  {
    id: "wifi-hotspot",
    patterns: ["hotspot", "wi-?fi\\s*direct", "ap\\s*mode", "built-?in\\s*wi-?fi", "app\\s*download", "wireless\\s*transfer"],
    weight: 5,
    categories: ["carplay-dongle", "dashcam", "camera", "gps-tracker"],
    issue: {
      id: "sig-own-hotspot",
      severity: "medium",
      title: "Device runs its own Wi-Fi hotspot",
      explanation: "Hotspot-style devices in the research nearly always used a fixed, shared default PSK and HTTP-only admin.",
      mitigation: "Change the PSK at setup if possible; turn Wi-Fi off when not needed.",
      refs: ["dashcam_bha25", "herilary_carplay"],
    },
  },
  {
    id: "remote-control",
    patterns: ["fuel\\s*cut", "oil\\s*cut", "relay\\s*cut", "remote\\s*(engine|immobili)", "voice\\s*monitor", "remote\\s*listen", "sos\\s*call"],
    weight: 8,
    issue: {
      id: "sig-safety-critical",
      severity: "high",
      title: "Safety/privacy-critical remote functions (fuel cut-off / remote listening)",
      explanation: "When cloud auth is broken (as with MiCODUS) these functions can be triggered by attackers.",
      refs: ["micodus", "avast_t8"],
    },
  },
  {
    id: "sms-commands",
    patterns: ["sms\\s*command", "sms\\s*control", "sim\\s*card", "2g\\s*gsm", "\\bgsm\\b"],
    weight: 4,
    categories: ["gps-tracker", "smart-home-hub"],
    issue: {
      id: "sig-sms",
      severity: "medium",
      title: "SMS / cellular command channel",
      explanation: "SMS-controlled trackers commonly ship with PIN 123456 and accept some commands without it.",
      mitigation: "Change the PIN and whitelist the admin number.",
      refs: ["avast_t8", "micodus"],
    },
  },
  {
    id: "kids-elderly",
    patterns: ["\\bkids?\\b", "children", "child", "elderly", "baby", "pet"],
    weight: 4,
    categories: ["gps-tracker", "camera"],
    issue: {
      id: "sig-vulnerable-users",
      severity: "medium",
      title: "Product targets children/elderly — higher impact if breached",
      explanation: "WatchOut and Avast found kids' trackers leaking live location; impact of a breach is physical safety.",
      refs: ["watchout", "avast_t8"],
    },
  },
  {
    id: "rtsp-onvif-local",
    patterns: ["\\bonvif\\b", "\\brtsp\\b", "local\\s*storage\\s*only", "no\\s*cloud", "offline\\s*mode", "lan\\s*only"],
    weight: -6,
    categories: ["camera"],
    issue: {
      id: "pos-local-video",
      severity: "info",
      title: "Supports local protocols (RTSP/ONVIF) — can run without vendor cloud",
      explanation: "Lets you firewall the camera off the Internet and record locally. Still set strong RTSP credentials.",
    },
  },
  {
    id: "local-first",
    patterns: ["\\bmatter\\b", "tasmota", "esphome", "home\\s*assistant", "zigbee\\s*3", "\\bthread\\b", "local\\s*control"],
    weight: -8,
    issue: {
      id: "pos-local-first",
      severity: "info",
      title: "Local-first ecosystem (Matter / Tasmota / ESPHome / Zigbee)",
      explanation: "Can be controlled without the vendor cloud and isolated on your LAN; Matter mandates per-device setup codes.",
    },
  },
  {
    id: "tuya-cloud",
    patterns: ["tuya", "smart\\s*life", "smartlife"],
    weight: 3,
    issue: {
      id: "sig-tuya",
      severity: "low",
      title: "Tuya / Smart Life cloud ecosystem",
      explanation: "Large white-label cloud platform; works, but control and telemetry go through the vendor cloud. Historical OTA/provisioning weaknesses (Tuya-Convert).",
      refs: ["tuya_convert"],
    },
  },
  {
    id: "wired-only-usb",
    patterns: ["charge\\s*only", "data\\s*block", "no\\s*data\\s*transfer"],
    weight: -10,
    categories: ["usb-charging"],
    issue: {
      id: "pos-charge-only",
      severity: "info",
      title: "Charge-only / data-blocking",
      explanation: "A cable/adapter without data lines removes the juice-jacking path.",
    },
  },
  {
    id: "data-cable-magic",
    patterns: ["keylogger", "hidden\\s*(camera|recorder|chip)", "spy", "\\bo\\.?mg\\b", "pentest", "badusb"],
    weight: 20,
    issue: {
      id: "sig-implant",
      severity: "critical",
      title: "Listing advertises hidden/spy/implant functionality",
      explanation: "The product itself is designed to covertly record or inject — treat as an attack tool, not consumer electronics.",
    },
  },
  {
    id: "update-commitment",
    patterns: ["security\\s*update", "ota\\s*update.*signed", "signed\\s*firmware", "support\\s*period", "etsi\\s*en\\s*303\\s*645", "en\\s*18031", "psti"],
    weight: -6,
    issue: {
      id: "pos-update-commitment",
      severity: "info",
      title: "Listing mentions signed firmware / security updates / ETSI EN 303 645 / EN 18031",
      explanation: "A positive signal — verify on the vendor site that it's real.",
      refs: ["uk_psti", "eu_red"],
    },
  },
];

/** Brands with a public security/PSIRT or update track record → small risk reduction. */
export const REPUTABLE_BRANDS: string[] = [
  "tp-link", "tapo", "xiaomi", "aqara", "reolink", "eufy", "anker", "ugreen", "baseus", "shelly", "sonoff", "ubiquiti", "unifi", "philips hue", "ikea", "google", "amazon", "apple", "samsung", "70mai", "viofo", "garmin", "nextbase",
];
export const REPUTABLE_BRAND_WEIGHT = -6;

/** Words that suggest a generic/no-name listing. */
export const GENERIC_BRAND_PATTERNS: string[] = ["no\\s*brand", "unbranded", "generic", "oem", "brand\\s*name\\s*:\\s*(none|other)"];


/* ------------------------------------------------------------------ */
/* Components to cross-reference against LIVE vulnerability search     */
/* (chipsets, SDKs, apps/platforms). `query` is sent to NVD/CIRCL/etc.  */
/* ------------------------------------------------------------------ */
export interface Component { id: string; patterns: string[]; query: string; kind: "chipset" | "sdk" | "app" | "brand" }
export const COMPONENTS: Component[] = [
  { id: "ilnkp2p", patterns: ["ilnk", "hichip"], query: "iLnkP2P", kind: "sdk" },
  { id: "kalay", patterns: ["kalay", "throughtek", "\\btutk\\b"], query: "ThroughTek Kalay", kind: "sdk" },
  { id: "cs2", patterns: ["cs2\\s*network", "\\bppcs\\b"], query: "CS2 Network P2P", kind: "sdk" },
  { id: "camhi", patterns: ["camhi"], query: "CamHi", kind: "app" },
  { id: "meari", patterns: ["cloudedge", "meari"], query: "Meari", kind: "app" },
  { id: "eseecloud", patterns: ["eseecloud", "esee\\s*cloud"], query: "EseeCloud", kind: "app" },
  { id: "naxclow", patterns: ["naxclow", "x\\s*smart\\s*home", "\\bv720\\b"], query: "Naxclow", kind: "app" },
  { id: "xiongmai", patterns: ["xiongmai", "xmeye"], query: "Xiongmai", kind: "brand" },
  { id: "hikvision", patterns: ["hikvision", "hik-?connect"], query: "Hikvision", kind: "brand" },
  { id: "dahua", patterns: ["dahua", "\\bimou\\b"], query: "Dahua", kind: "brand" },
  { id: "tuya", patterns: ["tuya", "smart\\s*life"], query: "Tuya", kind: "app" },
  { id: "ttlock", patterns: ["ttlock", "sciener"], query: "TTLock", kind: "app" },
  { id: "sinotrack", patterns: ["sinotrack"], query: "SinoTrack", kind: "brand" },
  { id: "setracker", patterns: ["setracker", "wonlex"], query: "SETracker", kind: "app" },
  { id: "tkstar", patterns: ["tkstar", "thinkrace"], query: "TKSTAR", kind: "brand" },
  { id: "micodus", patterns: ["micodus"], query: "MiCODUS", kind: "brand" },
  { id: "carlinkit", patterns: ["carlinkit", "autokit", "cpc200"], query: "CarlinKit", kind: "brand" },
  { id: "airplay-sdk", patterns: ["airplay"], query: "AirPlay SDK", kind: "sdk" },
  { id: "allwinner", patterns: ["allwinner", "\\bh61[68]\\b", "\\bv8[35]1s?\\b"], query: "Allwinner", kind: "chipset" },
  { id: "rockchip", patterns: ["rockchip", "\\brk3\\d{3}\\b"], query: "Rockchip", kind: "chipset" },
  { id: "amlogic", patterns: ["amlogic", "\\bs905"], query: "Amlogic", kind: "chipset" },
  { id: "hisilicon", patterns: ["hisilicon", "\\bhi35\\d\\d"], query: "HiSilicon", kind: "chipset" },
  { id: "ingenic", patterns: ["ingenic", "\\bt31\\b", "\\bt23\\b"], query: "Ingenic", kind: "chipset" },
  { id: "realtek", patterns: ["realtek", "\\brtl8\\d{3}"], query: "Realtek SDK", kind: "chipset" },
  { id: "airoha", patterns: ["airoha", "\\bab15[6-9]\\d"], query: "Airoha", kind: "chipset" },
  { id: "beken", patterns: ["beken", "\\bbk72\\d\\d"], query: "Beken", kind: "chipset" },
  { id: "esp32", patterns: ["esp32", "esp8266", "espressif"], query: "Espressif ESP32", kind: "chipset" },
  { id: "busybox", patterns: ["busybox"], query: "BusyBox", kind: "sdk" },
  { id: "goahead", patterns: ["goahead"], query: "GoAhead web server", kind: "sdk" },
];

/** How live results move the score. */
export const LIVE_RULES = {
  recentDays: 365, // a CVE counts as "fresh" if published within this window
  perFreshHighOrCritical: 3, // points per fresh high/critical CVE for a detected component
  maxPerComponent: 9,
  kevBonus: 8, // any KEV-listed (known exploited) CVE for the component
  maxTotal: 20,
  maxComponents: 4, // how many components to query per product (rate limits)
  timeoutMs: 30000,
};

/**
 * Category-level fallback queries for the live CVE cross-reference, used only when no specific
 * chipset/SDK/app/brand was detected. Their score contribution is halved (less specific).
 */
export const CATEGORY_LIVE_QUERIES: Record<string, string> = {
  "carplay-dongle": "CarPlay",
  "car-head-unit": "car head unit",
  "tv-box": "Android TV box",
  "smart-lock": "smart lock",
  "gps-tracker": "GPS tracker",
  "camera": "IP camera",
  "router": "wireless router",
};
