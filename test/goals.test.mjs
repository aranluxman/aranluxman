import assert from "node:assert/strict";
import test from "node:test";

import { allGoals2027, goalGroups2027, goalStepForDate, GOALS_YEAR } from "../src/goals-2027.mjs";

test("the 2027 goals list has all 16 goals in 5 groups, each with actions", () => {
  assert.equal(GOALS_YEAR, 2027);
  assert.equal(goalGroups2027.length, 5);
  assert.equal(allGoals2027.length, 16);
  const ids = allGoals2027.map((goal) => goal.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const goal of allGoals2027) {
    assert.ok(goal.id.startsWith("2027-"), `id not namespaced by year: ${goal.id}`);
    assert.ok(goal.actions.length >= 3, `too few actions: ${goal.text}`);
    for (const action of goal.actions) assert.ok(action.length > 20, `action too short: ${action}`);
  }
});

test("Home shows one goal per day, in order, looping through all 16", () => {
  assert.equal(goalStepForDate("2027-01-01").goal.id, allGoals2027[0].id);
  assert.equal(goalStepForDate("2027-01-02").goal.id, allGoals2027[1].id);
  assert.equal(goalStepForDate("2027-01-17").goal.id, allGoals2027[0].id);
  // Dates before 2027 still land on a real goal.
  const step = goalStepForDate("2026-12-20");
  assert.ok(step.goal && step.action);
  assert.ok(step.position >= 1 && step.position <= 16);
});

test("when the rotation comes back to a goal, it shows the goal's next action", () => {
  const first = goalStepForDate("2027-01-01");
  const second = goalStepForDate("2027-01-17");
  assert.equal(first.action, first.goal.actions[0]);
  assert.equal(second.action, first.goal.actions[1]);
});

test("every day of the year has a goal and an action", () => {
  for (let day = 1; day <= 365; day += 1) {
    const date = new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10);
    const step = goalStepForDate(date);
    assert.ok(step.goal?.text && step.action, `nothing for ${date}`);
  }
});
