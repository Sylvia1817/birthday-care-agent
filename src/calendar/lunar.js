"use strict";

const { Lunar, LunarYear } = require("lunar-javascript");
const { formatDateKey } = require("./date-utils");
const { POLICIES } = require("../core/policies");

function resolveLunarBirthday(friend, solarYear, policies = POLICIES) {
  validateLunarBirthday(friend.month, friend.day);
  for (const lunarYear of [solarYear - 1, solarYear]) {
    const monthNumber = friend.leapMonth ? -friend.month : friend.month;
    const month = LunarYear.fromYear(lunarYear)
      .getMonths()
      .find((item) => item.getYear() === lunarYear && item.getMonth() === monthNumber);
    if (!month) {
      if (friend.leapMonth && policies.lunarMissingLeapMonth === "skip-year") continue;
      continue;
    }
    const day = friend.day <= month.getDayCount()
      ? friend.day
      : policies.lunarInvalidDay === "last-day"
        ? month.getDayCount()
        : null;
    if (!day) continue;
    const solar = Lunar.fromYmd(lunarYear, monthNumber, day).getSolar();
    if (solar.getYear() === solarYear) {
      return formatDateKey(solar.getYear(), solar.getMonth(), solar.getDay());
    }
  }
  return null;
}

function validateLunarBirthday(month, day) {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error("Lunar birthday month must be from 1 to 12.");
  if (!Number.isInteger(day) || day < 1 || day > 30) throw new Error("Lunar birthday day must be from 1 to 30.");
}

module.exports = { resolveLunarBirthday, validateLunarBirthday };

