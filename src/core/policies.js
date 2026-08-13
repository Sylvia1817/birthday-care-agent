"use strict";

const POLICIES = Object.freeze({
  solarFeb29: "feb-28",
  lunarInvalidDay: "last-day",
  lunarMissingLeapMonth: "skip-year",
  birthdayEveningHour: 18,
});

const DEFAULTS = Object.freeze({
  timezone: "Asia/Shanghai",
  prepareDaysBefore: 7,
  followupDaysBefore: 4,
  pickupDaysBefore: 2,
});

const STAGES = Object.freeze([
  "prepare",
  "followup",
  "pickup",
  "birthday",
  "birthday-evening",
]);

module.exports = { DEFAULTS, POLICIES, STAGES };

