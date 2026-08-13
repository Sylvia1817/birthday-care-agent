"use strict";

const crypto = require("node:crypto");
const { localDateParts } = require("../calendar/date-utils");
const { resolveLunarBirthday, validateLunarBirthday } = require("../calendar/lunar");
const { resolveSolarBirthday, validateSolarBirthday } = require("../calendar/solar");
const { clone, validateData } = require("../storage/data");
const { friendsToCsv, parseFriendsCsv } = require("../import-export/csv");
const { CARE_STATE_FIELDS, ensureCycle } = require("./care-cycle");
const { DueEngine } = require("./due-engine");
const { DEFAULTS, POLICIES } = require("./policies");

class BirthdayCare {
  constructor({ store, policies = POLICIES } = {}) {
    if (!store) throw new Error("BirthdayCare requires a store.");
    this.store = store;
    this.policies = policies;
    this.dueEngine = new DueEngine({ store, policies, resolveOccurrence: this.resolveOccurrence.bind(this) });
  }

  upsertFriend(input, { now = new Date() } = {}) {
    const normalized = normalizeFriend(input, now);
    return this.store.mutate((data) => {
      const existing = findFriend(data, input.id || input.name, false);
      const timestamp = new Date(now).toISOString();
      if (existing) {
        Object.assign(existing, normalized, { id: existing.id, createdAt: existing.createdAt, updatedAt: timestamp });
        return clone(existing);
      }
      const friend = { id: input.id || crypto.randomUUID(), ...normalized, createdAt: timestamp, updatedAt: timestamp };
      data.friends.push(friend);
      return clone(friend);
    });
  }

  removeFriend(reference) {
    return this.store.mutate((data) => {
      const friend = findFriend(data, reference);
      data.friends = data.friends.filter((item) => item.id !== friend.id);
      data.cycles = data.cycles.filter((item) => item.friendId !== friend.id);
      return clone(friend);
    });
  }

  listFriends() {
    return this.store.read().friends.map(clone).sort((a, b) => a.name.localeCompare(b.name));
  }

  getUpcoming({ now = new Date(), limit } = {}) {
    const data = this.store.read();
    const results = data.friends.map((friend) => {
      const local = localDateParts(now, friend.timezone);
      let occurrence = null;
      for (let year = local.year; year <= local.year + 3; year += 1) {
        const date = this.resolveOccurrence(friend, year);
        if (date && date >= local.dateKey) {
          occurrence = { year, date };
          break;
        }
      }
      return occurrence ? { ...clone(friend), nextSolarDate: occurrence.date, cycleYear: occurrence.year } : null;
    }).filter(Boolean).sort((a, b) => a.nextSolarDate.localeCompare(b.nextSolarDate) || a.name.localeCompare(b.name));
    return Number.isInteger(limit) && limit >= 0 ? results.slice(0, limit) : results;
  }

  markCareState(reference, state, { year, at = new Date() } = {}) {
    const field = CARE_STATE_FIELDS[normalizeState(state)];
    if (!field) throw new Error(`Unknown care state: ${state}`);
    return this.store.mutate((data) => {
      const friend = findFriend(data, reference);
      const cycleYear = year ?? localDateParts(at, friend.timezone).year;
      const resolved = this.resolveOccurrence(friend, cycleYear);
      if (!resolved) throw new Error(`Birthday does not occur in ${cycleYear} under the configured policies.`);
      const cycle = ensureCycle(data, friend, cycleYear, resolved);
      cycle[field] = new Date(at).toISOString();
      return clone(cycle);
    });
  }

  getDueActions(now = new Date()) {
    return this.dueEngine.getDueActions(now);
  }

  markActionDelivered(actionId, options) {
    return this.dueEngine.markDelivered(actionId, options);
  }

  exportData() {
    return this.store.read();
  }

  exportCsv() {
    return friendsToCsv(this.listFriends());
  }

  importCsv(text, { now = new Date() } = {}) {
    const friends = parseFriendsCsv(text);
    for (const friend of friends) this.upsertFriend(friend, { now });
    return this.listFriends();
  }

  importData(data, { merge = false } = {}) {
    validateData(data);
    if (!merge) return this.store.replace(data);
    return this.store.mutate((current) => {
      for (const incoming of data.friends) {
        const index = current.friends.findIndex((item) => item.id === incoming.id || item.name.toLowerCase() === incoming.name.toLowerCase());
        if (index >= 0) current.friends[index] = clone(incoming);
        else current.friends.push(clone(incoming));
      }
      const validIds = new Set(current.friends.map((friend) => friend.id));
      for (const incoming of data.cycles) {
        if (!validIds.has(incoming.friendId)) continue;
        const index = current.cycles.findIndex((item) => item.friendId === incoming.friendId && item.year === incoming.year);
        if (index >= 0) current.cycles[index] = clone(incoming);
        else current.cycles.push(clone(incoming));
      }
      return clone(current);
    });
  }

  resolveOccurrence(friend, solarYear) {
    return friend.calendar === "lunar"
      ? resolveLunarBirthday(friend, solarYear, this.policies)
      : resolveSolarBirthday(friend, solarYear, this.policies);
  }
}

function normalizeFriend(input, now) {
  if (!input || typeof input !== "object") throw new Error("Friend input is required.");
  rejectAddressFields(input);
  const name = String(input.name || "").trim();
  if (!name) throw new Error("Friend name is required.");
  const calendar = input.calendar || "solar";
  if (!['solar', 'lunar'].includes(calendar)) throw new Error("Birthday calendar must be solar or lunar.");
  const month = Number(input.month);
  const day = Number(input.day);
  if (calendar === "solar") validateSolarBirthday(month, day);
  else validateLunarBirthday(month, day);
  const timezone = String(input.timezone || DEFAULTS.timezone);
  localDateParts(now, timezone);
  const offsets = {
    prepareDaysBefore: integerOption(input.prepareDaysBefore, DEFAULTS.prepareDaysBefore),
    followupDaysBefore: integerOption(input.followupDaysBefore, DEFAULTS.followupDaysBefore),
    pickupDaysBefore: integerOption(input.pickupDaysBefore, DEFAULTS.pickupDaysBefore),
  };
  if (!(offsets.prepareDaysBefore >= offsets.followupDaysBefore && offsets.followupDaysBefore >= offsets.pickupDaysBefore)) {
    throw new Error("Care offsets must satisfy prepare >= followup >= pickup.");
  }
  return {
    name,
    calendar,
    month,
    day,
    leapMonth: calendar === "lunar" && Boolean(input.leapMonth),
    timezone,
    ...offsets,
    notes: input.notes == null ? "" : String(input.notes),
  };
}

function integerOption(value, fallback) {
  const result = value == null ? fallback : Number(value);
  if (!Number.isInteger(result) || result < 0) throw new Error("Care offsets must be non-negative integers.");
  return result;
}

function findFriend(data, reference, required = true) {
  const key = String(reference || "").trim();
  const friend = data.friends.find((item) => item.id === key || item.name.toLowerCase() === key.toLowerCase());
  if (!friend && required) throw new Error(`Friend not found: ${key || "unknown"}`);
  return friend || null;
}

function normalizeState(state) {
  return String(state || "").replace(/[-_]([a-z])/g, (_, letter) => letter.toUpperCase());
}

function rejectAddressFields(input) {
  for (const key of Object.keys(input)) {
    if (/address/i.test(key)) throw new Error("Birthday Care never stores delivery addresses; mark addressAsked instead.");
  }
}

module.exports = { BirthdayCare, findFriend, normalizeFriend, normalizeState };

