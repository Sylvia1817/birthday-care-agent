"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { BirthdayCare } = require("../core/birthday-care");
const { JsonStore } = require("../storage/json-store");
const { friendsToCsv, parseFriendsCsv } = require("../import-export/csv");

async function run(argv = process.argv.slice(2), io = console) {
  const { positionals, flags } = parseArgs(argv);
  const command = positionals.shift();
  if (!command || flags.help || command === "help") {
    io.log(HELP);
    return 0;
  }
  const now = flags.now ? new Date(flags.now) : new Date();
  const filePath = flags.data || process.env.BIRTHDAY_CARE_DATA || defaultDataPath();
  const care = new BirthdayCare({ store: new JsonStore({ filePath }) });

  if (command === "add") {
    const name = positionals.join(" ").trim();
    const calendar = flags.solar ? "solar" : flags.lunar ? "lunar" : null;
    const value = flags.solar || flags.lunar;
    if (!name || !calendar || !value) throw new Error("Usage: birthday-care add NAME --solar MM-DD | --lunar MM-DD");
    const { month, day } = parseMonthDay(value);
    const friend = care.upsertFriend({
      name,
      calendar,
      month,
      day,
      leapMonth: Boolean(flags.leap),
      timezone: flags.timezone,
      notes: flags.notes,
    }, { now });
    io.log(`Saved ${friend.name} (${friend.calendar} ${pad(friend.month)}-${pad(friend.day)}${friend.leapMonth ? ", leap month" : ""}).`);
    return 0;
  }

  if (command === "list") {
    const friends = care.listFriends();
    if (!friends.length) io.log("No birthdays saved.");
    else friends.forEach((friend) => io.log(`${friend.name}\t${friend.calendar}\t${pad(friend.month)}-${pad(friend.day)}${friend.leapMonth ? " (leap)" : ""}`));
    return 0;
  }

  if (command === "upcoming") {
    const upcoming = care.getUpcoming({ now, limit: flags.limit == null ? undefined : Number(flags.limit) });
    if (!upcoming.length) io.log("No upcoming birthdays.");
    else upcoming.forEach((friend) => io.log(`${friend.nextSolarDate}\t${friend.name}\t${friend.calendar}`));
    return 0;
  }

  if (command === "mark") {
    if (positionals.length < 2) throw new Error("Usage: birthday-care mark NAME STATE");
    const state = positionals.pop();
    const name = positionals.join(" ");
    care.markCareState(name, state, { year: flags.year == null ? undefined : Number(flags.year), at: now });
    io.log(`Marked ${state} for ${name}.`);
    return 0;
  }

  if (command === "remove") {
    const friend = care.removeFriend(positionals.join(" "));
    io.log(`Removed ${friend.name}.`);
    return 0;
  }

  if (command === "check") {
    const actions = care.getDueActions(now);
    if (!actions.length) io.log("No Birthday Care actions due.");
    for (const action of actions) {
      io.log(JSON.stringify(action));
      care.markActionDelivered(action.id, { at: now });
    }
    return 0;
  }

  if (command === "export") {
    const output = flags.csv ? friendsToCsv(care.listFriends()) : `${JSON.stringify(care.exportData(), null, 2)}\n`;
    if (flags.output) {
      fs.writeFileSync(path.resolve(flags.output), output, "utf8");
      io.log(`Exported to ${path.resolve(flags.output)}.`);
    } else io.log(output.trimEnd());
    return 0;
  }

  if (command === "import") {
    const sourcePath = positionals[0];
    if (!sourcePath) throw new Error("Usage: birthday-care import FILE.csv|FILE.json");
    const text = fs.readFileSync(path.resolve(sourcePath), "utf8");
    if (path.extname(sourcePath).toLowerCase() === ".csv") {
      const friends = parseFriendsCsv(text);
      for (const friend of friends) care.upsertFriend(friend, { now });
      io.log(`Imported ${friends.length} birthdays.`);
    } else {
      const data = care.importData(JSON.parse(text), { merge: Boolean(flags.merge) });
      io.log(`Imported ${data.friends.length} birthdays.`);
    }
    return 0;
  }

  throw new Error(`Unknown command: ${command}`);
}

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  const booleanFlags = new Set(["help", "leap", "csv", "merge"]);
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) positionals.push(token);
    else {
      const name = token.slice(2);
      if (booleanFlags.has(name)) flags[name] = true;
      else {
        if (argv[index + 1] == null || argv[index + 1].startsWith("--")) throw new Error(`Missing value for --${name}`);
        flags[name] = argv[index + 1];
        index += 1;
      }
    }
  }
  return { positionals, flags };
}

function parseMonthDay(value) {
  const match = /^(\d{1,2})-(\d{1,2})$/.exec(String(value));
  if (!match) throw new Error("Birthday must use MM-DD.");
  return { month: Number(match[1]), day: Number(match[2]) };
}

function defaultDataPath() {
  const base = process.platform === "win32" && process.env.APPDATA
    ? process.env.APPDATA
    : os.homedir();
  return process.platform === "win32"
    ? path.join(base, "birthday-care-agent", "data.json")
    : path.join(base, ".birthday-care", "data.json");
}

function pad(value) {
  return String(value).padStart(2, "0");
}

const HELP = `Birthday Care Agent

Usage:
  birthday-care add Alice --solar 08-20
  birthday-care add Bob --lunar 07-07 [--leap]
  birthday-care list
  birthday-care upcoming [--limit 10]
  birthday-care mark Alice gift-ordered [--year 2026]
  birthday-care check
  birthday-care export [--csv] [--output FILE]
  birthday-care import FILE.csv|FILE.json [--merge]
  birthday-care remove Alice

Options useful for adapters/tests:
  --data FILE   JSON data location
  --now ISO     injectable clock`;

module.exports = { HELP, defaultDataPath, parseArgs, parseMonthDay, run };

