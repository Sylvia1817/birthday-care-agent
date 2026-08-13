"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");
const assert = require("node:assert/strict");

const bin = path.resolve(__dirname, "..", "bin", "birthday-care.js");

test("CLI add, list, upcoming, mark, check, export, and import smoke test", (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "birthday-care-cli-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const data = path.join(directory, "data.json");
  const exported = path.join(directory, "friends.csv");
  const second = path.join(directory, "second.json");

  assert.match(cli(["add", "Alice", "--solar", "08-20", "--data", data]).stdout, /Saved Alice/);
  assert.match(cli(["add", "Bob", "--lunar", "07-07", "--data", data]).stdout, /Saved Bob/);
  assert.match(cli(["list", "--data", data]).stdout, /Alice\s+solar/);
  assert.match(cli(["upcoming", "--now", "2026-08-01T01:00:00.000Z", "--data", data]).stdout, /Alice/);
  assert.match(cli(["check", "--now", "2026-08-13T01:00:00.000Z", "--data", data]).stdout, /birthday\.prepare/);
  assert.match(cli(["mark", "Alice", "gift-ordered", "--year", "2026", "--now", "2026-08-14T01:00:00.000Z", "--data", data]).stdout, /Marked gift-ordered/);
  assert.match(cli(["export", "--csv", "--output", exported, "--data", data]).stdout, /Exported to/);
  assert.match(cli(["import", exported, "--data", second]).stdout, /Imported 2 birthdays/);
  assert.match(cli(["list", "--data", second]).stdout, /Bob\s+lunar/);
});

test("demo exercises the documented annual workflow", () => {
  const result = spawnSync(process.execPath, [path.resolve(__dirname, "..", "examples", "demo.js")], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /T-7 action/);
  assert.match(result.stdout, /T-4 follow-up is suppressed/);
  assert.match(result.stdout, /birthday:alice:2027:prepare/);
});

function cli(args) {
  const result = spawnSync(process.execPath, [bin, ...args], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return result;
}

