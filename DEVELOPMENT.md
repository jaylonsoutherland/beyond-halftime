# Development status

The current checkout targets private use on a Windows laptop. The startup script serves the built application and authenticated API on 127.0.0.1:5173. API documentation is disabled in the running app. Data endpoints require a private browser session. The Windows startup command opens the default browser with a one-time launch code. The browser exchanges it for an HttpOnly cookie. The normal startup mode disables password sign-in, and Lock workspace invalidates the current session. Studio permissions are enforced on the backend. Windows account permissions still govern access to the source and SQLite files.

Implemented the sourced directory, profiles, rubrics, analyst and consensus ranking models, snapshot archive, comparison, external publication import, manual footage entry, draft and publication workflow, audit history, and Media Studio graphics and exports. Official Beyond Halftime data starts empty. The October and November 2026 Band of the Year Division I and II top tens are imported as four external publications.

Remaining product work includes broader institutional metadata and historical affiliations, official logo sourcing, a curated footage library, YouTube API search and metadata, editorial overrides, blind scoring, fictional demonstration mode, and richer historical and disagreement displays. The laptop is the primary preview. Edge browser checks also cover tablet and phone layouts. The configuration and tests cover local use. A future remote sharing workflow will require separate hosting and security work.

To continue, use the Windows setup and start scripts in README.md. Run the backend suite with .venv/Scripts/python.exe -m pytest -q. Run the frontend unit and Edge suites with npm.cmd --prefix frontend test and npm.cmd --prefix frontend run e2e after building the frontend. The Edge suite uses a temporary database and test accounts.



The homepage now includes personal rankings with the existing stands and halftime rubrics. Private lists are persisted per user and excluded from ranking calculations. All 53 seeded schools have official athletics marks with source URLs in data/school-logos.json.

The homepage adds independent SWAC Top 3, SWAC Top 5, Zero + Fifth Quarter, and Full Game Experience lists alongside the existing custom list. Composite scorecards apply the current methodology weights and display a partial state until each segment has marks. The offline writing assistant suggests first-person copy from entered scores or lightly polishes the user's words. The battle wishlist saves private full-band and section matchups with notes.

The homepage uses a warm stadium grade in Light mode and cool floodlighting in Dark mode. The sun, moon, and monitor controls switch between Light, Dark, and System and remember the selection in the browser. Verified the production build, all three frontend unit tests, and all eight Edge tests, including keyboard selection, contrast checks, and the static backdrop under reduced motion.

The site and Media Studio defaults use the supplied Prussian Blue (#14213D), Golden Bronze (#C9A227), Charcoal Blue (#35445C), Dust Grey (#D8D5CC), and Porcelain (#FAF9F6) palette. Light and Dark share the brand colors while using different surface blends. The production build, three frontend unit tests, and eight Edge tests passed, including exact palette and representative contrast checks.

The homepage now highlights recent creator footage, and the Film Room links to seven credited YouTube uploads from the 2025 and 2026 seasons. Zero Quarter, Halftime, and Fifth Quarter filters support direct links. Creator footage filters by either band in a matchup, season, and search text alongside the existing performance archive. Creator links are curated manually and have no automatic YouTube sync. The category chart explains how to read the 1-10 scores and when it can appear. Verified the production build, three frontend unit tests, and nine Edge tests.

The Film Room now defaults to Fall 2026 and shows 23 curated clips from 15 YouTube channels, sorted by performance date from November 28 back to the August 29 opening games. Performance dates were checked against event or school schedules and dated upload descriptions. All 23 public watch pages reported a playable status and returned matching YouTube oEmbed metadata during the November 29 check. The production build, three unit tests, and nine Edge tests passed, including date order and the Film Room filters.

Restored Kyle Rogers II to the site and README credits and Kyle's Rankings to the perspective selector. The production build and three frontend unit tests passed, and both strings were verified in the live frontend bundle.

Members only replaces the Studio UI. Current drafts reuse the per-account ranking editor. Publishing copies a saved revision into a member-scoped publication, and the Members consensus averages comparable scores submitted by both analysts. The optional password mode limits access to Jaylon and Kyle. It supports persistent browser sessions and an expiring, single-use Kyle setup or reset link issued by Jaylon. The separate Edge test servers use disposable credentials and databases. Passed the production build, 10 backend tests, three frontend unit tests, and 10 Edge tests. Remote HTTPS hosting and real credential enrollment are pending.

The homepage soundtrack uses Ocean of Soul Media's official Texas Southern recording of Calling My Phone. Play soundtrack loads the visible YouTube player on demand. It stays open across site pages, stops when closed or when the tab is hidden, and keeps native pause and volume controls. Verified the production build, three unit tests, 11 Edge tests, and actual unmuted playback in an isolated Edge session.

The homepage leads with the Boombox Classic and its archival photo credit. The scoreboard and recent performances sit below the feature. Film Room replays group verified clips by event date and show Zero Quarter, Halftime, and Fifth Quarter, with absent footage marked. Sourced chapters on the A1Media Soul Bowl clip seek in the visible player. Members can save private drafts and publish separate signed listening notes, optional scores, and timestamps on the same clip. The production build, 10 backend tests, three frontend unit tests, and 12 Edge tests passed.

The homepage opens with Welcome to Beyond Halftime and places the national scoreboard beside it at laptop widths. The Boombox Classic replay is available under Recent performances and in the Film Room. Verified the production build, three frontend unit tests, all 12 Edge tests, and the live laptop build.

The homepage welcome now pairs the wordmark with a custom stadium crest and uses tighter typography with consistent spacing around the copy and buttons. Verified the laptop layout at 1366 and 1024 CSS pixels, the production build, all 12 Edge tests, and the active laptop preview.

The Film Room now has 51 Fall 2026 videos after adding 26 clips sourced from original YouTube channels. All 51 public watch pages reported playable status. Dated footage expands Zero Quarter, Halftime, and Fifth Quarter coverage and adds replays for more matchups. The Battle Wishlist uses institution names and school logos in every picker and matchup card. Verified the build, three frontend unit tests, all 12 Edge tests, and the live laptop build.

The top navigation now reuses the welcome stadium crest, and the tab icon uses the same artwork. Verified the production build, both targeted laptop and theme Edge checks, and the live header and icon assets.


The premium editorial redesign centers the homepage on the stadium feature, attributed national polls, conference marks, and recent footage. Published evaluations and member commentary use existing data. Rankings now offer drag reordering alongside keyboard controls, and the comparison and band profile charts load separately from the homepage. The design tokens define the new Midnight Navy, Championship Gold, Slate, Silver, and Off White palette and support Light, Dark, and System appearance modes.

Beyond Halftime Radio loads its four credited YouTube uploads through the official IFrame Player API after an explicit play request. The live local server still listens on 127.0.0.1 and rejects unauthenticated data requests. Edge review images are saved in frontend/playwright-report/redesign.

Compare bands now puts a guided judging scorecard above the published comparison. It reuses the existing stands and halftime rubrics, scoring guides, and 1–10 inputs. Marks and averages are kept in page memory for each rubric and band, and the published comparison continues to use the existing ranking data. Verified the production build and frontend unit tests. Edge coverage exercises four-band scoring, rubric switching, score validation and averages, the mobile layout, and published-data isolation.



The judging summary now shows a score sheet with a row for every rubric category, band columns, and a footer for averages and completion. A category button opens its scores for editing and returns to the updated sheet. The production build and frontend unit tests passed. Targeted Edge coverage checks all four bands, recalculation, and narrow screens.

## Where to make changes

- The app shell, navigation, and browser sign-in live in [main.tsx](frontend/src/main.tsx). The API routes start in [main.py](backend/main.py).
- The practice judge lives in [comparison-scorecard.tsx](frontend/src/comparison-scorecard.tsx). The saved list editor lives in [personal-rankings.tsx](frontend/src/personal-rankings.tsx). They share the rubric controls and mark validation in [scorecard-fields.tsx](frontend/src/scorecard-fields.tsx).
- [ranking.py](backend/ranking.py) produces official ranking rows from published evaluations. [members.py](backend/members.py) handles member drafts, publications, and invitations. [shared.py](backend/shared.py) serves the shared member app through private Tailscale HTTPS. [beat.tsx](frontend/src/beat.tsx) renders the clubhouse assistant.
- Edit shared color, spacing, and type values in [design-tokens.css](frontend/src/design-tokens.css). Component styles live in [style.css](frontend/src/style.css) and [editorial.css](frontend/src/editorial.css).
- [tests/browser_server.py](tests/browser_server.py) starts Edge test fixtures with disposable data. Browser tests use the production frontend build.

Comments in the source explain rules, privacy boundaries, and browser workarounds. Keep those comments with the code they describe.

The readability pass clarified the app shell, comparison view, and score validation, and documented the rules behind ranked results, member access, publication, and media playback. The production build, 3 frontend unit tests, 12 backend tests, and 16 Edge tests passed.
The 2026 ESPN Band of the Year page shows both collegiate finals, and the homepage division tabs show their respective matchups. The finalists and schedule are sourced separately from the published poll data. The production build, frontend unit tests, and targeted Edge checks passed.
Halftime Wire is the sole footer. It carries Jaylon and Kyle’s byline, a short description of the site, Film Room coverage, and sourced Band of the Year details for the active season. The shell reserves space for the bar. The ticker can be paused and follows reduced motion preferences.

## Private clubhouse

The profile chooser retains Jaylon and Kyle’s existing identities. Passwords are independent and invitations expire after one use or 15 minutes. Members personalize their initials under My account. The sign-in flow uses the selected profile and password. The previous email and SMTP features were removed.

BEAT uses each member’s evaluations, rankings, and curated footage. Members can open a Film Room scorecard, save a private draft, and publish an evaluation without administrative access. Account identity comes from the session, so the scorecard route cannot write the other analyst’s evaluation.

The laptop and the member server share the same SQLite file. Tailscale Serve routes private HTTPS to a loopback listener that checks the proxy identity and then requires a member session. On this laptop the private route and signed-out API denial were verified. Kyle’s device must accept the laptop share before his end-to-end connection can be verified.
The production build, 12 backend tests, 3 frontend unit tests, and 17 Edge tests passed. Edge also opened the live private chooser at a 390 px viewport and confirmed that choosing a profile left the member API locked.

## Homepage BEAT guide

The homepage has a collapsed BEAT guide beneath the conference links. It routes to rankings, Film Room footage, and the comparison scorecard with a native keyboard-accessible disclosure. The guide uses the shared mascot face and needs no account data. The production build and all 18 Edge tests passed. Laptop and phone layouts were reviewed in Edge.

The homepage guide also accepts typed questions and ships with three example prompts. Common identity, name, and navigation questions are matched in the browser and shown one reply at a time. The production build and all 18 Edge tests passed, including typed questions, starter prompts, unknown questions, and navigation on a narrow screen.

BEAT now shows the latest exchange and asks a follow-up after introductory questions and Film Room requests. Visitors can tap a suggested answer or type a reply. Short answers such as "yes" use the active question as context. Game-day choices link to the matching Film Room filter. All 18 Edge tests passed before the final layout refinement. The production build and focused Edge conversation test passed again after the refinement, and the updated panel was reviewed at 390 px.

## BEAT 2.0

The homepage launcher and /beat share the same conversation for the current visit. The conversation is held in browser memory under the current session identity and can be cleared from either view. Opening the dedicated page keeps the thread, and signing out clears it. The clubhouse uses the same original SVG bass drum, including the celebration when an evaluation is published. Eleven facial and motion states share the artwork. Reduced motion leaves the expressions visible and suppresses animation.

The original prompt tree made several unrelated questions lead to the same footage buttons. BEAT now extracts school aliases, subjects, ranking scope, season, and game-day phase from typed questions. It reuses relevant context on later messages and checks the existing same-origin APIs and curated catalogs for facts. Official results, archived positions, and published polls are identified at the point of use. Public answers use published app records. Pending evaluations use the signed-in member’s existing protected dashboard endpoint. The experience uses local conversation rules and shows that in the interface. Its coverage depends on recognized phrasing and available records.
The final production build, 10 frontend unit tests, 12 backend tests, and 18 Edge tests passed. Reviewed the rendered mascot and transcript at laptop and 390 px widths and checked the live /beat route on the running laptop.

The 2026 Band of the Year results appear on the homepage and external rankings finals panel. The frontend build verifies the champion display against the existing band IDs and logo assets.
