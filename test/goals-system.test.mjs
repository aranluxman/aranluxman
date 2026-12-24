import assert from "node:assert/strict";
import test from "node:test";

import {
  addDays,
  currentFocus,
  dailyHabits,
  dayProgress,
  daysBetween,
  deadlineAlerts,
  deadlineStatus,
  DEADLINES,
  describeDaysLeft,
  formatMetricValue,
  habitStreak,
  habitWeekCount,
  HABITS,
  isSunday,
  listDeadlines,
  mergeNested,
  mergeReviews,
  METRICS,
  metricChangesInWeek,
  metricEntries,
  metricProgress,
  nextDeadline,
  perfectStreak,
  reviewDue,
  schoolNightAverage,
  setHabit,
  setMetric,
  sleepTarget,
  weekStartKey,
  weekSummary,
  weeklyHabits,
} from "../src/goals-system.mjs";

const metric = (key) => METRICS.find((item) => item.key === key);

test("date helpers do plain calendar math across months and years", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2027-03-01", -1), "2027-02-28");
  assert.equal(daysBetween("2027-01-01", "2027-02-28"), 58);
  assert.equal(daysBetween("2027-02-28", "2027-01-01"), -58);
  // Crossing the March clock change must not shift a day.
  assert.equal(daysBetween("2027-03-13", "2027-03-15"), 2);
});

test("weeks start on Monday and Sunday is the last day", () => {
  assert.equal(weekStartKey("2027-01-04"), "2027-01-04"); // Monday
  assert.equal(weekStartKey("2027-01-10"), "2027-01-04"); // Sunday
  assert.equal(weekStartKey("2027-01-03"), "2026-12-28"); // Sunday before
  assert.equal(isSunday("2027-01-03"), true);
  assert.equal(isSunday("2027-01-04"), false);
});

test("habits split into daily ones and weekly ones", () => {
  assert.ok(dailyHabits().length >= 3);
  assert.ok(weeklyHabits().length >= 3);
  assert.equal(dailyHabits().length + weeklyHabits().length, HABITS.length);
  const ids = HABITS.map((habit) => habit.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ["pushups", "plank", "pullups"]) assert.ok(ids.includes(id), `missing non negotiable ${id}`);
});

test("ticking and unticking a habit keeps an explicit false", () => {
  let log = setHabit({}, "2027-01-05", "pushups", true);
  assert.equal(log["2027-01-05"].pushups, true);
  log = setHabit(log, "2027-01-05", "pushups", false);
  assert.equal(log["2027-01-05"].pushups, false);
  assert.equal(setHabit({}, "2027-01-05", "plank", true)["2027-01-05"].pushups, undefined);
});

test("week count only covers Monday up to the day asked about", () => {
  let log = {};
  for (const day of ["2027-01-04", "2027-01-05", "2027-01-07", "2027-01-11"]) log = setHabit(log, day, "tamil", true);
  assert.equal(habitWeekCount(log, "tamil", "2027-01-07"), 3);
  assert.equal(habitWeekCount(log, "tamil", "2027-01-05"), 2);
  assert.equal(habitWeekCount(log, "tamil", "2027-01-11"), 1); // new week
});

test("a streak survives a day that is not over, but not a missed day", () => {
  let log = {};
  for (const day of ["2027-01-03", "2027-01-04", "2027-01-05"]) log = setHabit(log, day, "plank", true);
  assert.equal(habitStreak(log, "plank", "2027-01-05"), 3);
  assert.equal(habitStreak(log, "plank", "2027-01-06"), 3); // today not ticked yet
  assert.equal(habitStreak(log, "plank", "2027-01-07"), 0); // yesterday missed
  assert.equal(habitStreak({}, "plank", "2027-01-05"), 0);
});

test("a perfect day needs every daily habit, and the streak counts them", () => {
  let log = {};
  for (const day of ["2027-01-04", "2027-01-05"]) for (const habit of dailyHabits()) log = setHabit(log, day, habit.id, true);
  assert.deepEqual(dayProgress(log, "2027-01-05"), { done: dailyHabits().length, total: dailyHabits().length, percent: 100 });
  assert.equal(perfectStreak(log, "2027-01-05"), 2);
  log = setHabit(log, "2027-01-05", "read", false);
  assert.equal(perfectStreak(log, "2027-01-05"), 1);
  assert.equal(dayProgress(log, "2027-01-05").done, dailyHabits().length - 1);
  assert.equal(dayProgress({}, "2027-01-05").percent, 0);
});

test("metrics are the numbers in the 2027 goals", () => {
  const keys = METRICS.map((item) => item.key);
  assert.deepEqual(keys, ["pushups", "plank", "income", "french", "average", "books"]);
  assert.equal(metric("pushups").goal, 50);
  assert.equal(metric("plank").goal, 8);
  assert.equal(metric("income").goal, 100);
  assert.equal(metric("french").start, 88);
  assert.equal(metric("books").goal, 10);
});

test("logging a number keeps one value a day and reads back in date order", () => {
  let log = setMetric({}, "pushups", "2027-01-10", 49);
  log = setMetric(log, "pushups", "2027-01-03", 47);
  log = setMetric(log, "pushups", "2027-01-10", 48); // same day, newer value
  assert.deepEqual(metricEntries(log, "pushups"), [
    { date: "2027-01-03", value: 47 },
    { date: "2027-01-10", value: 48 },
  ]);
  assert.deepEqual(metricEntries({}, "pushups"), []);
  assert.deepEqual(metricEntries({ pushups: { "not a date": 3, "2027-01-01": "x" } }, "pushups"), []);
});

test("progress runs from the starting number to the goal", () => {
  const pushups = metric("pushups");
  const result = metricProgress(pushups, [{ date: "2027-01-20", value: 48.5 }], "2027-01-20");
  assert.equal(result.percent, 50);
  assert.equal(metricProgress(pushups, [{ date: "2027-01-20", value: 50 }], "2027-01-20").status, "reached");
  assert.equal(metricProgress(pushups, [{ date: "2027-01-20", value: 52 }], "2027-01-20").percent, 100);
  assert.equal(metricProgress(pushups, [], "2027-01-20").status, "empty");
  // Below the starting number never shows a negative bar.
  assert.equal(metricProgress(pushups, [{ date: "2027-01-20", value: 40 }], "2027-01-20").percent, 0);
});

test("pace compares today with a straight line to the deadline", () => {
  const pushups = metric("pushups");
  // Halfway through the window (about 29 days) the line sits near 48.5.
  const mid = "2027-01-30";
  assert.equal(metricProgress(pushups, [{ date: mid, value: 49 }], mid).status, "on-pace");
  assert.equal(metricProgress(pushups, [{ date: mid, value: 47 }], mid).status, "behind");
  // Before 2027 begins the line is flat at the starting number.
  assert.equal(metricProgress(pushups, [{ date: "2026-12-30", value: 47 }], "2026-12-30").status, "on-pace");
  // Income starts at $0, so $20 in March of a June goal is on the pace line.
  const income = metric("income");
  assert.equal(metricProgress(income, [{ date: "2027-04-01", value: 60 }], "2027-04-01").status, "on-pace");
  assert.equal(metricProgress(income, [{ date: "2027-05-30", value: 20 }], "2027-05-30").status, "behind");
});

test("goals with no deadline just say they are going, and the average is a keep goal", () => {
  const french = metric("french");
  assert.equal(metricProgress(french, [{ date: "2027-03-01", value: 89 }], "2027-03-01").status, "going");
  assert.equal(metricProgress(french, [{ date: "2027-03-01", value: 90 }], "2027-03-01").status, "reached");
  const average = metric("average");
  assert.equal(metricProgress(average, [{ date: "2027-03-01", value: 91 }], "2027-03-01").status, "reached");
  assert.equal(metricProgress(average, [{ date: "2027-03-01", value: 88 }], "2027-03-01").status, "behind");
});

test("numbers show with their own decimals and prefix", () => {
  assert.equal(formatMetricValue(metric("plank"), 7.5), "7.5");
  assert.equal(formatMetricValue(metric("pushups"), 48), "48");
  assert.equal(formatMetricValue(metric("income"), 100), "$100");
  assert.equal(formatMetricValue(metric("income"), null), "\u2014");
});

test("sleep target steps up from 8 to 8.5 hours after March", () => {
  assert.deepEqual(sleepTarget("2027-01-15"), { hours: 8, deadline: "2027-03-31" });
  assert.deepEqual(sleepTarget("2027-03-31"), { hours: 8, deadline: "2027-03-31" });
  assert.deepEqual(sleepTarget("2027-04-01"), { hours: 8.5, deadline: "2027-06-30" });
});

test("school night average uses nights ending Monday to Friday", () => {
  const entry = (sleep_date, minutes) => ({ sleep_date, minutes });
  const entries = [
    entry("2027-01-04", 480), // Monday wake up: school night
    entry("2027-01-05", 540), // Tuesday
    entry("2027-01-09", 720), // Saturday wake up: not a school night
    entry("2027-01-10", 720), // Sunday wake up: not a school night
  ];
  assert.deepEqual(schoolNightAverage(entries), { hours: 8.5, nights: 2 });
  assert.equal(schoolNightAverage([entry("2027-01-09", 600)]), null);
  assert.equal(schoolNightAverage([]), null);
  // Only the latest `count` nights are used.
  assert.equal(schoolNightAverage(entries, 1).hours, 9);
});

test("deadline status steps from overdue to later", () => {
  assert.equal(deadlineStatus(-1), "overdue");
  assert.equal(deadlineStatus(0), "today");
  assert.equal(deadlineStatus(7), "urgent");
  assert.equal(deadlineStatus(8), "soon");
  assert.equal(deadlineStatus(30), "soon");
  assert.equal(deadlineStatus(31), "later");
  assert.equal(deadlineStatus(null), "undated");
  assert.equal(describeDaysLeft(0), "Today");
  assert.equal(describeDaysLeft(1), "Tomorrow");
  assert.equal(describeDaysLeft(12), "12 days");
  assert.equal(describeDaysLeft(-3), "3 days late");
  assert.equal(describeDaysLeft(null), "No date yet");
});

test("every built in deadline is dated in 2027 or waiting for a date", () => {
  const ids = DEADLINES.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const item of DEADLINES) {
    if (item.date !== null) assert.match(item.date, /^2027-\d{2}-\d{2}$/, item.id);
    assert.ok(item.label.length > 5);
  }
  assert.ok(DEADLINES.some((item) => item.date === null), "tryouts wait for a date");
});

test("the deadline list is nearest first with done and undated at the end", () => {
  const list = listDeadlines({ done: { pushups: true } }, "2027-02-20");
  const dated = list.filter((item) => !item.done && item.date);
  assert.deepEqual(dated.map((item) => item.date), [...dated.map((item) => item.date)].sort());
  assert.equal(list.at(-1).done, true);
  assert.equal(list.find((item) => item.id === "pushups").status, "done");
  const undatedIndex = list.findIndex((item) => item.id === "tryouts");
  const lastDatedIndex = list.findLastIndex((item) => !item.done && item.date);
  assert.ok(undatedIndex > lastDatedIndex);
  assert.equal(list.find((item) => item.id === "plank").daysLeft, 8);
});

test("typing a date in for tryouts makes it a real deadline, and custom ones join the list", () => {
  const list = listDeadlines(
    { dates: { tryouts: "2027-02-25" }, custom: { c1: { label: "Dentist", date: "2027-02-22" }, c2: null, c3: { label: "  ", date: "2027-02-23" } } },
    "2027-02-20",
  );
  assert.equal(list.find((item) => item.id === "tryouts").daysLeft, 5);
  assert.equal(list.find((item) => item.id === "tryouts").status, "urgent");
  assert.equal(list.find((item) => item.id === "c1").custom, true);
  assert.equal(list.some((item) => item.id === "c2" || item.id === "c3"), false);
  // A bad date typed in is ignored.
  assert.equal(listDeadlines({ dates: { tryouts: "soon" } }, "2027-02-20").find((item) => item.id === "tryouts").date, null);
});

test("alerts are what is overdue or due within a month, and done items never alert", () => {
  const list = listDeadlines({ done: { pushups: true } }, "2027-02-20");
  const alerts = deadlineAlerts(list, 10);
  assert.ok(alerts.every((item) => ["overdue", "today", "urgent", "soon"].includes(item.status)));
  assert.equal(alerts.some((item) => item.id === "pushups"), false);
  assert.ok(alerts.some((item) => item.id === "plank"));
  assert.equal(deadlineAlerts(list, 1).length, 1);
  assert.deepEqual(deadlineAlerts(listDeadlines({}, "2026-12-24")), []); // nothing within 30 days yet
  assert.equal(nextDeadline(listDeadlines({}, "2026-12-24")).id, "pushups");
});

test("week summary counts each habit against its own target", () => {
  let log = {};
  for (const day of ["2027-01-04", "2027-01-05", "2027-01-06"]) log = setHabit(log, day, "pushups", true);
  for (const day of ["2027-01-04", "2027-01-06", "2027-01-08"]) log = setHabit(log, day, "tamil", true);
  const summary = weekSummary(log, "2027-01-04");
  const row = (id) => summary.rows.find((item) => item.habit.id === id);
  assert.equal(row("pushups").count, 3);
  assert.equal(row("pushups").met, false);
  assert.equal(row("tamil").met, true);
  assert.ok(summary.missed.every((item) => !item.met));
  assert.ok(summary.percent > 0 && summary.percent < 100);
  assert.equal(weekSummary({}, "2027-01-04").percent, 0);
  // A habit done more often than its target does not push the score past 100.
  let heavy = {};
  for (let index = 0; index < 7; index += 1) for (const habit of HABITS) heavy = setHabit(heavy, addDays("2027-01-04", index), habit.id, true);
  assert.equal(weekSummary(heavy, "2027-01-04").percent, 100);
});

test("the review asks on Sunday until the week has one, and the focus shows from Monday", () => {
  assert.equal(reviewDue("2027-01-10", {}), true);
  assert.equal(reviewDue("2027-01-10", { "2027-01-04": { focus: "Plank" } }), false);
  assert.equal(reviewDue("2027-01-09", {}), false); // Saturday
  const reviews = { "2027-01-04": { focus: "  Push-ups every day ", savedAt: 1 }, "2027-01-11": { focus: "", savedAt: 2 } };
  assert.equal(currentFocus(reviews, "2027-01-10"), ""); // same week as the first review: not set yet
  assert.equal(currentFocus(reviews, "2027-01-11"), "Push-ups every day");
  assert.equal(currentFocus(reviews, "2027-01-20"), "Push-ups every day"); // blank week is skipped
  assert.equal(currentFocus({}, "2027-01-20"), "");
});

test("numbers logged during a week show where they moved from and to", () => {
  let log = setMetric({}, "pushups", "2027-01-02", 47);
  log = setMetric(log, "pushups", "2027-01-06", 48);
  log = setMetric(log, "pushups", "2027-01-09", 49);
  log = setMetric(log, "plank", "2027-01-05", 7.5);
  const changes = metricChangesInWeek(log, "2027-01-04");
  const pushups = changes.find((item) => item.metric.key === "pushups");
  assert.deepEqual([pushups.from, pushups.to], [47, 49]);
  const plank = changes.find((item) => item.metric.key === "plank");
  assert.deepEqual([plank.from, plank.to], [7.5, 7.5]); // first number logged
  assert.equal(changes.some((item) => item.metric.key === "income"), false);
});

test("merging devices keeps both sides, and the local device wins a tie", () => {
  const incoming = { "2027-01-04": { pushups: true, plank: true }, "2027-01-05": { pushups: true } };
  const local = { "2027-01-04": { plank: false }, "2027-01-06": { read: true } };
  const merged = mergeNested(incoming, local);
  assert.deepEqual(merged["2027-01-04"], { pushups: true, plank: false });
  assert.deepEqual(merged["2027-01-05"], { pushups: true });
  assert.deepEqual(merged["2027-01-06"], { read: true });
  // A deleted custom deadline stays deleted.
  assert.equal(mergeNested({ c1: { label: "x", date: "2027-02-01" } }, { c1: null }).c1, null);
  assert.deepEqual(mergeNested(undefined, undefined), {});
});

test("merging reviews keeps the newest save for each week", () => {
  const merged = mergeReviews(
    { a: { wins: "old", savedAt: 1 }, b: { wins: "cloud only", savedAt: 5 } },
    { a: { wins: "new", savedAt: 2 }, c: { wins: "local only", savedAt: 1 } },
  );
  assert.equal(merged.a.wins, "new");
  assert.equal(merged.b.wins, "cloud only");
  assert.equal(merged.c.wins, "local only");
  assert.equal(mergeReviews({ a: { wins: "cloud", savedAt: 9 } }, { a: { wins: "stale", savedAt: 3 } }).a.wins, "cloud");
});
