// Markup for the goal system. These functions only turn data into HTML
// strings; app.mjs owns the state and the event handling. Anything typed by a
// person goes through escapeHtml.

import {
  dailyHabits,
  describeDaysLeft,
  formatMetricValue,
  formatShortDate,
  habitStreak,
  habitWeekCount,
  HABITS,
  metricEntries,
  metricProgress,
  weeklyHabits,
  weekDays,
  weekSummary,
} from "./goals-system.mjs";

export function escapeHtml(value = "") {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// ---------------------------------------------------------------------------
// Daily checklist

function habitRow(habit, log, dateKey, todayKey) {
  const done = log?.[dateKey]?.[habit.id] === true;
  let meta = "";
  if (habit.target >= 7) {
    const streak = habitStreak(log, habit.id, todayKey);
    if (streak >= 2) meta = `${streak} day streak`;
  } else {
    const count = habitWeekCount(log, habit.id, dateKey);
    meta = `${count}/${habit.target} this week`;
  }
  const met = habit.target < 7 && habitWeekCount(log, habit.id, dateKey) >= habit.target;
  return `<button class="goal-item habit-item ${done ? "done" : ""} ${met ? "week-met" : ""}" type="button" data-habit="${escapeHtml(habit.id)}" aria-pressed="${done}">
    <span class="goal-check"></span><span class="goal-text">${escapeHtml(habit.label)}</span>${meta ? `<small class="habit-meta">${escapeHtml(meta)}</small>` : ""}
  </button>`;
}

export function habitListHtml(log, dateKey, todayKey, habits = HABITS) {
  const daily = dailyHabits(habits).map((habit) => habitRow(habit, log, dateKey, todayKey)).join("");
  const weekly = weeklyHabits(habits).map((habit) => habitRow(habit, log, dateKey, todayKey)).join("");
  return `<div class="habit-group">${daily}</div><p class="habit-subhead">A few times a week</p><div class="habit-group">${weekly}</div>`;
}

// ---------------------------------------------------------------------------
// Deadline alerts and the deadline list

export function alertsHtml(alerts, next) {
  if (!alerts.length) {
    if (!next) return `<p class="alert-empty">No deadlines coming up.</p>`;
    return `<p class="alert-empty">Nothing due in the next 30 days. Next up: <b>${escapeHtml(next.label)}</b>, ${escapeHtml(describeDaysLeft(next.daysLeft).toLowerCase())}.</p>`;
  }
  return `<ul class="alert-list">${alerts.map((item) => `<li class="alert-item ${item.status}">
    <span class="alert-when">${escapeHtml(describeDaysLeft(item.daysLeft))}</span><span class="alert-label">${escapeHtml(item.label)}</span>
  </li>`).join("")}</ul>`;
}

export function deadlinesHtml(list) {
  if (!list.length) return `<p class="alert-empty">No deadlines yet.</p>`;
  return `<ul class="deadline-list">${list.map((item) => {
    const dateText = item.date ? `${formatShortDate(item.date)}${item.approx ? " (about)" : ""}` : "Add the date";
    const needsDate = item.date === null || item.approx;
    const dateInput = !item.custom && needsDate && !item.done
      ? `<label class="deadline-date"><span>${item.date ? "Exact date" : "Set date"}</span><input type="date" data-deadline-date="${escapeHtml(item.id)}" value="${escapeHtml(item.date || "")}" min="2026-12-01" max="2028-12-31" aria-label="Date for ${escapeHtml(item.label)}" /></label>`
      : "";
    const remove = item.custom
      ? `<button class="icon-button deadline-remove" type="button" data-deadline-remove="${escapeHtml(item.id)}" aria-label="Remove ${escapeHtml(item.label)}"><i data-lucide="trash-2"></i></button>`
      : "";
    const when = item.done ? "Done" : describeDaysLeft(item.daysLeft);
    return `<li class="deadline ${item.status}">
      <button class="deadline-check goal-item ${item.done ? "done" : ""}" type="button" data-deadline-done="${escapeHtml(item.id)}" aria-pressed="${item.done}" aria-label="${item.done ? "Mark not done" : "Mark done"}: ${escapeHtml(item.label)}"><span class="goal-check"></span></button>
      <div class="deadline-body"><b>${escapeHtml(item.label)}</b><small>${escapeHtml(dateText)}</small>${dateInput}</div>
      <span class="deadline-when">${escapeHtml(when)}</span>${remove}
    </li>`;
  }).join("")}</ul>`;
}

// ---------------------------------------------------------------------------
// Progress numbers

function sparkline(entries, metric) {
  const recent = entries.slice(-12);
  if (!recent.length) return "";
  const width = 120;
  const height = 34;
  const values = recent.map((entry) => entry.value);
  const low = Math.min(...values, metric.start ?? Infinity, metric.goal);
  const high = Math.max(...values, metric.goal);
  const span = high - low || 1;
  const y = (value) => (height - 4 - ((value - low) / span) * (height - 8)).toFixed(1);
  const x = (index) => (recent.length === 1 ? width / 2 : 4 + (index / (recent.length - 1)) * (width - 8)).toFixed(1);
  const points = recent.map((entry, index) => `${x(index)},${y(entry.value)}`).join(" ");
  const last = recent.length - 1;
  return `<svg class="metric-spark" viewBox="0 0 ${width} ${height}" role="img" aria-label="Last ${plural(recent.length, "entry")}, goal ${metric.goal}">
    <line class="spark-goal" x1="0" x2="${width}" y1="${y(metric.goal)}" y2="${y(metric.goal)}"></line>
    ${recent.length > 1 ? `<polyline class="spark-line" points="${points}"></polyline>` : ""}
    <circle class="spark-dot" cx="${x(last)}" cy="${y(recent[last].value)}" r="3"></circle>
  </svg>`;
}

const BADGES = {
  empty: ["No number yet", "empty"],
  reached: ["Goal reached", "reached"],
  "on-pace": ["On pace", "on-pace"],
  behind: ["Behind pace", "behind"],
  going: ["In progress", "going"],
};

function unitText(metric) {
  if (metric.unit === "%") return "%";
  if (metric.unit === "$ a month") return " a month";
  return metric.prefix ? "" : ` ${metric.unit}`;
}

function goalLine(metric, deadlineText) {
  const goalText = `${formatMetricValue(metric, metric.goal)}${unitText(metric)}`;
  if (metric.kind === "keep") return `Keep it at ${goalText} or higher`;
  return `Goal ${goalText}${deadlineText ? ` by ${deadlineText}` : ""}`;
}

export function metricTileHtml(metric, log, dateKey) {
  const entries = metricEntries(log, metric.key);
  const progress = metricProgress(metric, entries, dateKey);
  let [badgeText, badgeClass] = BADGES[progress.status] || BADGES.going;
  if (metric.kind === "keep" && progress.status === "behind") [badgeText, badgeClass] = ["Below goal", "behind"];
  const value = progress.latest ? formatMetricValue(metric, progress.latest.value) : "\u2014";
  const deadlineText = metric.deadline ? formatShortDate(metric.deadline) : "";
  const updated = progress.latest ? `Updated ${formatShortDate(progress.latest.date)}` : metric.start !== undefined ? `Started at ${formatMetricValue(metric, metric.start)}` : "Log your first number";
  return `<li class="metric" style="--accent:${metric.accent}">
    <div class="metric-top"><b>${escapeHtml(metric.label)}</b><span class="metric-badge ${badgeClass}">${badgeText}</span></div>
    <div class="metric-value"><strong>${escapeHtml(value)}</strong><small>${escapeHtml(goalLine(metric, deadlineText))}</small></div>
    <div class="goals-bar" role="progressbar" aria-label="${escapeHtml(metric.label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}"><i style="width:${progress.percent}%"></i></div>
    <div class="metric-foot">${sparkline(entries, metric)}<small>${escapeHtml(updated)}</small></div>
    <form class="metric-form" data-metric-form="${escapeHtml(metric.key)}" novalidate>
      <input type="number" inputmode="decimal" step="any" min="0" max="100000" placeholder="New number" aria-label="New ${escapeHtml(metric.label.toLowerCase())}" />
      <button type="submit">Log</button>
    </form>
  </li>`;
}

// Sleep is read from the Sleep tab: no form, just the school night average.
export function sleepTileHtml(average, target) {
  const hours = average ? average.hours : null;
  const percent = hours === null ? 0 : Math.min(100, Math.round((hours / target.hours) * 100));
  const reached = hours !== null && hours >= target.hours;
  const badge = hours === null ? ["No nights yet", "empty"] : reached ? ["Goal reached", "reached"] : ["Below goal", "behind"];
  const note = average ? `Average of your last ${plural(average.nights, "school night")}, from the Sleep tab` : "Add a school night in the Sleep tab";
  return `<li class="metric" style="--accent:#6f8cff">
    <div class="metric-top"><b>Sleep on school nights</b><span class="metric-badge ${badge[1]}">${badge[0]}</span></div>
    <div class="metric-value"><strong>${hours === null ? "\u2014" : `${hours.toFixed(1)} h`}</strong><small>Goal ${target.hours} h by ${escapeHtml(formatShortDate(target.deadline))}</small></div>
    <div class="goals-bar" role="progressbar" aria-label="Sleep on school nights" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div>
    <div class="metric-foot"><small>${escapeHtml(note)}</small></div>
  </li>`;
}

// ---------------------------------------------------------------------------
// Sunday review

export function reviewSummaryHtml(log, weekStart, changes, todayKey) {
  const summary = weekSummary(log, weekStart);
  const lastDay = weekDays(weekStart)[6];
  const chips = summary.rows.map((row) => `<li class="review-chip ${row.met ? "met" : "missed"}"><span>${escapeHtml(row.habit.label)}</span><b>${row.count}/${row.habit.target}</b></li>`).join("");
  const moved = changes.length
    ? `<ul class="review-moves">${changes.map((change) => `<li><span>${escapeHtml(change.metric.label)}</span><b>${escapeHtml(formatMetricValue(change.metric, change.from))} to ${escapeHtml(formatMetricValue(change.metric, change.to))}</b></li>`).join("")}</ul>`
    : `<p class="review-note">No numbers logged this week.</p>`;
  const period = todayKey < lastDay ? "so far this week" : "this week";
  return `<div class="review-score"><strong>${summary.percent}%</strong><span>of your habits done ${period}<small>${escapeHtml(formatShortDate(weekStart))} to ${escapeHtml(formatShortDate(lastDay))}</small></span></div>
    <ul class="review-chips">${chips}</ul>
    <p class="review-subhead">Numbers that moved</p>${moved}`;
}

export function pastReviewsHtml(reviews, currentWeek) {
  const past = Object.keys(reviews)
    .filter((key) => key !== currentWeek)
    .sort()
    .reverse()
    .slice(0, 4);
  if (!past.length) return "";
  return `<p class="review-subhead">Earlier reviews</p><ul class="review-history">${past.map((key) => {
    const review = reviews[key] || {};
    const lines = [
      review.focus ? `<span><b>Focus:</b> ${escapeHtml(review.focus)}</span>` : "",
      review.slipped ? `<span><b>Slipped:</b> ${escapeHtml(review.slipped)}</span>` : "",
      review.wins ? `<span><b>Went well:</b> ${escapeHtml(review.wins)}</span>` : "",
    ].join("");
    return `<li><small>Week of ${escapeHtml(formatShortDate(key))}</small>${lines || "<span>No notes</span>"}</li>`;
  }).join("")}</ul>`;
}
