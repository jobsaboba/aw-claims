const state = {
  idx: null,
  season: null,
  current: "",
  data: {},
  tab: "day",
  course: "",
  claim: "",
  query: "",
};

const $ = (sel) => document.querySelector(sel);
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) =>
  ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[ch]));
const num = (v) => Number(v || 0);
const fmtInt = (n) => num(n).toLocaleString("en-GB");

function signedMoney(v) {
  const n = num(v);
  if (Math.abs(n) < 0.005) return "£0.00";
  return `${n < 0 ? "−" : "+"}£${Math.abs(n).toFixed(2)}`;
}
function money0(v) {
  const n = num(v);
  if (Math.abs(n) < 0.005) return "£0.00";
  return `${n < 0 ? "−" : ""}£${Math.abs(n).toFixed(2)}`;
}
function signedPct(v) {
  const n = num(v);
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(1)}%`;
}
function shortDate(value) {
  if (!value) return "—";
  const d = new Date(value + "T12:00:00");
  if (isNaN(d)) return value;
  return d.toLocaleDateString("en-GB", {day: "numeric", month: "short"});
}
function longDate(value) {
  const d = new Date(value + "T12:00:00");
  if (isNaN(d)) return value;
  return d.toLocaleDateString("en-GB",
    {weekday: "long", day: "numeric", month: "long", year: "numeric"});
}
function monthLabel(ym) {
  if (!ym) return "";
  const d = new Date(ym + "-01T12:00:00");
  if (isNaN(d)) return ym;
  return d.toLocaleDateString("en-GB", {month: "short", year: "numeric"});
}
function monthYear(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T12:00:00");
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString("en-GB", {month: "short", year: "numeric"});
}
function clockTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d)) return "";
  return d.toLocaleTimeString("en-GB", {hour: "2-digit", minute: "2-digit"});
}
function clsSign(v) {
  const n = num(v);
  return n > 0 ? "pos" : n < 0 ? "neg" : "";
}

async function getJson(path) {
  const r = await fetch(path, {cache: "no-store"});
  if (!r.ok) throw new Error(`missing ${path}`);
  return r.json();
}
async function loadDay(dstr) {
  if (state.data[dstr]) return state.data[dstr];
  const day = await getJson(`data/${dstr}.json`);
  state.data[dstr] = day;
  return day;
}
function ascDays() {
  return ((state.idx && state.idx.days) || []).slice().reverse();
}

/* ------------------------------------------------------------------ hero */
function renderHero() {
  const season = state.season;
  if (!season) return;
  const level = season.level || {};
  const counts = season.counts || {};
  const period = season.period || {};
  const year = (period.first || "").slice(0, 4) || "2026";
  $("#heroLabel").textContent = `${year} replay · £1 level win-only`;
  const pl = $("#heroPl");
  const profit = num(level.profit);
  pl.textContent = signedMoney(profit);
  pl.className = "hero-pl " + (profit > 0 ? "pos" : profit < 0 ? "neg" : "flat");
  $("#heroSub").innerHTML =
    `<b>${fmtInt(level.bets)}</b> settled · <b>${fmtInt(level.wins)}</b> winners · ` +
    `<b>${num(level.place_rate).toFixed(1)}%</b> placed`;
  $("#heroQual").textContent = fmtInt(counts.qualifiers);
  $("#heroSplit").textContent =
    `${fmtInt(counts.settled)} settled · ${fmtInt(counts.pending)} pending`;
  $("#heroBets").textContent = fmtInt(level.bets);
  $("#heroWins").textContent = fmtInt(level.wins);
  $("#heroWin").textContent = `${num(level.win_rate).toFixed(1)}%`;
  const roi = $("#heroRoi");
  roi.textContent = signedPct(level.roi);
  roi.className = clsSign(level.roi);
}

/* ------------------------------------------------------------------- day */
function renderSummary(day) {
  const c = day.counts || {};
  const led = day.ledger || {};
  const chips = [
    `<span class="chip hot"><b>${fmtInt(c.horses)}</b> ${c.horses === 1 ? "runner" : "runners"}</span>`,
    `<span class="chip"><b>${fmtInt(c.races)}</b> ${c.races === 1 ? "race" : "races"}</span>`,
    `<span class="chip"><b>${fmtInt(c.meetings)}</b> ${c.meetings === 1 ? "meeting" : "meetings"}</span>`,
  ];
  if (num(c.settled)) {
    chips.push(`<span class="chip win"><b>${fmtInt(c.winners)}</b> won</span>`);
  }
  if (num(led.pending)) {
    chips.push(`<span class="chip"><b>${fmtInt(led.pending)}</b> pending</span>`);
  }
  if (num(c.doubtful)) {
    chips.push(`<span class="chip"><b>${fmtInt(c.doubtful)}</b> doubtful</span>`);
  }
  $("#summary").innerHTML = chips.join("");
}

function renderDaybook(day) {
  const led = day.ledger || {};
  const settled = num(led.settled);
  const pnl = num(led.pnl);
  const winPct = settled ? `${(100 * num(led.wins) / settled).toFixed(1)}%` : "—";
  const roi = settled ? signedPct(led.roi) : "—";
  const pnlCls = settled ? clsSign(pnl) : "dim";
  const roiCls = settled ? clsSign(led.roi) : "dim";
  $("#daybook").innerHTML = `
    <div><span>Day P/L</span><b class="${pnlCls}">${settled ? signedMoney(pnl) : "—"}</b></div>
    <div><span>Settled</span><b>${settled} / ${fmtInt(day.counts ? day.counts.horses : 0)}</b></div>
    <div><span>Win %</span><b>${winPct}</b></div>
    <div><span>ROI</span><b class="${roiCls}">${roi}</b></div>`;
}

function renderClaimFilter(day) {
  const byClaim = (day.counts && day.counts.by_claim) || {};
  const claims = Object.keys(byClaim).sort((a, b) => Number(a) - Number(b));
  if (state.claim && !claims.includes(state.claim)) state.claim = "";
  const total = num(day.counts && day.counts.horses);
  let html = `<button class="fchip ${state.claim ? "" : "on"}" data-claim=""
    aria-pressed="${state.claim ? "false" : "true"}">All <b>${fmtInt(total)}</b></button>`;
  for (const claim of claims) {
    const count = byClaim[claim] || 0;
    html += `<button class="fchip ${state.claim === claim ? "on" : ""} ${count ? "" : "zero"}"
      data-claim="${esc(claim)}" aria-pressed="${state.claim === claim ? "true" : "false"}">${esc(claim)} lb <b>${count}</b></button>`;
  }
  const el = $("#claimFilter");
  el.innerHTML = html;
  el.querySelectorAll(".fchip").forEach((btn) =>
    btn.addEventListener("click", () => {
      state.claim = btn.dataset.claim;
      renderDay();
    }));
}

function renderCourses(day) {
  const select = $("#course");
  const meetings = [...new Set((day.races || []).map((r) => r.meeting))].sort();
  if (state.course && !meetings.includes(state.course)) state.course = "";
  select.innerHTML = `<option value="">All courses</option>` +
    meetings.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join("");
  select.value = state.course;
  select.onchange = () => {
    state.course = select.value;
    renderDay();
  };
}

function resultPill(q) {
  if (!q.result) return "";
  if (q.pos === 1) {
    const gain = Math.max(0, num(q.dec) - 1);
    return `<span class="res won">WON +£${gain.toFixed(2)}</span>`;
  }
  if (q.pos >= 2 && q.pos <= 3) return `<span class="res placed">${esc(q.result)}</span>`;
  if (q.pos > 3) return `<span class="res ran">${esc(q.result)}</span>`;
  return `<span class="res casualty">${esc(q.result)}</span>`;
}

function lastRunHtml(q) {
  const lto = q.last_run;
  const multi = q.runs_window > 1
    ? `<span class="tag multi">${q.runs_window} runs in 14d</span>` : "";
  if (!lto) {
    return `<div class="rline3"><span class="lto">LTO</span> details unavailable${multi}</div>`;
  }
  const bits = [];
  if (lto.result) {
    const good = lto.pos === 1 ? ' class="good"' : "";
    bits.push(`<b${good}>${esc(lto.result)}</b>${lto.runners ? "/" + lto.runners : ""}`);
  } else {
    bits.push("ran");
  }
  if (lto.meeting) bits.push(esc(lto.meeting));
  if (lto.distance) bits.push(esc(lto.distance));
  if (lto.date) bits.push(esc(shortDate(lto.date)));
  if (lto.odds) bits.push(esc(lto.odds));
  const title = lto.comment ? ` title="${esc(lto.comment)}"` : "";
  return `<div class="rline3"${title}><span class="lto">LTO</span> ${bits.join(" · ")}${multi}</div>`;
}

function runnerHtml(runner) {
  const status = runner.status === "DOUBTFUL"
    ? `<span class="tag doubtful">doubtful</span>` : "";
  const cloth = runner.cloth ? `<span class="cloth">${runner.cloth}</span>` : "";
  const form = runner.form ? `<span class="form">${esc(runner.form)}</span>` : "";
  const claim = runner.claim
    ? `<span class="claimtag">${esc(runner.claim)} lb claim</span>` : "";
  const people = [];
  if (runner.trainer) people.push(`<span>${esc(runner.trainer)}</span>`);
  if (runner.jockey) people.push(`<span>${esc(runner.jockey)}</span>`);
  const peopleHtml = people.length
    ? `<span class="dot">·</span>${people.join('<span class="dot">·</span>')}` : "";
  const heat = runner.days <= 7 ? "hot" : "cool";
  const openOdds = runner.morning_odds && runner.morning_odds !== runner.odds
    ? `<span class="mopen" title="Morning price">${esc(runner.morning_odds)} →</span>` : "";
  let cls = "";
  if (runner.pos === 1) cls = "won";
  else if (runner.pos >= 2 && runner.pos <= 3) cls = "placed";
  else if (runner.status === "DOUBTFUL") cls = "doubtful";

  return `<div class="runner ${cls}">
    <div class="daybadge ${heat}" title="Last ran ${runner.days} ${runner.days === 1 ? "day" : "days"} ago">
      ${runner.days}<span>d</span>
    </div>
    <div class="rbody">
      <div class="rline1">${cloth}<b>${esc(runner.horse)}</b>${form}
        ${status}${resultPill(runner)}<span class="odds">${openOdds}${esc(runner.odds || "—")}</span>
      </div>
      <div class="rline2">${claim}${peopleHtml}</div>
      ${lastRunHtml(runner)}
    </div>
  </div>`;
}

function raceHtml(race) {
  const country = race.country && race.country !== "ENG" && race.country !== "GB"
    ? `<span class="country ${race.country === "IRE" ? "ire" : ""}">${esc(race.country)}</span>` : "";
  const meta = [race.distance, race.class ? `Cl ${race.class}` : "",
    race.runners_total ? `${race.runners_total} runners` : ""].filter(Boolean).join(" · ");
  const shown = race._picked ?? race.runners.length;
  const total = race._of ?? race.runners.length;
  const qualifierText = shown === total
    ? `${total} qualifier${total === 1 ? "" : "s"}`
    : `${shown} of ${total} qualifiers shown`;
  const sub = [qualifierText, race.going].filter(Boolean).map(esc).join(" · ");
  return `<section class="race">
    <div class="rhead">
      <span class="rtime">${esc(race.time)}</span>
      <span class="rplace">${esc(race.meeting)}</span>${country}
      <span class="rmeta">${esc(meta)}</span>
    </div>
    ${race.name ? `<div class="rname">${esc(race.name)}</div>` : ""}
    <div class="rsub">${sub}</div>
    ${race.runners.map(runnerHtml).join("")}
  </section>`;
}

function updateDateNav() {
  const days = ascDays();
  const i = days.indexOf(state.current);
  $("#prevDay").disabled = i <= 0;
  $("#nextDay").disabled = i < 0 || i >= days.length - 1;
  $("#latestBtn").disabled = state.current === (state.idx && state.idx.latest);
  const input = $("#datePick");
  if (state.current) input.value = state.current;
  if (state.idx) {
    input.min = state.idx.first || "";
    input.max = state.idx.latest || "";
  }
}

function renderDay() {
  const day = state.data[state.current];
  if (!day) {
    $("#races").innerHTML = `<div class="none">Could not load this day's card.</div>`;
    return;
  }
  $("#dateLong").textContent = longDate(day.date);
  renderSummary(day);
  renderDaybook(day);
  renderClaimFilter(day);
  renderCourses(day);

  const query = state.query.trim().toLowerCase();
  const races = (day.races || []).map((race) => {
    const all = race.runners || [];
    const filtered = all.filter((r) => {
      if (state.claim && String(r.claim) !== state.claim) return false;
      if (query) {
        const hay = [r.horse, r.trainer, r.jockey, race.name, race.meeting]
          .join(" ").toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
    return {...race, runners: filtered, _picked: filtered.length, _of: all.length};
  }).filter((race) => {
    if (!race.runners.length) return false;
    return !state.course || race.meeting === state.course;
  });

  const box = $("#races");
  if (!races.length) {
    const filtered = state.claim || state.course || query;
    box.innerHTML = filtered
      ? `<div class="none">No runners match these filters.</div>`
      : `<div class="none"><b>No qualifiers this day.</b><br>No all-weather runner over 5/1 ran in the last 14 days with a claiming jockey on.</div>`;
  } else {
    box.innerHTML = races.map(raceHtml).join("");
  }

  updateDateNav();
  const updated = clockTime(day.generated);
  $("#stamp").textContent = updated
    ? `data updated ${updated} · ${longDate(day.date)}` : "";
}

async function selectDay(dstr) {
  state.current = dstr;
  state.course = "";
  state.claim = "";
  state.query = "";
  const search = $("#search");
  if (search) search.value = "";
  updateDateNav();
  try {
    await loadDay(dstr);
    renderDay();
    $("#offline").classList.remove("show");
  } catch (e) {
    $("#races").innerHTML = `<div class="none">Could not load ${esc(shortDate(dstr))}.</div>`;
  }
}

/* ---------------------------------------------------------------- season */
function renderSeason() {
  const season = state.season;
  if (!season) return;
  const level = season.level || {};
  const counts = season.counts || {};
  const equity = season.equity || {};
  const period = season.period || {};
  const year = (period.first || "").slice(0, 4) || "2026";
  $("#seasonTitle").textContent = `${year} replay`;
  $("#seasonPeriod").textContent = period.first
    ? `${longDate(period.first)} → ${longDate(period.last)}` : "—";

  const tiles = [
    ["Qualifiers", fmtInt(counts.qualifiers), ""],
    ["Settled", fmtInt(level.bets), ""],
    ["Winners", fmtInt(level.wins), ""],
    ["Win %", `${num(level.win_rate).toFixed(1)}%`, ""],
    ["Placed", `${num(level.place_rate).toFixed(1)}%`, ""],
    ["P/L", signedMoney(level.profit), clsSign(level.profit)],
    ["ROI", signedPct(level.roi), clsSign(level.roi)],
    ["Max drawdown", money0(equity.max_drawdown), ""],
  ];
  $("#seasonStats").innerHTML = tiles.map(([label, value, cls]) =>
    `<div><span>${esc(label)}</span><b class="${cls}">${esc(value)}</b></div>`).join("");

  renderChart(season.chart || []);
  $("#curveNote").textContent = `cumulative £1 P/L · low ${money0(equity.low)}`;
  $("#chartLow").textContent = `low ${money0(equity.low)}`;
  $("#chartHigh").textContent = `max drawdown ${money0(equity.max_drawdown)}`;

  renderSeasonTable("#monthTable", ["Month", "Bets", "W", "Win%", "P/L", "ROI"],
    (season.monthly || []).filter((m) => num(m.bets) > 0).map((m) => [
      monthLabel(m.month), fmtInt(m.bets), fmtInt(m.wins),
      `${num(m.win_rate).toFixed(1)}%`, signedMoney(m.profit),
      signedPct(m.roi), clsSign(m.roi),
    ]));

  renderSeasonTable("#courseTable", ["Course", "Bets", "W", "Win%", "P/L", "ROI"],
    (season.by_course || []).map((c) => [
      c.course, fmtInt(c.bets), fmtInt(c.wins),
      `${num(c.win_rate).toFixed(1)}%`, signedMoney(c.profit),
      signedPct(c.roi), clsSign(c.roi),
    ]));

  renderSeasonTable("#claimTable", ["Claim", "Bets", "W", "Win%", "P/L", "ROI"],
    (season.by_claim || []).map((c) => [
      `${c.claim} lb`, fmtInt(c.bets), fmtInt(c.wins),
      `${num(c.win_rate).toFixed(1)}%`, signedMoney(c.profit),
      signedPct(c.roi), clsSign(c.roi),
    ]));

  renderRecords(season.records || {});
}

function renderSeasonTable(sel, headers, rows) {
  const head = `<thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>`;
  const body = rows.length
    ? rows.map((r) => {
        const roiCls = r[6] || "";
        return `<tr>${r.slice(0, 6).map((cell, i) => {
          const cls = i === 5 ? roiCls : "";
          return `<td${cls ? ` class="${cls}"` : ""}>${esc(cell)}</td>`;
        }).join("")}</tr>`;
      }).join("")
    : `<tr><td colspan="${headers.length}">No settled picks yet.</td></tr>`;
  $(sel).innerHTML = head + `<tbody>${body}</tbody>`;
}

function renderChart(chart) {
  const el = $("#chart");
  if (!chart.length) {
    el.innerHTML = `<div class="none">No chart data yet.</div>`;
    return;
  }
  const W = 520, H = 180, L = 10, R = 10, T = 12, B = 24;
  const vals = chart.map((p) => num(p[1]));
  let min = Math.min(0, ...vals);
  let max = Math.max(0, ...vals);
  if (max - min < 0.01) max = min + 1;
  const span = max - min;
  const x = (i) => L + (W - L - R) * (i / Math.max(1, chart.length - 1));
  const y = (v) => T + (H - T - B) * (1 - (v - min) / span);
  const pts = chart.map((p, i) => `${x(i).toFixed(1)},${y(num(p[1])).toFixed(1)}`).join(" ");
  const zeroY = y(0).toFixed(1);
  const firstX = x(0).toFixed(1);
  const lastX = x(chart.length - 1).toFixed(1);
  const area = `${firstX},${zeroY} ${pts} ${lastX},${zeroY}`;
  const final = vals[vals.length - 1];
  const color = final < 0 ? "#fb7185" : "#38d9c0";
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Cumulative £1 profit and loss through the season">
    <defs>
      <linearGradient id="awc-fill" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="${color}" stop-opacity=".30"/>
        <stop offset="1" stop-color="${color}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <line x1="${L}" x2="${W - R}" y1="${zeroY}" y2="${zeroY}" stroke="#27414f" stroke-width="1" stroke-dasharray="3 4"/>
    <polygon points="${area}" fill="url(#awc-fill)"/>
    <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    <text x="${L}" y="${H - 7}" fill="#5d7482" font-size="10">${esc(monthYear(chart[0][0]))}</text>
    <text x="${W - R}" y="${H - 7}" fill="#5d7482" font-size="10" text-anchor="end">${esc(monthYear(chart[chart.length - 1][0]))}</text>
  </svg>`;
}

function renderRecords(rec) {
  const items = [];
  const big = rec.biggest_winner;
  items.push(["Biggest winner", big
    ? `${esc(big.horse)} <b>${esc(big.odds)}</b><br><span class="tiny">${esc(shortDate(big.date))} · ${esc(big.course)} · ${esc(big.claim)} lb claim · ${esc(big.days)}d</span>`
    : "—"]);
  const bd = rec.best_day, wd = rec.worst_day;
  items.push(["Best day", bd
    ? `<span class="${clsSign(bd.profit)}">${signedMoney(bd.profit)}</span><br><span class="tiny">${esc(shortDate(bd.date))} · ${bd.wins} wins from ${bd.bets}</span>`
    : "—"]);
  items.push(["Worst day", wd
    ? `<span class="${clsSign(wd.profit)}">${signedMoney(wd.profit)}</span><br><span class="tiny">${esc(shortDate(wd.date))} · ${wd.wins} wins from ${wd.bets}</span>`
    : "—"]);
  const bm = rec.best_month;
  items.push(["Best month", bm
    ? `<span class="${clsSign(bm.profit)}">${signedMoney(bm.profit)}</span><br><span class="tiny">${esc(monthLabel(bm.month))} · ${bm.wins} wins from ${bm.bets}</span>`
    : "—"]);
  items.push(["Longest losing run", rec.longest_losing_run
    ? `${rec.longest_losing_run} settled picks` : "—"]);
  $("#records").innerHTML = items.map(([label, value]) =>
    `<div class="rec"><span>${esc(label)}</span><b>${value}</b></div>`).join("");
  $("#recordsNote").textContent = "£1 level stakes";
}

/* ----------------------------------------------------------------- rules */
function renderRules() {
  const season = state.season;
  if (!season) return;
  const level = season.level || {};
  const counts = season.counts || {};
  const period = season.period || {};
  const pnl = num(level.profit);
  $("#rulesPeriod").textContent = period.first ? `${period.first} → ${period.last}` : "";
  const tiles = [
    ["Qualifiers", fmtInt(counts.qualifiers), ""],
    ["Settled", fmtInt(level.bets), ""],
    ["Winners", fmtInt(level.wins), ""],
    ["Win %", `${num(level.win_rate).toFixed(1)}%`, ""],
    ["P/L", signedMoney(pnl), clsSign(pnl)],
    ["ROI", signedPct(level.roi), clsSign(level.roi)],
  ];
  $("#rulesSnapshot").innerHTML = tiles.map(([label, value, cls]) =>
    `<div><span>${esc(label)}</span><b class="${cls}">${esc(value)}</b></div>`).join("");
  const word = pnl < 0 ? "negative" : pnl > 0 ? "positive" : "flat";
  $("#rulesNote").textContent =
    `The 2026 replay is ${word}: ${signedMoney(pnl)} across ${fmtInt(level.bets)} settled £1 win-only bets ` +
    `(${signedPct(level.roi)} ROI) with ${fmtInt(level.wins)} winners (${num(level.win_rate).toFixed(1)}%). ` +
    `The angle is a finder and paper tracker — check each price yourself and only stake what you can afford to lose.`;
}

/* ------------------------------------------------------------------ tabs */
function setTab(tab) {
  state.tab = tab;
  document.querySelectorAll(".tab").forEach((btn) => {
    const on = btn.dataset.tab === tab;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-selected", on ? "true" : "false");
  });
  document.querySelectorAll(".tabpane").forEach((pane) => {
    pane.hidden = pane.id !== `tab-${tab}`;
  });
}

/* ------------------------------------------------------------------ boot */
async function load() {
  const btn = $("#reload");
  btn.classList.add("spin");
  try {
    const [idx, season] = await Promise.all([
      getJson("data/index.json"),
      getJson("data/season.json"),
    ]);
    state.idx = idx;
    state.season = season;
    renderHero();
    renderSeason();
    renderRules();
    if (state.tab === "season") renderSeason();
    if (state.tab === "rules") renderRules();
    if (!idx.days || !idx.days.length) throw new Error("empty index");
    if (!state.current || !idx.days.includes(state.current)) {
      state.current = idx.latest || idx.days[0];
    }
    updateDateNav();
    await loadDay(state.current);
    renderDay();
    $("#offline").classList.remove("show");
  } catch (e) {
    $("#offline").classList.add("show");
    $("#races").innerHTML = `<div class="none">No downloaded card yet.<br>Connect once to load today's runners.</div>`;
  }
  btn.classList.remove("spin");
}

document.querySelectorAll(".tab").forEach((btn) =>
  btn.addEventListener("click", () => setTab(btn.dataset.tab)));

$("#prevDay").addEventListener("click", () => {
  const days = ascDays();
  const i = days.indexOf(state.current);
  if (i > 0) selectDay(days[i - 1]);
});
$("#nextDay").addEventListener("click", () => {
  const days = ascDays();
  const i = days.indexOf(state.current);
  if (i >= 0 && i < days.length - 1) selectDay(days[i + 1]);
});
$("#latestBtn").addEventListener("click", () => {
  if (state.idx && state.idx.latest) selectDay(state.idx.latest);
});
$("#datePick").addEventListener("change", (e) => {
  const v = e.target.value;
  if (!state.idx) return;
  if (state.idx.days.includes(v)) {
    selectDay(v);
  } else {
    updateDateNav();
  }
});
$("#reload").addEventListener("click", () => {
  state.data = {};
  state.idx = null;
  state.season = null;
  state.current = "";
  load();
});
$("#search").addEventListener("input", (e) => {
  state.query = e.target.value;
  renderDay();
});

let deferredInstall = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstall = e;
  const b = $("#installBtn");
  b.hidden = false;
});
$("#installBtn").addEventListener("click", () => {
  if (deferredInstall) {
    deferredInstall.prompt();
    deferredInstall = null;
    $("#installBtn").hidden = true;
  }
});
if (window.matchMedia && !matchMedia("(display-mode: standalone)")) {
  setTimeout(() => {
    if (!deferredInstall) $("#installBanner").classList.add("show");
  }, 2500);
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js?v=" + Date.now(),
    {updateViaCache: "none"}).catch(() => {});
}

load();
