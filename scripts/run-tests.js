const { spawnSync } = require("node:child_process");
const path = require("node:path");

const tests = [
  "tests/unit/partner-backend.test.js",
  "tests/unit/customer-survey-backend.test.js",
  "tests/integration/registration-workflows.test.js",
  "tests/integration/delivery-registration.test.js",
  "tests/integration/partner-registration.test.js"
];

for (const test of tests) {
  const result = spawnSync(process.execPath, [path.join(__dirname, "..", test)], {
    cwd: path.join(__dirname, ".."),
    stdio: "inherit"
  });
  if (result.status !== 0) process.exit(result.status || 1);
}
