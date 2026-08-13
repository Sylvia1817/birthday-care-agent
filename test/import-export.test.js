"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { BirthdayCare, MemoryStore, friendsToCsv, parseFriendsCsv } = require("../src");

test("CSV import/export preserves portable friend fields and quoted notes", () => {
  const input = [{
    name: "Alice",
    calendar: "solar",
    month: 8,
    day: 20,
    leapMonth: false,
    timezone: "Asia/Shanghai",
    prepareDaysBefore: 7,
    followupDaysBefore: 4,
    pickupDaysBefore: 2,
    notes: 'books, tea, and "quiet" cafes',
  }];
  const csv = friendsToCsv(input);
  assert.match(csv, /"books, tea, and ""quiet"" cafes"/);
  assert.deepEqual(parseFriendsCsv(csv), input);

  const care = new BirthdayCare({ store: new MemoryStore() });
  care.importCsv(csv);
  assert.equal(care.exportCsv(), csv);
});

