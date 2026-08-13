"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { resolveLunarBirthday } = require("../src/calendar/lunar");
const { resolveSolarBirthday } = require("../src/calendar/solar");

test("solar dates recur and Feb 29 follows the centralized Feb 28 policy", () => {
  const friend = { month: 2, day: 29 };
  assert.equal(resolveSolarBirthday(friend, 2024), "2024-02-29");
  assert.equal(resolveSolarBirthday(friend, 2025), "2025-02-28");
  assert.equal(resolveSolarBirthday({ month: 8, day: 20 }, 2027), "2027-08-20");
});

test("lunar conversion covers normal, cross-year, leap-month, and small-month dates", () => {
  assert.equal(resolveLunarBirthday({ month: 1, day: 1, leapMonth: false }, 2026), "2026-02-17");
  assert.equal(resolveLunarBirthday({ month: 12, day: 1, leapMonth: false }, 2026), "2026-01-19");
  assert.equal(resolveLunarBirthday({ month: 6, day: 1, leapMonth: true }, 2025), "2025-07-25");
  assert.equal(resolveLunarBirthday({ month: 6, day: 1, leapMonth: true }, 2026), null);
  assert.equal(resolveLunarBirthday({ month: 2, day: 30, leapMonth: false }, 2025), "2025-03-28");
});

