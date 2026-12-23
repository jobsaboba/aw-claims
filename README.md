# AW Claims

**Live app:** <https://jobsaboba.github.io/aw-claims/>

All-weather longshots with a claiming jockey booked. Every declared runner in a
**UK or Ireland all-weather flat race** who is:

- **over 5/1** — strictly bigger than 5/1 (decimal > 6.00, so 11/2 and up)
- **last ran 1–14 days ago** — 14 days max and under, at least one day
- **ridden by a claiming jockey** — a published allowance of 1 lb or more
- **declared** — non-runners and withdrawn horses are excluded; `DOUBTFUL`
  runners stay in and are marked

## What the app shows

- **Day** tab: today's (or any stored day's) qualifiers race by race in off-time
  order. Each runner shows the days badge, horse, form, price, claiming
  allowance, trainer, jockey and the last run (finish, course, distance, date,
  price; hover for the comment). Doubtful runners are flagged, and results
  appear as the afternoon progresses.
- Filters for claiming allowance, course and a horse/trainer/jockey search.
- **Season** tab: the full 2026 replay with equity curve, month-by-month,
  by-course and by-claim breakdowns, and records.
- **Rules** tab: the filter in plain English, the paper-record convention and
  an honest snapshot of the 2026 numbers.
- Installable phone-first PWA with an offline shell and last-downloaded cards.

## The rule, precisely

Scope is UK & Ireland all-weather: **Wolverhampton, Kempton, Lingfield,
Southwell, Chelmsford City, Newcastle and Dundalk**. The card's surface must be
all-weather (`ALLWEATHER`, `POLYTRACK` or `TAPETA`); turf races at the
dual-purpose tracks are excluded.

For each declared runner:

```
country in {GB, IRE}
odds_decimal > 6.00          # over 5/1, i.e. 11/2+
1 <= last_ran_days <= 14
jockey_claim >= 1            # lb; absent/0 = no claim
```

`jockey_claim` comes from the Sporting Life racecard. A missing key means the
rider has no published claim and is excluded.

## Paper record

The app and console are a **finder and paper tracker** — no bankroll, no
compounding:

- £1 level stakes, win-only, per qualifying runner.
- A winner returns its decimal price (stake + profit); everything else loses
  the £1, including fallers, unseated riders and refused-to-race.
- Settled at the racecard price, which is the final SP once the race is
  weighed in. Non-runners and abandoned/void races are no bet.
- Two qualifiers in one race are two separate £1 bets.
- **Live days freeze at the morning publish.** Later refreshes update the
  prices, results and form of that day's selected runners, but do not add
  hindsight qualifiers or drop a runner because the price drifted. A runner
  that becomes a non-runner drops out. The morning price is kept and shown as
  “was → now” when it differs from the latest/SP price.

### 2026 replay — honest headline

Coverage is 1 January to 22 December 2026 (the family store starts in 2026;
22 December is the last completed day at launch). Every cached all-weather card
in that window was refreshed to its final result, so every replay qualifier is
settled. The angle is **not profitable** in this sample:

| | All AW | UK only | Dundalk |
|---|---:|---:|---:|
| Settled £1 bets | 1,154 | 849 | 305 |
| Wins | 66 (5.7%) | 48 (5.7%) | 18 (5.9%) |
| Placed 1–3 | 259 (22.4%) | 199 (23.4%) | 60 (19.7%) |
| P/L | **−£413.50** | −£292.00 | −£121.50 |
| ROI | **−35.8%** | −34.4% | −39.8% |

Biggest winner: **Aigeas, 33/1** (Kempton, 2 September 2026, 3 lb claim, ran
7 days earlier). Longest losing run: 70 settled picks. The month-by-month and
course tables in the app show where the losses came from; May 2026 (+£11.50)
was the only profitable month. The replay was backfilled from settled cards,
so its qualifiers use the final card/SP price. The five non-completion losers
(3 unseated, 1 pulled up, 1 refused) are counted as losing £1 bets; abandoned
and void races are excluded.

## Sources and timing

- **Races and runners:** the family's full-racing store,
  `~/racing-scripts/ult_store/<date>.json`, built from Sporting Life's GB/IE
  racecards.
- **Claims, odds, last run, form and results:** the cached Sporting Life
  racecard for each race (`~/racing-scripts/cache/res-<date>-<race_id>.html`).
- **Morning publish:** 07:10. The script refreshes the full-racing store,
  re-fetches all of today's all-weather racecards, freezes today's selections,
  builds and pushes the app.
- **Through the afternoon:** the family `results-refresh.sh` loop runs
  `aw_claims.py --refresh --publish --no-color` every 30 minutes
  (13:00–23:30). AW Claims re-fetches its own all-weather cards (the shared
  backfill only rebuilds from cached pages), updates the frozen day's
  results/SPs and pushes whenever something changed.

## Commands

```bash
aw-claims                                      # console readout for today
aw-claims --date 2026-12-19                    # any day in the store
aw-claims --refresh                            # refresh today's cards first
aw-claims --backfill 14                       # last 14 days, console
aw-claims --season 2026                        # rebuild the season, console
aw-claims --summary                            # print the season summary
aw-claims --publish --no-color                 # build today, commit and push
aw-claims --refresh --publish --no-color       # refresh cards, build, push
aw-claims --date 2026-12-22 --refresh          # refetch a past day's AW cards
aw-claims --season 2026 --publish              # rebuild non-frozen days + publish
aw-claims --date 2026-12-19 --json             # machine-readable day
```

`--publish` on a single day freezes that day's selections on first build and
merges later refreshes into them. `--season` / `--backfill` replay non-frozen
days from the cached cards and preserve live frozen days as the sheet of
record.

Useful options: `--min-days`, `--max-days`, `--no-push`, `--open`,
`--no-color`, `--verbose`. The bare `aw-claims` wrapper calls
`python3 ~/racing-scripts/aw_claims.py`.

## Automation

| When | What |
| --- | --- |
| 07:10 daily | `/home/dave/.local/bin/aw-claims-morning.sh` — refresh today's store, build and publish |
| Every 30 min, 13:00–23:30 | block in `/home/dave/.local/bin/results-refresh.sh` — rebuild and publish after the store refresh |
| Crontab | `10 7 * * * /home/dave/.local/bin/aw-claims-morning.sh` |

Logs: `~/racing-scripts/cache/aw-claims-morning.log` (trimmed to the last 300
lines past 100 KB).

## Files

| Path | Purpose |
| --- | --- |
| `/home/dave/racing-scripts/aw_claims.py` | builder, console output, publisher |
| `/home/dave/.local/bin/aw-claims` | CLI wrapper |
| `/home/dave/.local/bin/aw-claims-morning.sh` | 07:10 cron publish |
| `/home/dave/projects/aw-claims/` | static PWA (GitHub Pages, `main` root) |
| `data/<date>.json` | one compact card per day, with `ledger` and runners |
| `data/season.json` | 2026 replay summary and tables |
| `data/index.json` | day list and per-day counts/P&L |

## Limits

- The store only covers 2026, so the replay is a single partial season, not a
  multi-year proof.
- `last_ran_days` is Sporting Life's published days-since-last-run figure. If
  a horse's latest start is outside the GB/IE previous-results feed the LTO
  line says “details unavailable”, but the 14-day gate still uses the card's
  figure. Debutants have no `last_ran_days` and are excluded.
- Historical cards fetched later can lack an earlier LTO line when the horse
  has run more than six times since; the live/current day is unaffected.
- Morning prices are a snapshot and move. The 2026 backfill qualifies on the
  settled card price (SP); live days from launch qualify on the frozen morning
  card and still settle at the final SP. Neither is necessarily a price you
  could take.
- This is not betting advice or a guarantee. 18+. If gambling stops being fun,
  contact GamCare on 0808 8020 133 or BeGambleAware.
- Not affiliated with Sporting Life or any bookmaker.
