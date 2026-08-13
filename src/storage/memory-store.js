"use strict";

const { clone, emptyData, validateData } = require("./data");

class MemoryStore {
  constructor(data = emptyData()) {
    this.data = clone(validateData(data));
  }

  read() {
    return clone(this.data);
  }

  replace(data) {
    this.data = clone(validateData(data));
    return this.read();
  }

  mutate(callback) {
    const data = this.read();
    const result = callback(data);
    this.replace(data);
    return result;
  }
}

module.exports = { MemoryStore };

