# Canada PR & Citizenship Days

A 100% offline, on-device calculator for Canadian Permanent Resident residency obligations (730 days in a rolling 5-year period under IRPA s. 28) and Canadian citizenship physical presence (1,095 days within 5 years under Citizenship Act s. 5(1)(c), including 0.5× pre-PR credit up to 365 days).

**Live site:** <https://peterkuo.github.io/ca-pr-citizenship/> · **Public directory:** <https://peterkuo.github.io/webApps/>

> **Scope & disclaimer (Canada / IRCC):** Designed specifically for Canadian immigration presence rules (`data-region="CA"`). Calculations are for local estimation only and do not constitute legal or immigration advice. Always verify official day counts with IRCC before submitting an application.

## Features

- **Rolling 5-year PR obligation (730 days):** Handles both PRs with 5+ years since landing (rolling 5-year lookback) and newer PRs under 5 years (accumulated days + whether 730 days remain achievable by the 5th PR anniversary).
- **Citizenship physical presence (1,095 days):** Counts full post-PR days plus optional pre-PR days at 0.5× (capped at 365 days), and simulates forward to estimate the earliest eligible application date.
- **IRCC day-counting rule:** Both the day you leave Canada and the day you return count as days in Canada (same-day and 1-night trips = 0 absent days). Overlapping trips are merged automatically.
- **100% private & offline:** All dates and trips stay on your device. Supports CSV trip export, JSON backup/restore, and standalone `offline.html` download (`Ctrl+S` / `⌘S`).

## Languages

Provides Canada's two official languages (`en` English (CA) and `fr` Français (CA)), automatically matching `en-*` / `fr-*` browser preferences with English fallback.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/ca-pr-citizenship/`. The request uses a fixed title and a random cache buster, and excludes URL parameters, fragments, dates, and trips. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy; use **? → Check for updates and install** inside the installed app to upgrade it. To keep a fixed copy, press `Ctrl+S`, `⌘S`, or **? → Download offline HTML**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node --test tools/state-test.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
