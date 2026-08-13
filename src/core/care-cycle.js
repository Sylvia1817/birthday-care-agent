"use strict";

const { STAGES } = require("./policies");

const CARE_STATE_FIELDS = Object.freeze({
  addressAsked: "addressAskedAt",
  giftOrdered: "giftOrderedAt",
  pickupReminded: "pickupRemindedAt",
  birthdayWished: "birthdayWishedAt",
});

function createCycle(friendId, year, resolvedSolarDate) {
  const cycle = {
    friendId,
    year,
    resolvedSolarDate,
    addressAskedAt: null,
    giftOrderedAt: null,
    pickupRemindedAt: null,
    birthdayWishedAt: null,
  };
  for (const stage of STAGES) {
    cycle[stageField(stage, "TriggeredAt")] = null;
    cycle[stageField(stage, "DeliveredAt")] = null;
  }
  return cycle;
}

function ensureCycle(data, friend, year, resolvedSolarDate) {
  let cycle = data.cycles.find((item) => item.friendId === friend.id && item.year === year);
  if (!cycle) {
    cycle = createCycle(friend.id, year, resolvedSolarDate);
    data.cycles.push(cycle);
  } else if (cycle.resolvedSolarDate !== resolvedSolarDate) {
    cycle.resolvedSolarDate = resolvedSolarDate;
  }
  return cycle;
}

function stageField(stage, suffix) {
  const camel = stage.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
  return `${camel}${suffix}`;
}

module.exports = { CARE_STATE_FIELDS, createCycle, ensureCycle, stageField };

