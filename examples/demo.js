"use strict";

const { BirthdayCare, MemoryStore } = require("../src");

const care = new BirthdayCare({ store: new MemoryStore() });
const at = (date) => new Date(`${date}T09:00:00+08:00`);

care.upsertFriend({ id: "alice", name: "Alice", calendar: "solar", month: 8, day: 20 });
care.upsertFriend({ id: "bob", name: "Bob", calendar: "lunar", month: 1, day: 1 });

console.log("1) Added one solar and one lunar birthday:");
console.table(care.listFriends().map(({ name, calendar, month, day }) => ({ name, calendar, month, day })));

console.log("2) Upcoming birthdays:");
console.table(care.getUpcoming({ now: at("2026-08-01") }).map(({ name, nextSolarDate }) => ({ name, nextSolarDate })));

console.log("3) T-7 action:");
const prepare = care.getDueActions(at("2026-08-13"));
console.log(prepare[0]);
care.markActionDelivered(prepare[0].id, { at: at("2026-08-13") });

console.log("4) Gift ordered; T-4 follow-up is suppressed:");
care.markCareState("Alice", "gift-ordered", { year: 2026, at: at("2026-08-15") });
console.log(care.getDueActions(at("2026-08-16")));

console.log("5) The next annual cycle starts fresh:");
console.log(care.getDueActions(at("2027-08-13"))[0]);
