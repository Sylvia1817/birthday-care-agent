"use strict";

const SCHEMA_VERSION = 1;

function emptyData() {
  return { schemaVersion: SCHEMA_VERSION, friends: [], cycles: [] };
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function validateData(data) {
  if (!data || data.schemaVersion !== SCHEMA_VERSION || !Array.isArray(data.friends) || !Array.isArray(data.cycles)) {
    throw new Error(`Birthday Care data must use schemaVersion ${SCHEMA_VERSION}.`);
  }
  const friendIds = new Set();
  for (const friend of data.friends) {
    if (!friend || typeof friend.id !== "string" || !friend.id || typeof friend.name !== "string" || !friend.name) {
      throw new Error("Invalid friend record.");
    }
    if (friendIds.has(friend.id)) throw new Error(`Duplicate friend id: ${friend.id}`);
    friendIds.add(friend.id);
  }
  const cycleKeys = new Set();
  for (const cycle of data.cycles) {
    const key = `${cycle?.friendId}:${cycle?.year}`;
    if (!cycle || !friendIds.has(cycle.friendId) || !Number.isInteger(cycle.year) || cycleKeys.has(key)) {
      throw new Error("Invalid annual care cycle.");
    }
    cycleKeys.add(key);
  }
  return data;
}

module.exports = { SCHEMA_VERSION, clone, emptyData, validateData };

