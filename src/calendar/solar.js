"use strict";

const { formatDateKey } = require("./date-utils");
const { POLICIES } = require("../core/policies");

function resolveSolarBirthday(friend, year, policies = POLICIES) {
  validateSolarBirthday(friend.month, friend.day);
  if (friend.month === 2 && friend.day === 29 && !isLeapYear(year)) {
    if (policies.solarFeb29 === "skip-year") return null;
    if (policies.solarFeb29 === "march-1") return formatDateKey(year, 3, 1);
    return formatDateKey(year, 2, 28);
  }
  return formatDateKey(year, friend.month, friend.day);
}

function validateSolarBirthday(month, day) {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error("Solar birthday month must be from 1 to 12.");
  if (!Number.isInteger(day) || day < 1) throw new Error("Solar birthday day must be positive.");
  const maximum = month === 2 ? 29 : new Date(Date.UTC(2000, month, 0)).getUTCDate();
  if (day > maximum) throw new Error(`Solar birthday ${month}-${day} does not exist.`);
}

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

module.exports = { isLeapYear, resolveSolarBirthday, validateSolarBirthday };

