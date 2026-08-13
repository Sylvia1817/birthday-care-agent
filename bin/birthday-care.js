#!/usr/bin/env node
"use strict";

const { run } = require("../src/cli");

run().catch((error) => {
  console.error(`birthday-care: ${error.message}`);
  process.exitCode = 1;
});

