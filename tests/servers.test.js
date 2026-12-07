// SAVE_SERVERS cleans what the options form sends. Runs the real background.js with a stub browser.
// Run: node tests/servers.test.js
const vm = require("vm");
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const store = {};
let onMessage = null;
const chrome = {
  storage: { local: { get: async () => ({}), set: async (o) => Object.assign(store, o) } },
  proxy: { settings: { set: async () => {}, clear: async () => {} } },
  webRequest: { onAuthRequired: { addListener() {} }, onErrorOccurred: { addListener() {} } },
  runtime: { onMessage: { addListener: (fn) => (onMessage = fn) } }
};
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "background.js"), "utf8"),
  vm.createContext({ chrome, fetch: async () => { throw new Error("offline"); }, AbortController, setTimeout, clearTimeout, performance, console, URL }));

(async () => {
  const servers = [{ id: "s1", label: "  Home  ", country: " de ", host: " 10.0.0.5 ", port: "1080", username: "u", password: "p" }, null];
  await new Promise((res) => onMessage({ type: "SAVE_SERVERS", servers }, {}, res));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(store.servers)), [{ id: "s1", label: "Home", country: "DE", host: "10.0.0.5", port: 1080, username: "u", password: "p" }]);
  console.log("PASS saved servers are trimmed, country upper-cased, port numeric");
  await new Promise((res) => onMessage({ type: "SAVE_SERVERS", servers: "not a list" }, {}, res));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(store.servers)), []);
  console.log("PASS a non-list is stored as no servers");
  console.log("ALL PASSED");
})().catch((err) => {
  console.error("FAIL", err.message);
  process.exit(1);
});
