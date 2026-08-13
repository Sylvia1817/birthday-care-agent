# Birthday Care Agent

[![CI](https://github.com/Sylvia1817/birthday-care-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/Sylvia1817/birthday-care-agent/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-339933?logo=node.js&logoColor=white)](package.json)

Your AI remembers the birthday. More importantly, it remembers what needs to happen before it.

Birthday Care Agent is an **agent-native recurring relationship care engine**. It turns a birthday into an annual workflow without coupling your data or calendar logic to any chatbot, messaging app, or agent runtime.

- ✓ Solar calendar
- ✓ Chinese lunar calendar, including leap months
- ✓ Recurring annual care cycles
- ✓ Ask address → gift → pickup → birthday
- ✓ Offline catch-up
- ✓ Idempotent pending/delivered actions
- ✓ Portable local JSON and CSV
- ✓ Agent-agnostic CommonJS API

## Quick Start

Requires Node.js 20 or newer.

```bash
git clone https://github.com/Sylvia1817/birthday-care-agent.git
cd birthday-care-agent
npm install
npm test
npm run demo
```

Try the CLI:

```bash
npx birthday-care add Alice --solar 08-20
npx birthday-care add Bob --lunar 07-07
npx birthday-care list
npx birthday-care upcoming
npx birthday-care check
```

Set `BIRTHDAY_CARE_DATA` to choose a data file. Otherwise the CLI uses a per-user application-data directory.

## Why not a normal birthday reminder?

A normal reminder asks, “Whose birthday is today?” Real relationship care starts earlier:

```text
T-7 ask for this year's address
T-4 follow up on the gift
T-2 remind them to pick it up
T0  send a birthday wish
```

Birthday Care models the birthday as a recurring entity and each solar year as a separate annual care cycle.

## Architecture

```mermaid
flowchart LR
  Core["Birthday Care Core"] --> API["Structured public API"]
  API --> Adapter["Any agent adapter"]
  Adapter --> Agent["Agent persona"]
  Agent --> Channel["WeChat / Telegram / other channel"]
  Store["Versioned local JSON"] <--> Core
```

The core never depends on CyberBoss, WeChat, Codex, ChatGPT, Claude, Telegram, or Feishu. Adapters translate structured due actions into natural language.

## CLI

```text
birthday-care add Alice --solar 08-20
birthday-care add Bob --lunar 07-07 [--leap]
birthday-care list
birthday-care upcoming [--limit 10]
birthday-care mark Alice gift-ordered [--year 2026]
birthday-care check
birthday-care export [--csv] [--output FILE]
birthday-care import FILE.csv|FILE.json [--merge]
birthday-care remove Alice
```

`--now ISO` and `--data FILE` provide deterministic adapter and test clocks without waiting days.

## Agent Integration

```js
const { BirthdayCare, JsonStore } = require("birthday-care-agent");

const care = new BirthdayCare({
  store: new JsonStore({ filePath: "./private/birthdays.json" }),
});

const actions = care.getDueActions(new Date());
for (const action of actions) {
  await queue.insert(action.id, action); // queue must deduplicate by action.id
  care.markActionDelivered(action.id);
}
```

The stable surface includes:

- `upsertFriend()`
- `removeFriend()`
- `listFriends()`
- `getUpcoming()`
- `markCareState()`
- `getDueActions()`
- `markActionDelivered()`
- `importData()` / `exportData()`
- `importCsv()` / `exportCsv()`

`getDueActions()` creates one deterministic pending record per stage. Repeated checks and process restarts return the same ID until the adapter marks it delivered; they never create additional cycle records. This supports a safe queue transaction: enqueue by deterministic ID, then mark delivered.

## Due and catch-up policy

Default stages are T-7 `prepare`, T-4 `followup`, T-2 `pickup`, T0 morning `birthday`, and T0 from 18:00 `birthday-evening`.

When several stages were missed offline, only the latest useful action is returned. A pickup action requires a recorded gift order; otherwise a late gift follow-up is more useful. Completed care state suppresses related nags.

All calendar edge cases live in [`src/core/policies.js`](src/core/policies.js):

- Feb 29 in a non-leap solar year → Feb 28
- Lunar day 30 in a 29-day month → last day of that month
- A requested leap lunar month that does not exist that year → skip that occurrence

## Chinese lunar calendar dependency

The project pins [`lunar-javascript` 1.7.7](https://www.npmjs.com/package/lunar-javascript). It is MIT-licensed, has no runtime dependencies, exposes direct solar/lunar conversion APIs, models leap months with signed month values, exposes lunar month day counts for explicit invalid-day policies, and ships its own test suite. The package was actively published in the year before this release; pinning keeps conversions reproducible while updates can be tested intentionally.

## Data format

```json
{
  "schemaVersion": 1,
  "friends": [],
  "cycles": []
}
```

Friends store calendar choice, month/day, leap-month flag, timezone, workflow offsets, notes, and timestamps. Cycles store the resolved solar date, care completion timestamps, and pending/delivered timestamps for each stage.

## Privacy

Birthday Care never needs or accepts a delivery-address field. It records only `addressAskedAt`: whether you asked for this year's address. The real address stays in the private conversation where it belongs.

Keep the data file private and gitignored. Repository examples and tests use only Alice, Bob, and Charlie.

## Roadmap

- CyberBoss / WeChat adapter
- ChatGPT adapter
- Telegram adapter
- Feishu adapter
- iCalendar import
- Contact relationship notes

Roadmap entries are plans, not shipped features.

## License

MIT

