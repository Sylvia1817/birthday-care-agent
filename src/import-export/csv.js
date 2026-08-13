"use strict";

const HEADERS = [
  "name",
  "calendar",
  "month",
  "day",
  "leapMonth",
  "timezone",
  "prepareDaysBefore",
  "followupDaysBefore",
  "pickupDaysBefore",
  "notes",
];

function friendsToCsv(friends) {
  const rows = [HEADERS, ...friends.map((friend) => HEADERS.map((header) => friend[header] ?? ""))];
  return `${rows.map((row) => row.map(escapeCell).join(",")).join("\n")}\n`;
}

function parseFriendsCsv(text) {
  const rows = parseRows(String(text || "")).filter((row) => row.some((cell) => cell.trim()));
  if (!rows.length) return [];
  const headers = rows.shift().map((header) => header.trim());
  for (const required of ["name", "calendar", "month", "day"]) {
    if (!headers.includes(required)) throw new Error(`CSV is missing required column: ${required}`);
  }
  return rows.map((row) => {
    const raw = Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ""]));
    return {
      name: raw.name,
      calendar: raw.calendar,
      month: Number(raw.month),
      day: Number(raw.day),
      leapMonth: /^(true|1|yes)$/i.test(raw.leapMonth),
      timezone: raw.timezone || undefined,
      prepareDaysBefore: optionalNumber(raw.prepareDaysBefore),
      followupDaysBefore: optionalNumber(raw.followupDaysBefore),
      pickupDaysBefore: optionalNumber(raw.pickupDaysBefore),
      notes: raw.notes || "",
    };
  });
}

function parseRows(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') quoted = false;
      else cell += character;
    } else if (character === '"') quoted = true;
    else if (character === ",") {
      row.push(cell);
      cell = "";
    } else if (character === "\n") {
      row.push(cell.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cell = "";
    } else cell += character;
  }
  if (quoted) throw new Error("CSV contains an unterminated quoted field.");
  if (cell || row.length) {
    row.push(cell.replace(/\r$/, ""));
    rows.push(row);
  }
  return rows;
}

function escapeCell(value) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function optionalNumber(value) {
  return value === "" || value == null ? undefined : Number(value);
}

module.exports = { HEADERS, friendsToCsv, parseFriendsCsv, parseRows };

