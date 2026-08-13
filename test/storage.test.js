"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");
const { BirthdayCare, JsonStore, MemoryStore } = require("../src");

const at = (date) => new Date(`${date}T09:00:00+08:00`);

test("pending action identity survives repeated checks and process reload", (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "birthday-care-agent-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const filePath = path.join(directory, "birthdays.json");
  const first = new BirthdayCare({ store: new JsonStore({ filePath }) });
  first.upsertFriend({ id: "alice", name: "Alice", calendar: "solar", month: 8, day: 20 });
  const one = first.getDueActions(at("2026-08-13"));
  const two = first.getDueActions(at("2026-08-13"));
  assert.equal(one[0].id, two[0].id);
  assert.equal(first.exportData().cycles.length, 1);

  const restarted = new BirthdayCare({ store: new JsonStore({ filePath }) });
  assert.equal(restarted.getDueActions(at("2026-08-13"))[0].id, one[0].id);
  restarted.markActionDelivered(one[0].id, { at: at("2026-08-13") });
  assert.deepEqual(new BirthdayCare({ store: new JsonStore({ filePath }) }).getDueActions(at("2026-08-13")), []);
});

test("versioned JSON export and import round-trip", () => {
  const source = new BirthdayCare({ store: new MemoryStore() });
  source.upsertFriend({ id: "alice", name: "Alice", calendar: "solar", month: 8, day: 20 });
  source.getDueActions(at("2026-08-13"));
  const exported = source.exportData();
  assert.equal(exported.schemaVersion, 1);

  const destination = new BirthdayCare({ store: new MemoryStore() });
  destination.importData(exported);
  assert.deepEqual(destination.exportData(), exported);
  assert.throws(() => destination.importData({ schemaVersion: 99, friends: [], cycles: [] }), /schemaVersion 1/);
});

