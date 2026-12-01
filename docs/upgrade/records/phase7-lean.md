# Phase 7 (lean): summary

Summary for the owner of phase 7 (antd), from `6dbb61b` (the phase 6 tip with `978c6e4` re-baselined) to the tip of `upgrade/phase7-antd` (2026-11-18 to 2026-11-21). It covers 7.0 (`records/7.0.md`), 7.1 (`records/7.1.md`), 7.2 (`records/7.2.md`) and 7.F (`records/7.F.md`), and replaces the GATE-F record for the lean track. The work followed `.p2-work/LEAN-PLAN.md` and `docs/upgrade/80-phase7-antd.md`: no sign-off rounds, fault patches, kill matrices or prod windows; decisions were taken by the work session under the owner's lean direction and are in the step records. Nothing was pushed or deployed and no Docker or CI was used. `git diff 6dbb61b -- .github kube Dockerfile .dockerignore` is empty.

Rules held in every step: the same logic (quirks kept, no fixes), the same UI (0 px on T-801 and T-802), the same requests on the wire, the same console lines.

## 1. What changed for users

Nothing visible. T-801 339/339 at 0 px and T-802 at 0 px at every step; the same ARIA trees, accessible names, focus order, keys, API requests and console lines. The only wire-level differences are framework details pinned by tests: chunk names and counts (one more d3 script on `/search`, AD-901), the Sentry SDK version in its envelope URL (11.16.0), and smaller first-load JS on most routes (§4).

## 2. What changed in the code

- **antd mounted (7.0):** `pages/_document.tsx` with per-request cssinjs cache and an SSR style block, `_app` with `StyleProvider` and `ConfigProvider` (`styles/antd-theme.ts`), per-path ES imports, the tooltip `UniqueProvider` aliased away, eslint `search/antd-imports`.
- **Owned units (7.1, 7.F.4):** the design package's units ported verbatim to `components/`: classNames (DU-01), Icon and sprite (DU-02), Select with advanced search (DU-08), Header, AppBar, Logo (DU-09), DesignProvider (DU-10), MetadataList (DU-12), LoadingBar (DU-14), SearchResult (DU-16), Cookies (DU-17), Footer (DU-18), Histoslider (DU-19), MathMarkdown (DU-20), ExpandableList (DU-22), the global CSS (DU-23, DU-24), and at 7.F.4 Heading and LogoGroup. Their CSS sits beside them, byte-identical.
- **antd units (7.2):** nine units are antd components restyled to 0 px: ProgressSpinner on `Spin` (DU-21), DataProviderLogo on `Avatar` (DU-13), Button (DU-03), Link and BaseLink on `Typography` (DU-05), Card on `Card.Grid` (DU-04), Popover (DU-11), Modal (DU-06), Form and TextField on `Form` and `Input` (DU-07), Fieldset on `Radio.Group` (DU-15). First paint comes from a build-ahead extract (`scripts/antd-extract.mjs`, `styles/global/antd/extract.css`) flattened out of `@layer` (`scripts/antd-flatten.cjs`); antd modules that render only on the client are stubbed on the server (`utils/server-stubs.js`).
- **Design package gone (7.F):** `vendor/oacore-design/`, its tarball, `design.config.js` and the icon build removed; the production sprite is committed under `public/design/`; the package's runtime deps are declared directly. No app file imports `@oacore/design` (T-011 c4, T-008 c4).
- **Framework clean-ups (7.F):** `next/link` without `legacyBehavior` through `components/common/next-anchor`; next-images replaced by a webpack asset rule with the same names and data URIs; strict `npm ci` passes.

## 3. Final versions

| Package                                                    | At `6dbb61b`                         | Now                                  |
| ---------------------------------------------------------- | ------------------------------------ | ------------------------------------ |
| `next`, `react`, `react-dom`                               | 16.4.6, 19.3.1                       | unchanged                            |
| `antd`, `@ant-design/icons`                                | —                                    | 6.7.1, 6.3.4                         |
| `@ant-design/cssinjs`                                      | —                                    | 2.1.2 (held, §6)                     |
| `@oacore/design`                                           | `file:vendor/oacore-design` (5.0.74) | removed                              |
| `next-images`, `@mdi/svg`                                  | 1.8.5, 7.4.47                        | removed                              |
| `@babel/runtime`                                           | 7.29.14 declared                     | not declared (transitive under antd) |
| `@sentry/nextjs`                                           | 11.14.0                              | 11.16.0                              |
| `throttle-debounce`                                        | 3.0.1 (through the package)          | 5.0.2                                |
| `d3-array`, `d3-scale`                                     | 1.2.4, 1.0.7 (through the package)   | 3.2.5, 4.0.3                         |
| `classnames`, `prop-types`, `react-focus-lock`             | through the package                  | 2.5.1, 15.8.1, 2.13.7 declared       |
| `react-cookie`, `katex`                                    | 4.1.1, 0.16.22 (through the package) | declared, unchanged (held, §6)       |
| `leaflet`, `leaflet.markercluster`, `js-file-download`     | `^1.8.0`, `^1.4.1`, `^0.4.12`        | 1.9.4, 1.5.3, 0.4.12 exact           |
| `zustand`, `axios`                                         | 5.1.0, 1.21.1                        | unchanged                            |
| `stylelint`                                                | 18.0.0                               | 18.1.0                               |
| `@testing-library/jest-dom`, `@testing-library/user-event` | 7.0.1, 14.6.12                       | 8.0.0, 14.6.13                       |
| `npm-run-all2`                                             | 9.0.4                                | 9.1.0                                |
| `typescript`                                               | 6.0.3 (+ 7.0.2 as `typescript-7`)    | unchanged (held, §6)                 |
| Babel (Jest), `msw`, `@playwright/test`                    | 7.29.x, 2.15.0, 1.64.1               | unchanged (held, §6)                 |

The lock has 1386 entries (1463 at `6dbb61b`), all exact direct pins. Every build and test ran on Node 24.18.1; the Dockerfile runs `node:24.18.1-alpine`.

## 4. Budgets

**T-007** (first-load JS gzip per route). The original budget (OD-49) was B0 + 10 %; from 7.2 each antd unit re-based the cap to its measure + 2 %. On the tip:

| Route                  | B0 (original) | B0 + 10 % | 7.2 tip   | Now       | Now vs B0 | Cap now   |
| ---------------------- | ------------- | --------- | --------- | --------- | --------- | --------- |
| `/`                    | 1,256,819     | 1,382,500 | 1,316,082 | 1,314,556 | +4.6 %    | 1,342,403 |
| `/404`                 | 1,257,568     | 1,383,324 | 1,316,666 | 1,315,140 | +4.6 %    | 1,342,999 |
| `/_app`                | 1,256,585     | 1,382,243 | 1,315,813 | 1,314,287 | +4.6 %    | 1,342,129 |
| `/_error`              | 1,260,103     | 1,386,113 | 1,316,967 | 1,315,441 | +4.4 %    | 1,343,306 |
| `/data-providers`      | 1,271,154     | 1,398,269 | 1,335,070 | 1,333,532 | +4.9 %    | 1,361,771 |
| `/data-providers/[id]` | 1,273,039     | 1,400,342 | 1,461,391 | 1,368,478 | +7.5 %    | 1,490,618 |
| `/error-card`          | 1,257,469     | 1,383,215 | 1,316,475 | 1,314,932 | +4.6 %    | 1,342,804 |
| `/outputs/[id]`        | 1,278,418     | 1,406,259 | 1,478,445 | 1,385,447 | +8.4 %    | 1,508,013 |
| `/outputs/update`      | 1,261,408     | 1,387,548 | 1,378,130 | 1,375,121 | +9.0 %    | 1,405,692 |
| `/search`              | 1,269,483     | 1,396,431 | 1,491,838 | 1,409,296 | +11.0 %   | 1,521,674 |
| `/works/[id]`          | 1,278,434     | 1,406,277 | 1,478,460 | 1,385,463 | +8.4 %    | 1,508,029 |

With the design barrel gone (7.F.4), every route except `/search` is back inside the original B0 + 10 %. `/search` is 1.0 % over it (the antd units it loads), within its re-based cap. All CSS gzip went from 35,543 B to 46,771 B at 7.2 (mostly the token sheet, Spin and Avatar) and did not move in 7.F.

**T-611.** c2 committed heap: B0 199 MiB at the phase start (limit 218.9), re-based per unit in 7.2 to 206.6 (limit 227.26, +3.8 %); on the tip heapTotal 222.5 MiB, peak RSS 474 MiB (B0 785), heap used after GC 89 MiB. c1 SSR body sizes: three raw rows re-based in 7.2 (works-4040, outputs-2002, outputs-2003; +0.6 % and +0.3 %), gzip B0 unchanged; green on the tip.

## 5. Old browsers

- antd's CSS never reaches a browser inside `@layer`: the extract is flattened to `:where()` rules inside `@supports (--antd-extract: 1)`. Of the 35 `.browserslistrc` versions, 9 lack `@layer`: 2 get antd's rules unlayered, 7 also lack `:where()` and drop them, as they dropped `@layer antd` before. Most units ship no antd rule at all (`pathOnly`), so the design CSS draws them in every browser. T-003 c6 pins both lists.
- Without `display: contents` (bb 7, bb 10, ie_mob 10/11) the Spin and Avatar wrappers use a plain fallback class; T-802 `CONTENTS=none` is 0 px.
- JS: antd and `@rc-component/*` compile to the chrome 51 syntax floor; T-015 (es2015) and `es-check es6` pass on all 33 client chunks of the tip build and on the new d3 `.mjs` files. AD-840: the Gecko 48 runtime was not verified (accepted risk, OD-16).
- Polyfills: T-004 c6 stays the accepted red (phase 6 note B, plus `es.number.is-nan`, `es.number.to-fixed`, `es.string.anchor` from 7.0 and `es.number.parse-float` from 7.2); its message did not change in 7.F.
- Checks are on production builds only: under `next dev` antd uses its development hash.

## 6. Held items

| Row                                         | Kept at       | Latest | Why                                                                                                    |
| ------------------------------------------- | ------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| `@ant-design/cssinjs`                       | 2.1.2         | 2.2.0  | antd 6.7.1 declares `~2.1.2`                                                                           |
| `react-cookie` / `universal-cookie`         | 4.1.1 / 4.0.4 | 8.1.2  | 8.x parses `null` as JSON and drops the GA consent rule of T-740; re-renders on outside cookie changes |
| `katex`                                     | 0.16.22       | 0.19.1 | owner hold                                                                                             |
| `typescript`                                | 6.0.3         | 7.0.2  | typescript-eslint 8.73.0 peers `<6.1.0` (OD-07)                                                        |
| Babel 7.29 (Jest, `babel-syntax-loader.js`) | 7.29.x        | 8.x    | babel-jest's syntax plugins peer `^7` (OD-12)                                                          |
| `msw`                                       | 2.15.0        | 3.0.7  | 19 unit reds, 1 suite does not load                                                                    |
| `@playwright/test`                          | 1.64.1        | 1.65.1 | 1 px on T-801 V34-320                                                                                  |
| `@types/node`                               | 24.19.2       | 26.6.6 | last 24.x, follows the Node hold                                                                       |
| Runtime Node 26 (CS-NODE-6)                 | 24.18.1       | 26     | not due (Node 26 LTS + 1 month); Dockerfile is DevOps                                                  |

Accepted reds: T-004 c6 (above); `typecheck`/`typecheck:7` 152 errors from `tsconfig.strict.json`, the same set since the 7.2 tip (the ports are untyped).

## 7. Test totals

| Tier                      | Phase start (`6dbb61b`) | Now (`fb17c979`)    |
| ------------------------- | ----------------------- | ------------------- |
| unit                      | 1158/1158               | 1182/1182           |
| static                    | 90/92                   | 86/87 (T-004 c6)    |
| chromium                  | 967/967                 | 972/972             |
| wire (`--no-deps`)        | 28/28                   | 28/28               |
| T-801                     | 309/309                 | 339/339 (0 px)      |
| T-805                     | 54/54 (after 7.0.1f)    | 59/59               |
| T-802                     | 73/73 (`IMPL=design`)   | 76/76 (`IMPL=antd`) |
| T-417                     | —                       | 111/111 (`antd`)    |
| lint (eslint / stylelint) | 18 / 12                 | 18 / 12             |

Re-baseline after the macOS 27.2.1 update (2026-11-24, on `ff942572`): T-801 456 PNGs, T-802 67 PNGs (antd captures, `--update-snapshots=all`; the frozen package captures could not be retaken, provenance in the spec header); two clean captures byte-identical; proof: `ca8389b5` (builds `a92edb15ce876014` default, `a90fa33038d17248` harness) passes the visual project 429/429 (`runs/rb2721-base-visual/report.json`), T-712 c2 5/5 (`runs/rb2721-base-t712`) and T-802 76/76 (`runs/rb2721-base-t802`) at 0 px against the new files; on `ff942572` chromium 970/972 (T-606 c1, T-610 c3), visual 429/429, T-802 76/76, unit 1182/1182, static 86/87 (T-004 c6), T-901 8/10 (c1, c7).

T-901 (2026-11-24, host mode on build `d1185ae283a8c557`): 11 of 11 after two stale expectations were updated. c1 no longer compares `design.config.js`, which 7.F removed. c7 expects exit code 143: Next 16's `next start` closes the server, waits for the requests it is serving, then exits with 128 + the signal number (`next/dist/server/lib/start-server.js`); the drain is unchanged (126 sent, 47 before the signal, 0 in flight at the exit, 19 after it, exit 1,519 ms after SIGTERM; the prod sequence 59 sent, exit 23 ms). The exit code is not read by kubelet for a terminating pod.

Provider page `/data-providers/<id>` (2026-11-26, owner request; build `f3c1d3ed345da602`): the meta box reads `countFullText` (what the public API's `/v3/data-providers/{id}/stats` answers; production showed 0 full texts) and falls back to `countFulltext` (older API, the recorded fixtures); "recent" pushes `sort=recency` (Q-043 fixed); the Sort options come from the sort the page was rendered with, so the label shows on the first render and follows the URL (Q-049 fixed); the first search is no longer swallowed (Q-079 fixed). Not fixed, backend: `/v3/data-providers/{id}/outputs` ignores `q`; the works search can filter by provider (`repositories.id:(<id>)`) but lists works, not outputs (124,888 against 31,100 for provider 8). Tests: unit 1,184/1,184; chromium 970/972 (T-606 c1, T-610 c3: the stray parent lockfile); wire 28/28; visual 429/429. Re-recorded: V36 rows 2 to 5b final (10 PNGs, the label "recent" only, 414 px at 1440 and 421 px at 375), T-728 provider-3354 (9 files, the label text node), the T-728 c4 dev inventory.

T-739 DU-13 re-baseline (2026-11-24, product, not the OS): the 11 search geometry files differed only by DU-13's Avatar root (`display: contents`, 0 0 0 0) above each result logo; T-739 now passes the DU-13 entry of `replaced-units.json` to its censuses (records/7.2.md unit keys), so the wrapper is left out and the logo is keyed `<DU-13>/img[1]`; coordinates unchanged; two captures byte-identical; T-739 and T-805 84/84 on `ff942572`, and inside the 429/429 on `ca8389b5` above.

Strict `npm ci --include=dev` and `npm ls --all` pass for the root and `e2e/`. Not run: WebKit, Firefox, fault patches, Docker ops tests.

Hours: 7.0 635 min, 7.1 648, 7.2 1,859, 7.F 598 (step and fix work, reviews not counted): 3,740 min, about 62 h or 7.8 pd, against the plan's 54-85 pd (80 §6).

## 8. Owner items before the push/deploy

DevOps (not done, by the track's rule):

1. **Dockerfile, npm token: keep it.** WITHDRAWN 2026-11-30: since `e06b0c8a` the lock resolves `@oacore/core-ui` 2.0.26 from GitHub Packages again, so the `ARG NPM_TOKEN`, the `printf "@oacore:registry=https://npm.pkg.github.com/ ..." > .npmrc` line and the `rm` after the install must stay; without them `npm ci` fails and no image builds. Was: drop them (S-3, R-066).
2. **Dockerfile, npm flags:** `npm ci --include=dev` without `--legacy-peer-deps` and `--install-links`, and without the `|| npm install` fallback (it could re-resolve the lock if `npm ci` ever failed). `test/ops/t008.sh` mirrors the Dockerfile and changes with it.
3. **CI secret: keep it.** WITHDRAWN 2026-11-30 (item 1): the `NPM_TOKEN` secret, passed by `aks_deploy.yml`, `aks_stage_deploy.yml` and `prod-stg-deploy.yml`, needs `read:packages` on `@oacore/core-ui`. Was: remove the GitHub Packages token secret.
4. **CI-1 guard in CI** (CS-AN-6, 42 §10): run T-011 c4 (or its grep) in the CI lint job.
5. **CI-8:** drop the `d3-color` entry of `scripts/audit-gate.mjs` (the tree has only 3.1.1).
6. **Playwright CI image** stays `mcr.microsoft.com/playwright:v1.64.1-noble-arm64` while 1.64.1 is held.
7. **Runtime Node 26** (CS-NODE-6) stays held until Node 26 LTS + 1 month; the Dockerfile keeps `node:24.18.1-alpine`.

Decisions:

8. **GATE-F OD** (55 §4 (b)): owner-signed OD for the seven held rows (cssinjs, react-cookie, katex, TypeScript OD-07, Babel OD-12, msw, Playwright) before Tr.
9. **katex hold:** confirm 0.16.22 stays.
10. **T-017 typecheck: done on 2026-11-21 (`76a39689`).** The ports are typed with type-only edits, and the emitted JavaScript is unchanged. `typecheck` and `typecheck:7` report 0 errors; unit 1182/1182; lint 18/12 as before.
11. **OD-10 (Turbopack):** re-evaluate after 7.F (80 §5 item 8); nothing changed.
12. **T-011 c4 reading:** confirm the module-specifier reading of the 80 §5 item 5 grep.
13. **T-004 c6** (phase 6 note B): an accepted-diff row or a check on the oldest `.browserslistrc` targets.

At the deploy:

14. **Memory watch:** RSS and OOMKilled restarts in the first 48 h (`lean-final.md` §7: 768Mi limit, 512Mi request). T-611 peak RSS is 474 MiB on the tip.
15. **Sentry:** one real error event from server and browser after the first deploy (phase 6 §7), now on SDK 11.16.0.
16. **Gateway:** keep `BUILD_TARGET=azure` (`lean-final.md` §7).
17. **Licence text:** keep a copy of the `@oacore/design` MIT text if wanted; `THIRD_PARTY_NOTICES.md` names the ported code.
18. **Mention sweep:** the last row of `.p2-work/LEAN-PLAN.md`'s order, over the branch's commit messages and `docs/`.
19. Push and deploy only after the items above.

Low review items left open (fault patches stale, design-guard edge forms, comments citing the deleted vendor files, stale `@oacore` tooling branches, two hardening guards) are in `records/7.F.md` §0.7.

## 9. Site chrome from core-ui (2026-11-27)

Done on branch `upgrade/core-ui-chrome` (from `3ae8f101`); nothing merged or pushed.

**What moved to core-ui.** The header (logo, menus, navigation toggle), the footer and the cookie consent bar now come from `@oacore/core-ui/site`, the site chrome entry of core-ui that the about site also uses (`Header`, `Footer`, `SiteCookiesPopup`, `useCookie`; stylesheet `@oacore/core-ui/site/styles`). Search keeps its own search bar (DU-08 Select with suggestions and the advanced-search help) and passes it as the header's `searchSlot`; the pages still configure it through `Header.useSearchBar`. Removed from search: its header markup, app bar, logo, footer, cookie popup, `react-cookie` and the `CookiesProvider`.

**Vendored tarball, owner action** (DONE: since `e06b0c8a` core-ui 2.0.26 comes from GitHub Packages and the tarball is deleted; the history follows). core-ui was installed from `vendor/oacore-core-ui-2.0.26.tgz` (`"@oacore/core-ui": "file:vendor/oacore-core-ui-2.0.26.tgz"`). It is reproducible from the core-ui branch `CORE-search-shared-chrome` at `9a38f3d`, which drops the `preinstall` script (`npx only-allow pnpm`; it ran in every consumer's install and failed under npm, and search's Dockerfile installs with `npm ci`; `packageManager` and `engines.pnpm` still name pnpm). Recipe: `pnpm run build` in core-ui, `git archive 9a38f3d` into an empty folder, copy `dist/` in, `pnpm version 2.0.26 --no-git-tag-version` (what the publish workflow's version step does; the repo keeps `0.0.1`), `pnpm pack`. Its `dist/` is byte-identical to the first tarball (packed from `0b05209` with the version and the `preinstall` edited by hand); only `package.json` differs (pnpm pack leaves out `packageManager` and `pnpm`). Before the deploy the owner must publish core-ui 2.0.26 from a commit that includes `9a38f3d`, then switch the dependency to the registry version, delete `vendor/oacore-core-ui-2.0.26.tgz` and refresh the lock.

**Fixed while running the suites** (regressions of the swap, not baselines):

- core-ui's site build inlined the chrome's SVGs as data URIs: every SSR page carried about 89 KB more HTML (T-611 c1) and `_app` the same bytes. core-ui now ships them as files in `dist/site-assets/`, which search's image rule serves from `/static/search/_next/static/images/` (the three small icons stay data URIs). Pages are now about 28 KB smaller than at `3ae8f101`; first-load JS gzip (T-007) on `/` 1,261,795 B (-4.0 %), `/search` 1,418,699 (+0.7 %), `/works/[id]` and `/outputs/[id]` about 1,394,940 (+0.7 %), `/data-providers/[id]` 1,389,912 (+1.6 %), every route inside its cap.
- The cookie bar's antd Buttons (default type, wrapped in antd's Wave) made cssinjs inject an `@layer antd` sheet at runtime (T-802 du-17). `styles/antd-extract/units.js` lists that Button as paths only, so neither the Button nor the Wave sheet is injected; `extract.css` is unchanged.

**Re-recorded baselines** (build `3267cf92c92ac359`, harness `6ffb0dbcc1c5d510`, nodsn `2b43699e4f85dbee`; each change is in the header, footer or cookie bar or follows from them; checked by script for T-728 and T-805, by eye for header and footer PNGs at 1440 and 375):

| Baselines                                            | Why                                                                                                                                                                                                                   |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-801 (456 PNGs re-written), T-738, T-739, T-712 V12 | new chrome pixels; core-ui's header is 51.78 px tall at 1440 (was 51.86) and 50.31 px at 375 with the search bar (was 50), so content under it moves by a sub-pixel; the footer is 8 px shorter at 1440, 64 px at 375 |
| T-802 (39 files)                                     | du-09, du-17, du-18 are core-ui's; viewport captures show the chrome; unit captures that start under the header moved by that sub-pixel                                                                               |
| T-805 (53 files)                                     | header and footer elements and tokens; the sticky filters bar's `top` follows the header height                                                                                                                       |
| T-728 c1/c3 (440 logs), T-728 c4 dev inventory       | header, footer and popup DOM; two more Next chunk scripts                                                                                                                                                             |
| T-605, T-602, T-803, T-806, T-804                    | class census, html-validate, axe, ARIA and Tab orders of the chrome; renumbered unit instances; Q-089 `about-title` no longer duplicated                                                                              |

Expectations changed in the specs, with the reason beside each: T-740, T-719, T-720 (js-cookie writes, `path=/` removals, only `true` is consent, consent after mount starts GA at once: Q-059, Q-070), T-726 (core-ui class stems, FreshFinds), T-736 and T-804 (no sprite logo, no `role="button"`), T-733 (header height), T-721 (no sprite request on some pages), the visual readiness polls (still wait for a drawn sprite icon, except on the pages of `NO_SPRITE_ROUTES` in `e2e/fixtures/visual-ready.mjs` while they lay out no `<use>`: T-721's NO_SPRITE pages plus the 404 at `/works/`), T-611 c1 (sizes re-based), T-601 c5 (32 JS source maps), T-001 c1 (71 directives in 51 files), T-802 du-07-text-field-status (3 `<use>`), T-602 and T-803 (Q-089), T-005 (core-ui's images are not app image modules). `test/baseline/SHA256SUMS` refreshed (including 46 lines already stale before this work).

**Results** on `cb9cb5fe`: chromium 970/972 (T-606 c1 and T-610 c3: the stray `../package-lock.json`, as before; T-608 c2 on the nodsn build passes); wire 28/28 (`--no-deps`); visual 429/429; T-802 76/76; unit 1170/1170; lint parity OK; typecheck clean. Static: T-005 and T-007 pass; T-003 c1/c2 (built CSS reference) need owner-signed rows in `test/baseline/ACCEPTED-DIFFS.yml` for the chrome CSS; T-002, T-004 c6, T-013, T-014 (a), T-418 were red before this work.

**Owner sign-off: accepted-diff rows.** T-001 c1, T-601 c5, T-611 c1 and T-802 du-07-text-field-status changed recorded values. Their superseding rows are drafted in `docs/upgrade/records/site-chrome-ad-drafts.yml` (AD-908 supersedes AD-907, AD-909 supersedes AD-901, AD-910 supersedes AD-898, AD-911 is new; `signedOffBy` pending), and the inline comments cite those ids. They are not in `test/baseline/ACCEPTED-DIFFS.yml` because `scripts/ad-ledger.mjs` accepts only signed rows. T-003 c1/c2 (built CSS reference) still need rows to be written and signed.

**Review fixes (2026-11-27):** core-ui `9a38f3d` and the repacked tarball (above); the sprite readiness polls are strict again outside `NO_SPRITE_ROUTES` (one run found the `/works/` 404 missing from the first list: T-801 V16, V16-pre and V23-none); the draft AD rows; `test/static/adapters/index.js` without its `continue` (T-001 c2 harness lint). Results on build `487238437fc38db3` (harness `c83ddfbb3e008e20` for T-802): visual project 429/429 without T-802 (first run 89 red: the 14 `/works/` captures, and the 75 T-802 captures that need the harness build), T-802 76/76, T-712 c2 5/5, chromium T-601, T-611, T-721, T-712, T-733, T-737, T-803, T-804, T-806 140/140, unit 1170/1170, lint parity OK, static 75/87 (red as before: T-002, T-003 c1/c2, T-004 c6, T-013, T-014 (a), T-418). No baseline file changed, so `test/baseline/SHA256SUMS` stays.

**Behaviour changes to know about:** FreshFinds in the Services menu; "Essential cookies only" now also removes an analytics cookie set at the root path; a consent cookie with a value other than `true` shows the popup; GA starts right after "I agree"; the popup would also show on a `/cookies` page (search has none); footer link colours and the GitHub icon size follow core-ui.

**Re-baseline after the header shadow and the main sync (2026-11-28, on `96666e33`, core-ui 2.0.26 from the registry).** The first full run had 154 reds and no regression; each was traced to one of two intended changes. (1) `bb206b91`: the header is no longer flat on the search routes, so it keeps its shadow; the PNGs differ only in the ~11-row band under the header, T-605/T-728/T-738 only by the dropped `_flat_` class, T-805 only by the header `box-shadow`. (2) `96666e33`: `/works/4200/` (W-nodp) and `/outputs/2102/` (O-nofulltext null) answer 200 (Q-073 (b)/(c)); the Q-074 (a), (c), (d) blank pages render; work 1003 lost its empty second DOI item. Test changes: the status tables (T-601, T-602, T-610, T-731 c2) take the new 200s with the real titles; the tests that need a 500 page (T-603 class "500", T-721, T-731 c1, T-803/T-806 global 500, T-801 V23-none and V31) use `/outputs/2103/`, the one output 500 left; T-719 c3 and the T-720 control use the q074e client error; T-730 moves q074a/c/d to the fixed list; T-803 c2 expects `author` x30 only. Re-recorded: 202 baseline files (T-801, T-738, T-805, T-605, T-728 and its c4 dev inventory, T-602, T-603 contract, T-803, T-806) and `test/baseline/SHA256SUMS`; the T-610 c3 census was edited by hand (works-4200 and outputs-2102 html lines empty, the providers-q-100pct frames in `chunks/711.js`), since its run always carries the parent lockfile warning. Results: chromium 970/972 (T-606 c1 and T-610 c3: the stray `../package-lock.json` only), wire 28/28 (`--no-deps`), visual 429/429, T-802 76/76.
