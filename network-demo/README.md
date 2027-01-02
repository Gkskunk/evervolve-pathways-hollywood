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

## Local help | January 2, 2027 UTC

The default page is Local help. No new installation is required if the demo dependencies are already present. Use the built loopback server, not a Vite development server. Once loaded the selectors run without a network. Reloading needs the local server. No service worker, tracking, browser storage or remote data refresh. Only the saved text or printed card travels independently of the server.

This is a sample of 30 service entries at 20 site keys, not 30 agencies. See shared/local.ts for the full public source URLs attached to each site and service. City and ZIP describe the published site area, not where a person lives or who can use a service. No proximity fallback. Use No phone: walk-ins to restrict results to documented in-person routes. Appointment, assessment and confirm-first entries do not qualify. A library is not a shelter. A technology or accessible shower listing is not an accessibility certification.

On January 2, 27 entries pass the default evidence filter: 12 Los Angeles, 6 Glendale and 9 Burbank. One further service is suppressed through January 3 PT for the [Glendale library closure](https://www.glendaleca.gov/government/departments/library-arts-culture/services/open-hours-contact-us). Status is not a live operating-hours check. Two entries remain held:

- [Ascencia](https://www.ascenciaca.org/get-help/) describes both first-come and appointment-only intake. Its [interim shelter process](https://www.ascenciaca.org/programs-and-services/) is separate, not a walk-in.
- Burbank's [SAFE flyer](https://www.burbankca.gov/documents/d/guest/the-safe-storage-flyer-public-1-pdf) and [resource card](https://www.burbankca.gov/documents/d/guest/homeless-program-blue-card-7-23-25-horizontal-pdf) give different storage hours. The older [shower flyer](https://www.burbankca.gov/documents/20124/0/Homeless+SAFE+Showers+6.26.23.pdf/4392a629-ff29-c025-bbbb-4c6cdf26204d?t=1692211517780) is appointment guidance only; call to reconfirm.

### Home Again LA: field review, January 2, 2027

- Location and service: the [merger Q&A](https://www.homeagainla.org/about-5-4) continues grocery and lunch programs at the centralized BTAC site. The [city outreach FAQ](https://www.burbankca.gov/documents/d/guest/homeless-services-faq_final-4-22-26) corroborates 1304 W Burbank Blvd, 91506 and food services. Its 2244 N Buena Vista St, 91504 family access center is separate, not a pickup substitute. The mailing address is not a destination.
- Audience and hours: [pantry](https://www.homeagainla.org/about-5) lists unhoused clients Mon/Fri and housed clients Tue/Wed/Thu, 9am-noon; [sack lunch](https://www.homeagainla.org/about-5-2) lists unhoused clients Mon-Fri 10:30am-noon. Confirm first using the [city-listed line](https://www.burbankca.gov/resources). Applying in person does not establish walk-in pickup or eligibility.
- Conflict: general BTAC weekday hours on the city card are not pickup hours. The merger Q&A mentions first-Saturday distribution, but the pantry schedule omits it. No current Saturday service, availability or walk-in inferred. Neither listing qualifies for no-phone results.
- Holds rechecked: Ascencia describes first-come and appointment-only intake. The SAFE storage flyer says 3pm, while the general city card says 4pm. Neither discrepancy was resolved.

### Offline review boundary

Held, closed and expired rows have no actionable address, contact or hours in local search. The exclusive cutoff is January 15, 2027 at 4:00 PM PT (January 16, 2027 at 00:00 UTC). Client and loopback server use their own clocks. Invalid or out-of-window dates fail closed. An open tab rechecks on a timer, focus, visibility, history and native print. The offline button saves a fixed local Blob. Direct GET and HEAD /help-card.txt return 410 outside the review window, including conditional and range requests. Never serve a static directory instead of the loopback app. Previously saved copies, previews and printed pages cannot be revoked. This is a dated navigation aid, not a live validation system. Recheck all fields before renewal.

For Mac browser QA use a separate installed playwright-core via NODE_PATH, set CHROME_PATH to the Chrome executable and QA_OUT to an existing output directory. With matching PORT run `node test/browser.cjs`. Compare offline.txt with shared/help-card.txt and inspect card.pdf and expired.pdf using pdftotext. Use an isolated test profile and no real inputs.

Run the optional browser test with the matching PORT after building. It fixes the browser clock to exercise both the dated snapshot and expiry, blocks nonlocal requests, tests offline selectors and keyboard focus, and checks black text and one Letter page in Chromium. It does not verify physical accessibility or printer hardware.

## County examples and directory | January 1, 2027

In County examples, start with 90028 and No voice phone. Shelter tonight shows 211 LA and LAHSA as navigation only. Voice available adds the seasonal hotline, never a capacity claim. Weekday paperwork puts Hollywood Hub first. Routine clinic shows one reviewed example, not the crisis line. Changing ZIP does not establish coverage or move a nearby vague listing ahead of service evidence.

The curated categories require an explicit route, matching category and guide entry. Other claims remain directory-only or on hold. Meals, legal and employment retain the older approximate directory ordering, not verified contact routes. No voice suppresses calls; it does not presume internet or SMS access. The printed card includes a script for asking a trusted person to check options.

- https://www.211la.org/get-help lists phone, chat, search and text. Only the call window is asserted; no verified SMS instructions. https://www.211la.org/unhoused-services lists the seasonal inquiry number. Never copy transient capacity.
- https://www.lahsa.org/Get-Help describes access centers, not guaranteed beds. https://hollywoodhub.org/services gives a specific weekday walk-in window for case management distinct from general opening hours. The holiday closure notice does not establish current availability.
- https://988lifeline.org/terms-of-service/ describes crisis channels. https://www.sabancommunityclinic.org/locations/hollywood-health-center describes clinical care. Neither implies an appointment.

Optional browser check: with the loopback server running, use an existing local Playwright and Chromium installation: `NODE_PATH=/path/to/node_modules node test/browser.cjs`. Use the same PORT for both processes. Tests block nonlocal page requests and check keyboard selection, overflow and a single Letter page at four widths.

## Evidence and limitations

Each record in server/data/network_providers.json carries the public source URL, prior listing date, review date and contactCheck. On 2027-01-01 the linked public pages were independently read for matches to listed phone digits and ZIP strings where present. A text match does not verify that a number belongs to the correct program. No capacity, hours, service category, coverage or eligibility was confirmed. Food on Foot and Salvation Army Hollywood phone digits did not match and are omitted. The latter also lacked a matching ZIP and is not distance-ranked. Saban has a ZIP match only.

ZIP centers are inherited from the peer dataset attributed to the US Census 2024 Gazetteer and 2020 ZCTA/county relationship files, not independently recomputed: https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2024.html and https://www.census.gov/geographies/reference-files/time-series/geo/relationship-files.2020.html . ZIP coverage is approximate and not exhaustive.

The test suite runs on a fresh ephemeral loopback port against the built assets. It checks request restrictions, client transport and storage markers, offline text, evidence fields, all ZIP/category combinations and synthetic state transitions. Static checks are not a security certification.
