"use strict";

const { daysBetween, localDateParts } = require("../calendar/date-utils");
const { ensureCycle, stageField } = require("./care-cycle");
const { POLICIES } = require("./policies");

class DueEngine {
  constructor({ store, resolveOccurrence, policies = POLICIES }) {
    this.store = store;
    this.resolveOccurrence = resolveOccurrence;
    this.policies = policies;
  }

  getDueActions(now = new Date()) {
    return this.store.mutate((data) => {
      const actions = [];
      for (const friend of data.friends) {
        const local = localDateParts(now, friend.timezone);
        const occurrences = [local.year, local.year + 1]
          .map((year) => ({ year, date: this.resolveOccurrence(friend, year) }))
          .filter((item) => item.date && daysBetween(local.dateKey, item.date) >= 0);
        const occurrence = occurrences
          .sort((a, b) => a.date.localeCompare(b.date))[0];
        if (!occurrence) continue;
        const daysUntil = daysBetween(local.dateKey, occurrence.date);
        if (daysUntil > friend.prepareDaysBefore) continue;
        const cycle = ensureCycle(data, friend, occurrence.year, occurrence.date);
        const stage = selectStage({ cycle, daysUntil, hour: local.hour, friend, policies: this.policies });
        if (!stage) continue;
        const triggeredField = stageField(stage, "TriggeredAt");
        const deliveredField = stageField(stage, "DeliveredAt");
        if (cycle[deliveredField]) continue;
        if (!cycle[triggeredField]) cycle[triggeredField] = new Date(now).toISOString();
        actions.push(toAction(friend, cycle, stage, daysUntil));
      }
      return actions.sort((a, b) => a.birthdayDate.localeCompare(b.birthdayDate) || a.friendName.localeCompare(b.friendName));
    });
  }

  markDelivered(actionId, { at = new Date() } = {}) {
    const parsed = parseActionId(actionId);
    return this.store.mutate((data) => {
      const cycle = data.cycles.find((item) => item.friendId === parsed.friendId && item.year === parsed.year);
      if (!cycle) throw new Error(`Birthday action cycle not found: ${actionId}`);
      const triggeredField = stageField(parsed.stage, "TriggeredAt");
      const deliveredField = stageField(parsed.stage, "DeliveredAt");
      if (!cycle[triggeredField]) throw new Error(`Birthday action was not triggered: ${actionId}`);
      if (!cycle[deliveredField]) cycle[deliveredField] = new Date(at).toISOString();
      return { id: actionId, deliveredAt: cycle[deliveredField] };
    });
  }
}

function selectStage({ cycle, daysUntil, hour, friend, policies }) {
  if (daysUntil === 0) {
    if (cycle.birthdayWishedAt) return null;
    return hour >= policies.birthdayEveningHour ? "birthday-evening" : "birthday";
  }
  const candidates = [];
  if (daysUntil <= friend.prepareDaysBefore && !cycle.addressAskedAt && !cycle.giftOrderedAt) candidates.push("prepare");
  if (daysUntil <= friend.followupDaysBefore && !cycle.giftOrderedAt) candidates.push("followup");
  if (daysUntil <= friend.pickupDaysBefore && cycle.giftOrderedAt && !cycle.pickupRemindedAt) candidates.push("pickup");
  return candidates.at(-1) || null;
}

function toAction(friend, cycle, stage, daysUntil) {
  return {
    id: `birthday:${friend.id}:${cycle.year}:${stage}`,
    type: `birthday.${stage}`,
    friendId: friend.id,
    friendName: friend.name,
    birthdayDate: cycle.resolvedSolarDate,
    daysUntil,
    status: "pending",
    state: {
      addressAsked: Boolean(cycle.addressAskedAt),
      giftOrdered: Boolean(cycle.giftOrderedAt),
      pickupReminded: Boolean(cycle.pickupRemindedAt),
      birthdayWished: Boolean(cycle.birthdayWishedAt),
    },
  };
}

function parseActionId(value) {
  const match = /^birthday:(.+):(\d{4}):(prepare|followup|pickup|birthday|birthday-evening)$/.exec(String(value || ""));
  if (!match) throw new Error(`Invalid Birthday Care action id: ${value}`);
  return { friendId: match[1], year: Number(match[2]), stage: match[3] };
}

module.exports = { DueEngine, parseActionId, selectStage };

