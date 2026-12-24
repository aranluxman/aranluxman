// The system behind the 2027 goals: a daily checklist, progress numbers,
// deadline alerts and a Sunday review. Everything here is pure (no DOM, no
// storage) so it can be tested, and so the same rules drive Home and the
// 2027 Goals tab.
//
// Dates are "YYYY-MM-DD" strings in local time, the same keys the rest of the
// app uses. Weeks start on Monday, so Sunday is the last day of the week and
// the natural day for the review.

// ---------------------------------------------------------------------------
// Dates

const DAY_MS = 86400000;

function parts(dateKey) {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  return { year, month, day };
}

function toUtc(dateKey) {
  const { year, month, day } = parts(dateKey);
  return Date.UTC(year, month - 1, day);
}

function fromUtc(ms) {
  const date = new Date(ms);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const isDateKey = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || "")) && !Number.isNaN(toUtc(value));

export const addDays = (dateKey, days) => fromUtc(toUtc(dateKey) + days * DAY_MS);

// Whole days from `from` to `to` (negative when `to` is earlier).
export const daysBetween = (from, to) => Math.round((toUtc(to) - toUtc(from)) / DAY_MS);

// 0 = Sunday ... 6 = Saturday, like Date#getDay.
export const weekdayOf = (dateKey) => new Date(toUtc(dateKey)).getUTCDay();

export const isSunday = (dateKey) => weekdayOf(dateKey) === 0;

// The Monday that starts the week containing `dateKey`.
export function weekStartKey(dateKey) {
  const back = (weekdayOf(dateKey) + 6) % 7;
  return addDays(dateKey, -back);
}

export const weekDays = (weekStart) => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

export function formatShortDate(dateKey) {
  const { year, month, day } = parts(dateKey);
  return new Date(year, month - 1, day).toLocaleDateString("en", { month: "short", day: "numeric" });
}

// ---------------------------------------------------------------------------
// Daily checklist

// `target` is how many days a week the habit is meant to happen. Seven means
// every day, and those are the ones the daily bar counts. The weekly ones
// (business lunch block, mirror practice, Duke of Ed log, job hunt) show
// "2/5 this week" instead. These are the systems Aran chose on 2026-12-24.
export const HABITS = [
  { id: "pushups", label: "30 push-ups", target: 7 },
  { id: "plank", label: "5 minute plank", target: 7 },
  { id: "pullups", label: "Pull-ups", target: 7 },
  { id: "bed", label: "Phone downstairs by 9:45pm, lights out 10:10pm", target: 7 },
  { id: "french", label: "French, 10 minutes", target: 7 },
  { id: "tamil", label: "Tamil, 10 minutes", target: 7 },
  { id: "read", label: "Read 10 minutes", target: 7 },
  { id: "lunch", label: "Lunch: 30 minutes on one client task", target: 5 },
  { id: "mirror", label: "Mirror practice, frameworks and storytelling", target: 2 },
  { id: "duke", label: "Log Duke of Ed Silver hours", target: 1 },
  { id: "hiring", label: "Look for a place that might be hiring", target: 1 },
];

export const dailyHabits = (habits = HABITS) => habits.filter((habit) => habit.target >= 7);
export const weeklyHabits = (habits = HABITS) => habits.filter((habit) => habit.target < 7);

// The log keeps an explicit false for an unticked box, so that unticking on
// one device still wins when another device syncs an older "true".
export const isHabitDone = (log, dateKey, habitId) => log?.[dateKey]?.[habitId] === true;

export function setHabit(log, dateKey, habitId, done) {
  return { ...log, [dateKey]: { ...(log?.[dateKey] || {}), [habitId]: Boolean(done) } };
}

// How many days this week (Monday to `dateKey`) the habit was done.
export function habitWeekCount(log, habitId, dateKey) {
  const start = weekStartKey(dateKey);
  const days = daysBetween(start, dateKey) + 1;
  let count = 0;
  for (let index = 0; index < days; index += 1) {
    if (isHabitDone(log, addDays(start, index), habitId)) count += 1;
  }
  return count;
}

// Days in a row up to `dateKey`. Today not being ticked yet does not break the
// streak (the day is not over), but a missed yesterday does.
export function habitStreak(log, habitId, dateKey) {
  let cursor = isHabitDone(log, dateKey, habitId) ? dateKey : addDays(dateKey, -1);
  let streak = 0;
  while (isHabitDone(log, cursor, habitId)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

const allDailyDone = (log, dateKey, habits) => {
  const daily = dailyHabits(habits);
  return daily.length > 0 && daily.every((habit) => isHabitDone(log, dateKey, habit.id));
};

// Days in a row where every daily habit was ticked.
export function perfectStreak(log, dateKey, habits = HABITS) {
  let cursor = allDailyDone(log, dateKey, habits) ? dateKey : addDays(dateKey, -1);
  let streak = 0;
  while (allDailyDone(log, cursor, habits)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function dayProgress(log, dateKey, habits = HABITS) {
  const daily = dailyHabits(habits);
  const done = daily.filter((habit) => isHabitDone(log, dateKey, habit.id)).length;
  return { done, total: daily.length, percent: daily.length ? Math.round((done / daily.length) * 100) : 0 };
}

// ---------------------------------------------------------------------------
// Progress numbers

// `start` is where the number stood when the goals were written (all three come
// from Aran's own notes). `kind: "keep"` means stay at or above the goal.
// Pace runs in a straight line from PACE_START to the deadline.
export const PACE_START = "2027-01-01";

export const METRICS = [
  { key: "pushups", label: "Push-ups in a row", unit: "reps", goal: 50, start: 47, deadline: "2027-02-28", decimals: 0, accent: "#ff9738" },
  { key: "plank", label: "Plank hold", unit: "min", goal: 8, start: 7.5, deadline: "2027-02-28", decimals: 1, accent: "#27c78a" },
  { key: "income", label: "Recurring client income", unit: "$ a month", prefix: "$", goal: 100, start: 0, deadline: "2027-06-30", decimals: 0, accent: "#3e9cff" },
  { key: "french", label: "French mark", unit: "%", goal: 90, start: 88, decimals: 0, accent: "#9171ef" },
  { key: "average", label: "School average", unit: "%", goal: 90, kind: "keep", decimals: 0, accent: "#9171ef" },
  { key: "books", label: "Personal growth books", unit: "books", goal: 10, start: 0, deadline: "2027-12-31", decimals: 0, accent: "#ff9738" },
];

// Sleep comes from the Sleep tab, so it is never typed in twice.
export function sleepTarget(dateKey) {
  return dateKey <= "2027-03-31"
    ? { hours: 8, deadline: "2027-03-31" }
    : { hours: 8.5, deadline: "2027-06-30" };
}

// Average of the most recent `count` school nights. Sleep is filed under the
// wake up date, so a school night is one that ends on a Monday to Friday.
export function schoolNightAverage(entries = [], count = 14) {
  const nights = entries
    .filter((entry) => isDateKey(entry.sleep_date) && Number(entry.minutes) > 0)
    .filter((entry) => {
      const day = weekdayOf(entry.sleep_date);
      return day >= 1 && day <= 5;
    })
    .sort((a, b) => String(b.sleep_date).localeCompare(String(a.sleep_date)))
    .slice(0, count);
  if (!nights.length) return null;
  const minutes = nights.reduce((sum, entry) => sum + Number(entry.minutes), 0) / nights.length;
  return { hours: Math.round((minutes / 60) * 100) / 100, nights: nights.length };
}

export function metricEntries(metricLog, key) {
  const raw = metricLog?.[key] || {};
  return Object.keys(raw)
    .filter((date) => isDateKey(date) && Number.isFinite(Number(raw[date])))
    .sort()
    .map((date) => ({ date, value: Number(raw[date]) }));
}

export function setMetric(metricLog, key, dateKey, value) {
  return { ...metricLog, [key]: { ...(metricLog?.[key] || {}), [dateKey]: Number(value) } };
}

const clamp01 = (value) => Math.min(1, Math.max(0, value));

// Where a number stands: latest value, how far it is from the goal, and for
// goals with a deadline whether it is on pace.
export function metricProgress(metric, entries, dateKey) {
  const latest = entries.at(-1) ?? null;
  const start = metric.start ?? 0;
  if (!latest) return { latest: null, percent: 0, status: "empty", reached: false, expected: null };

  const reached = latest.value >= metric.goal;
  if (metric.kind === "keep") {
    return { latest, percent: reached ? 100 : Math.round(clamp01(latest.value / metric.goal) * 100), status: reached ? "reached" : "behind", reached, expected: metric.goal };
  }

  const span = metric.goal - start;
  const percent = span > 0 ? Math.round(clamp01((latest.value - start) / span) * 100) : reached ? 100 : 0;
  if (reached) return { latest, percent: 100, status: "reached", reached, expected: metric.goal };
  if (!metric.deadline) return { latest, percent, status: "going", reached, expected: null };

  const total = daysBetween(PACE_START, metric.deadline);
  const elapsed = Math.min(Math.max(daysBetween(PACE_START, dateKey), 0), total);
  const expected = total > 0 ? start + span * (elapsed / total) : metric.goal;
  // A small cushion so a rounding wobble does not flip the label.
  const onPace = latest.value >= expected - span * 0.05;
  return { latest, percent, status: onPace ? "on-pace" : "behind", reached, expected };
}

// Numbers logged during one week, as "from -> to", for the Sunday review.
export function metricChangesInWeek(metricLog, weekStart, metrics = METRICS) {
  const weekEnd = addDays(weekStart, 6);
  const changes = [];
  for (const metric of metrics) {
    const entries = metricEntries(metricLog, metric.key);
    const inWeek = entries.filter((entry) => entry.date >= weekStart && entry.date <= weekEnd);
    if (!inWeek.length) continue;
    const before = entries.filter((entry) => entry.date < weekStart).at(-1);
    changes.push({ metric, from: before ? before.value : inWeek[0].value, to: inWeek.at(-1).value });
  }
  return changes;
}

export function formatMetricValue(metric, value) {
  if (value === null || value === undefined) return "\u2014";
  const text = Number(value).toFixed(metric.decimals ?? 0);
  return `${metric.prefix || ""}${text}`;
}

// ---------------------------------------------------------------------------
// Deadlines

// `date: null` means the date is not known yet (basketball tryouts), so it
// waits for Aran to type it in. `approx` marks a month-level date.
export const DEADLINES = [
  { id: "pushups", label: "50 push-ups in a row", date: "2027-02-28" },
  { id: "plank", label: "Hold an 8 minute plank", date: "2027-02-28" },
  { id: "tryouts", label: "Basketball tryouts", date: null },
  { id: "sleep8", label: "Average 8 hours of sleep on school nights", date: "2027-03-31" },
  { id: "apply", label: "Start applying for a part time job", date: "2027-04-01" },
  { id: "ofsaa", label: "OFSAA track and field (early June, check the dates)", date: "2027-06-01", approx: true },
  { id: "income", label: "$100 a month in recurring client income", date: "2027-06-30" },
  { id: "duke", label: "Finish Duke of Edinburgh Silver", date: null },
  { id: "sleep85", label: "Average 8.5 hours of sleep on school nights", date: "2027-06-30" },
  { id: "job", label: "Have a part time job", date: "2027-07-01" },
  { id: "deca", label: "Join DECA for the new season (September)", date: "2027-09-01", approx: true },
  { id: "tamil", label: "Hold a 5 minute conversation in Tamil", date: "2027-12-31" },
  { id: "books", label: "Read 10 personal growth books", date: "2027-12-31" },
  { id: "present", label: "Give good presentations", date: "2027-12-31" },
];

export function deadlineStatus(daysLeft) {
  if (daysLeft === null) return "undated";
  if (daysLeft < 0) return "overdue";
  if (daysLeft === 0) return "today";
  if (daysLeft <= 7) return "urgent";
  if (daysLeft <= 30) return "soon";
  return "later";
}

export function describeDaysLeft(daysLeft) {
  if (daysLeft === null) return "No date yet";
  if (daysLeft < 0) return `${-daysLeft} day${daysLeft === -1 ? "" : "s"} late`;
  if (daysLeft === 0) return "Today";
  if (daysLeft === 1) return "Tomorrow";
  if (daysLeft <= 60) return `${daysLeft} days`;
  return `${Math.round(daysLeft / 30.4)} months`;
}

// Built in and custom deadlines in one list, nearest first, undated last.
// `dates` holds dates typed in for the built in ones, `done` the ticked ones,
// and `custom` is { id: { label, date } } with null for a deleted one.
export function listDeadlines({ dates = {}, done = {}, custom = {} } = {}, dateKey) {
  const builtIn = DEADLINES.map((item) => ({ ...item, date: isDateKey(dates[item.id]) ? dates[item.id] : item.date, custom: false }));
  const extra = Object.entries(custom)
    .filter(([, value]) => value && isDateKey(value.date) && String(value.label || "").trim())
    .map(([id, value]) => ({ id, label: String(value.label).trim(), date: value.date, custom: true }));
  return [...builtIn, ...extra]
    .map((item) => {
      const daysLeft = item.date ? daysBetween(dateKey, item.date) : null;
      const isDone = done[item.id] === true;
      return { ...item, daysLeft, done: isDone, status: isDone ? "done" : deadlineStatus(daysLeft) };
    })
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if ((a.date === null) !== (b.date === null)) return a.date === null ? 1 : -1;
      return String(a.date).localeCompare(String(b.date)) || a.label.localeCompare(b.label);
    });
}

// What Home warns about: overdue, today, this week and this month.
export function deadlineAlerts(list, limit = 3) {
  return list.filter((item) => ["overdue", "today", "urgent", "soon"].includes(item.status)).slice(0, limit);
}

export const nextDeadline = (list) => list.find((item) => !item.done && item.date) || null;

// ---------------------------------------------------------------------------
// Sunday review

// One saved review per week, keyed by that week's Monday.
export function weekSummary(log, weekStart, habits = HABITS) {
  const rows = habits.map((habit) => {
    const count = weekDays(weekStart).filter((day) => isHabitDone(log, day, habit.id)).length;
    return { habit, count, met: count >= habit.target };
  });
  const possible = rows.reduce((sum, row) => sum + row.habit.target, 0);
  const earned = rows.reduce((sum, row) => sum + Math.min(row.count, row.habit.target), 0);
  return { rows, percent: possible ? Math.round((earned / possible) * 100) : 0, missed: rows.filter((row) => !row.met) };
}

export const reviewDue = (dateKey, reviews = {}) => isSunday(dateKey) && !reviews[weekStartKey(dateKey)];

// The focus picked at the last review, shown from the Monday after it.
export function currentFocus(reviews = {}, dateKey) {
  const thisWeek = weekStartKey(dateKey);
  const week = Object.keys(reviews)
    .filter((key) => key < thisWeek && String(reviews[key]?.focus || "").trim())
    .sort()
    .at(-1);
  return week ? String(reviews[week].focus).trim() : "";
}

// ---------------------------------------------------------------------------
// Syncing between devices

// One level deep: { date: { habit: bool } } and { metric: { date: value } }.
// The device holding the data wins ties, and nothing is dropped.
export function mergeNested(incoming, local) {
  const cloud = incoming && typeof incoming === "object" ? incoming : {};
  const here = local && typeof local === "object" ? local : {};
  const merged = { ...cloud };
  for (const key of Object.keys(here)) {
    merged[key] = here[key] && typeof here[key] === "object" ? { ...(cloud[key] || {}), ...here[key] } : here[key];
  }
  return merged;
}

// Reviews are whole notes, so the most recently saved copy of a week wins.
export function mergeReviews(incoming, local) {
  const merged = { ...(incoming && typeof incoming === "object" ? incoming : {}) };
  const here = local && typeof local === "object" ? local : {};
  for (const key of Object.keys(here)) {
    if (!merged[key] || (Number(here[key]?.savedAt) || 0) >= (Number(merged[key]?.savedAt) || 0)) merged[key] = here[key];
  }
  return merged;
}
