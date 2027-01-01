# Evervolve Pathways Network | Local demo

This directory is a separate application. Use Node 22.23.5 and run from this directory only:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm run build
npm test
npm start
```

Open http://127.0.0.1:34173/ (or set PORT to another unused loopback port). Do not use the repository root app for this demo. No deployment or live intake is supported.

- Find help and Directory: public service references, not participating members. ZIP selections never enter the URL or a request. Straight-line ZIP-center miles are not routes or reliable travel estimates.
- Partner intake and Coordinator: choose fixed synthetic IDs and roles. Try DEMO-B / Translation, review once, check a scenario, then reset. State exists only in the current page. No enrollment, referral, eligibility determination, payment, access guarantee or provider contact.
- Offline card: print or save the same fixed text. No ID or search history. Source addresses are inert text. Only the saved or printed card is intended for offline use. Do not enter personal information anywhere.
- The demo has its own package, lockfile, output and loopback process. No root app imports, database, API, form submissions, cookies, geolocation or telemetry. CSP blocks programmatic connections. No authentication: do not expose it via a proxy.

## Service-fit pilot | January 1, 2027

Start with 90028 and No voice phone. Shelter tonight shows 211 LA and LAHSA as navigation only. Voice available adds the seasonal hotline, never a capacity claim. Weekday paperwork puts Hollywood Hub first. Routine clinic shows one reviewed example, not the crisis line. Changing ZIP does not establish coverage or move a nearby vague listing ahead of service evidence.

The curated categories require an explicit route, matching category and guide entry. Other claims remain directory-only or on hold. Meals, legal and employment retain the older approximate directory ordering, not verified contact routes. No voice suppresses calls; it does not presume internet or SMS access. The printed card includes a script for asking a trusted person to check options.

- https://www.211la.org/get-help lists phone, chat, search and text. Only the call window is asserted; no verified SMS instructions. https://www.211la.org/unhoused-services lists the seasonal inquiry number. Never copy transient capacity.
- https://www.lahsa.org/Get-Help describes access centers, not guaranteed beds. https://hollywoodhub.org/services gives a specific weekday walk-in window for case management distinct from general opening hours. The holiday closure notice does not establish current availability.
- https://988lifeline.org/terms-of-service/ describes crisis channels. https://www.sabancommunityclinic.org/locations/hollywood-health-center describes clinical care. Neither implies an appointment.

Optional browser check: with the loopback server running, use an existing local Playwright and Chromium installation: `NODE_PATH=/path/to/node_modules node test/browser.cjs`. Use the same PORT for both processes. Tests block nonlocal page requests and check keyboard selection, overflow and a single Letter page at four widths.

## Evidence and limitations

Each record in server/data/network_providers.json carries the public source URL, prior listing date, review date and contactCheck. On 2027-01-01 the linked public pages were independently read for matches to listed phone digits and ZIP strings where present. A text match does not verify that a number belongs to the correct program. No capacity, hours, service category, coverage or eligibility was confirmed. Food on Foot and Salvation Army Hollywood phone digits did not match and are omitted. The latter also lacked a matching ZIP and is not distance-ranked. Saban has a ZIP match only.

ZIP centers are inherited from the peer dataset attributed to the US Census 2024 Gazetteer and 2020 ZCTA/county relationship files, not independently recomputed: https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2024.html and https://www.census.gov/geographies/reference-files/time-series/geo/relationship-files.2020.html . ZIP coverage is approximate and not exhaustive.

The test suite runs on a fresh ephemeral loopback port against the built assets. It checks request restrictions, client transport and storage markers, offline text, evidence fields, all ZIP/category combinations and synthetic state transitions. Static checks are not a security certification.
