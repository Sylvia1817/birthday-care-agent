"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { BirthdayCare, MemoryStore } = require("../src");

const at = (date, time = "09:00:00") => new Date(`${date}T${time}+08:00`);

function setup() {
  const care = new BirthdayCare({ store: new MemoryStore() });
  care.upsertFriend({ id: "alice", name: "Alice", calendar: "solar", month: 8, day: 20 });
  return care;
}

test("friend CRUD is stable and address fields are rejected", () => {
  const care = setup();
  assert.equal(care.listFriends()[0].name, "Alice");
  care.upsertFriend({ name: "Alice", calendar: "solar", month: 8, day: 21, notes: "likes books" });
  assert.equal(care.listFriends()[0].day, 21);
  assert.throws(() => care.upsertFriend({ name: "Bob", calendar: "solar", month: 1, day: 1, deliveryAddress: "private" }), /never stores delivery addresses/);
  assert.equal(care.removeFriend("Alice").id, "alice");
  assert.deepEqual(care.listFriends(), []);
});

test("upcoming birthdays sort by resolved solar date across year rollover", () => {
  const care = setup();
  care.upsertFriend({ id: "bob", name: "Bob", calendar: "lunar", month: 12, day: 1 });
  const upcoming = care.getUpcoming({ now: at("2025-12-31") });
  assert.deepEqual(upcoming.map((item) => [item.name, item.nextSolarDate]), [
    ["Bob", "2026-01-19"],
    ["Alice", "2026-08-20"],
  ]);
});

test("T-7, T-4, T-2, birthday morning and evening select structured stages", () => {
  const cases = [
    ["2026-08-13", "09:00:00", null, "birthday.prepare"],
    ["2026-08-16", "09:00:00", null, "birthday.followup"],
    ["2026-08-18", "09:00:00", "giftOrdered", "birthday.pickup"],
    ["2026-08-20", "09:00:00", null, "birthday.birthday"],
    ["2026-08-20", "19:00:00", null, "birthday.birthday-evening"],
  ];
  for (const [date, time, state, expected] of cases) {
    const care = setup();
    if (state) care.markCareState("Alice", state, { year: 2026, at: at(date, time) });
    const actions = care.getDueActions(at(date, time));
    assert.equal(actions.length, 1, `${date} ${time}`);
    assert.equal(actions[0].type, expected);
    assert.equal(actions[0].friendName, "Alice");
  }
});

test("completed care suppresses nags and delivered stages do not repeat", () => {
  const care = setup();
  const prepare = care.getDueActions(at("2026-08-13"))[0];
  care.markActionDelivered(prepare.id, { at: at("2026-08-13") });
  care.markCareState("Alice", "gift-ordered", { year: 2026, at: at("2026-08-14") });
  assert.deepEqual(care.getDueActions(at("2026-08-16")), []);
  care.markCareState("Alice", "pickup-reminded", { year: 2026, at: at("2026-08-18") });
  assert.deepEqual(care.getDueActions(at("2026-08-18")), []);
  care.markCareState("Alice", "birthday-wished", { year: 2026, at: at("2026-08-20") });
  assert.deepEqual(care.getDueActions(at("2026-08-20", "19:00:00")), []);
});

test("offline catch-up emits only the most useful current action", () => {
  const careWithoutGift = setup();
  assert.deepEqual(careWithoutGift.getDueActions(at("2026-08-19")).map((item) => item.type), ["birthday.followup"]);

  const careWithGift = setup();
  careWithGift.markCareState("Alice", "giftOrdered", { year: 2026, at: at("2026-08-17") });
  assert.deepEqual(careWithGift.getDueActions(at("2026-08-19")).map((item) => item.type), ["birthday.pickup"]);
});

test("annual cycles reset independently", () => {
  const care = setup();
  const first = care.getDueActions(at("2026-08-13"))[0];
  care.markActionDelivered(first.id);
  care.markCareState("Alice", "giftOrdered", { year: 2026, at: at("2026-08-14") });
  const next = care.getDueActions(at("2027-08-13"))[0];
  assert.equal(next.id, "birthday:alice:2027:prepare");
  assert.equal(next.state.giftOrdered, false);
});

test("January birthdays can trigger preparation in the previous solar year", () => {
  const care = new BirthdayCare({ store: new MemoryStore() });
  care.upsertFriend({ id: "charlie", name: "Charlie", calendar: "solar", month: 1, day: 2 });
  const action = care.getDueActions(at("2025-12-26"))[0];
  assert.equal(action.id, "birthday:charlie:2026:prepare");
  assert.equal(action.daysUntil, 7);
});

