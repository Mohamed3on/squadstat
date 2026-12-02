# SquadStat — Domain & Architecture Context

Ubiquitous language for the codebase. Architecture vocabulary — **module, interface,
seam, adapter, depth, leverage, locality** — follows the `codebase-design` skill.

This file records agreed design, not only current reality: some entries are being
established incrementally (see each entry's migration note).

## Transfermarkt parser — `lib/transfermarkt/`

The single **module** that owns Transfermarkt's HTML DOM and CDN conventions. Cheerio is
imported in exactly one place; no other module knows a TM selector or image path. This is
the **seam** between "how Transfermarkt happens to render a page" and everything else.

- **Interface** — one deep parse method per page shape: `parsePlayerTable`,
  `parseManagerTable`, `parseStandings`, `parseProfileHeader`, `parseGroupResults`, … Each
  takes an HTML string and returns typed data; cheerio never appears in the interface.
- **player cell** — the `.inline-table` / `.hauptlink` player mini-table shared by every
  player-listing page. Parsed once into a **player identity** (name, playerId, profileUrl,
  headshot, position). Page-specific columns are read by the caller through a cheerio-free
  **row accessor** — `.text(i)`, `.image(i)`, `.link(i)`. Column positions are page-specific
  (they stay in the caller); the shared DOM walk lives in the module.
- **tmImage** — normalizes a scraped image URL to its largest size (one rule, replacing the
  six ad-hoc size regexes that were scattered across the scrapers). The largest-size word is
  per family (portrait→`header`, crest→`head`, flag→`head`, logo→`header`). It also builds image
  URLs from an id at each family's largest size — `crestUrl` / `flagUrl` / `leagueLogoUrl`, used
  by the refresh scripts and `leagues.ts`. These live in the cheerio-free `image` submodule;
  import them from `@/lib/transfermarkt/image` (not the barrel) so pure/client-reachable callers
  like `leagues.ts` don't pull cheerio into their bundle.
- **attr(i, selector, name)** — a bounded escape hatch on the row accessor for genuinely
  bespoke cells (e.g. the movers page keeps the previous value in a `<span title>`). Prefer
  the typed `text` / `image` / `imageTitle` / `link` accessors.
- **profile header** — owns TM's _presentation_ vocabulary: ribbon → on-loan / new-signing,
  U-squad caps filtering, market-value display. Cross-source reconciliation (header caps vs
  the alpha API) and value typing (`parseMarketValue`) stay in the **fetcher**, not the parser.

Fetching stays out of the parser: `fetchPage` (and the refresh scripts) fetch; the parser is
pure `HTML → data`, so its **interface is the test surface** — exercised against saved-page
fixtures rather than the live site.

**Migration status.** Done: every player-listing scraper (injured, minutes-value, top-scorers,
biggest-movers) parses through `parsePlayerTable`; the profile header through
`parseProfileHeader`; all scraped-image rewriting through `tmImage`. Each step was
parity-verified against a saved fixture (identical output except the intended shift to largest
image sizes) and locked with a fixture test.

Intentionally **not** folded into the module: the bespoke table parses in `fetch-manager`
(managers), `team-form` / `form-analysis` (club standings, chosen among tables by header text),
and `wc/*` (group brackets, fixtures). They parse different entities, not the player-listing
shape, so a shared parser would take table-selection logic as parameters — moving DOM knowledge
into the module's signature rather than concentrating duplication. Their image rewriting already
goes through `tmImage`. `check-mv-updates` (a CI date check with no player identity) likewise
keeps its own three lines of cheerio.

## Data surfaces

The async **server component** is the single data surface for internal data: a page calls the
`lib/` function directly and passes `initialData` to its client component. There is **no
parallel internal REST API**. `app/api/*` exists only for genuinely client-hit or operational
endpoints — player search, manager PPG (deferred), refresh, copy ages, cron.

A route that merely re-wraps a `lib/` function a page already calls is **duplication, not
surface**, and gets deleted. Domain computation (e.g. `findValueCandidates`) lives in `lib/`
and runs server-side once; it is not re-run in the client or behind a route.

## Sources and refreshes

How Transfermarkt data reaches pages without each page view scraping it.

**Source**:
A Transfermarkt dataset the site scrapes as one unit: the league tables, the form tables, the
injury list, top transfers, and each UEFA competition's values or results.
_Avoid_: cache, feed, tag

**Copy**:
A source's last complete scrape and the time it was taken. Pages show copies.
_Avoid_: cache entry, snapshot

**Refresh**:
Re-scraping the sources a page shows, replacing their copies, then re-rendering the page. A
**scheduled refresh** does the same for every source whose copy is older than that source's
maximum age.
_Avoid_: cache bust, revalidate, clear cache

**Refresh plan**:
For each page, the sources a refresh re-scrapes, what it refreshes of the club, nation or player
the page is about, and whether it also starts the data workflow.

**Player refresh**:
A player page's refresh of that player's row of published data: their stats re-fetched and
written to the data bucket within the request (`lib/refresh-player.ts`), instead of a data
workflow run. The data workflow keeps a row newer than its own.

**On-demand scrape**:
A per-club or per-nation Transfermarkt lookup (a club's managers, a nation's squad), scraped
when a page first needs it and reused until it expires.
_Avoid_: source

**Published data**:
The datasets the data workflow scrapes and publishes to the data bucket, which pages read
without a deploy (`lib/data.ts`). Committed to the repo until Nov 2026; `data/` is now a dev
fixture.
_Avoid_: static data

**Data workflow**:
The scheduled GitHub Actions job that produces published data.
_Avoid_: refresh, data refresh (a refresh is something else)

**Migration status.** Done 2026-10-18 (docs/adr/0001): every source is read through its copy,
and the header button and the hourly scheduled refresh are the only scrapers of sources.

## National teams

**National team**:
A country's senior men's team, as Transfermarkt lists and values it: 211 of them, each in one
confederation.
_Avoid_: country, national side

**Call-up**:
The players a national team has selected right now, which Transfermarkt shows as the nation's
squad. The National Teams table's squad size and value per player count the call-up.
_Avoid_: current squad, roster

**Extended squad**:
The call-up plus everyone else picked for the national team in the last 18 months, whether
they played or not (Transfermarkt's list). It is the answer to "who are this nation's players".
_Avoid_: pool, eligible players

**Nationality**:
A player's first citizenship as Transfermarkt lists it. A capped dual national is listed under
the nation they chose, so it usually matches who they play for; for an uncapped one it may not.
_Avoid_: citizenship (for the first one), country

**Value rank**:
A national team's place by value per player of its call-up, among all 211 and within its
confederation.

**Extended squad rank**:
The same place by value per player of the extended squad, among the 50 most valuable nations,
the only ones whose extended squads are valued.

**Call-up gap**:
Call-up value per player ÷ extended squad value per player − 1. Positive means the players
called up are worth more a head than the whole group.

**Second nationality**:
The other citizenship Transfermarkt lists for a dual national, if any.

**Capped**:
Has played at least one senior match for a national team. Youth caps don't count, and a
call-up without playing doesn't either.
_Avoid_: international (as a yes/no)

**Outsider**:
A player a national team could pick but hasn't called up: the rest of its extended squad, plus
tracked players with its nationality, first or second, who aren't capped by another nation.
_Avoid_: snub, uncapped (many outsiders are capped)
