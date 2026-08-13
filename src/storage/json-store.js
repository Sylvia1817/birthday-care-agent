"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { clone, emptyData, validateData } = require("./data");

class JsonStore {
  constructor({ filePath }) {
    if (!filePath) throw new Error("JsonStore requires a filePath.");
    this.filePath = path.resolve(filePath);
  }

  read() {
    if (!fs.existsSync(this.filePath)) return emptyData();
    const text = fs.readFileSync(this.filePath, "utf8");
    return clone(validateData(JSON.parse(text)));
  }

  replace(data) {
    const next = clone(validateData(data));
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const temporary = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(temporary, `${JSON.stringify(next, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
    fs.renameSync(temporary, this.filePath);
    return clone(next);
  }

  mutate(callback) {
    const data = this.read();
    const result = callback(data);
    this.replace(data);
    return result;
  }
}

module.exports = { JsonStore };

