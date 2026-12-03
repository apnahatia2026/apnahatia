const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..", "..");
const source = fs.readFileSync(path.join(root, "assets", "js", "delivery-partner-registration.js"), "utf8");

function createForm(fetchRequest) {
  const handlers = {};
  const elements = {};
  function element(value = "") {
    return {
      value, disabled: false, hidden: false, checked: false, textContent: "",
      className: "", classList: { add() {}, remove() {}, toggle() {} },
      setAttribute() {}, removeAttribute() {}, setCustomValidity() {},
      addEventListener(name, handler) { this[name] = handler; }
    };
  }
  for (const id of [
    "delivery-fields", "submit-button", "form-message", "submit-label",
    "delivery-name", "delivery-mobile", "delivery-area", "vehicle-type",
    "toto-availability-field", "toto-availability",
    "scooter-availability-field", "scooter-availability",
    "vehicle-status", "vehicle-number-field", "vehicle-number",
    "schedule-details", "whatsapp-confirmed"
  ]) elements[id] = element();
  elements["delivery-name"].value = "  Delivery Test  ";
  elements["delivery-mobile"].value = "9000000020";
  elements["delivery-area"].value = " Banka ";
  elements["vehicle-type"].value = "toto";
  elements["toto-availability"].value = "both";
  elements["scooter-availability"].value = "fullTime";
  elements["vehicle-status"].value = "own";
  elements["vehicle-number"].value = "  BR-01 AA 1234  ";
  elements["whatsapp-confirmed"].checked = true;
  const form = {
    resets: 0,
    addEventListener(name, handler) { handlers[name] = handler; },
    reportValidity: () => true,
    reset() { this.resets++; elements["vehicle-type"].value = "toto"; }
  };
  elements["delivery-form"] = form;
  const errors = [];
  const context = {
    URL, AbortController, setTimeout, clearTimeout,
    console: { error: (...args) => errors.push(args) },
    document: {
      documentElement: {},
      getElementById(id) { assert.ok(elements[id], "Missing " + id); return elements[id]; },
      querySelectorAll: () => []
    },
    fetch: fetchRequest
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return {
    form, elements, errors,
    async submit() {
      await handlers.submit({ preventDefault() {} });
      assert.equal(elements["submit-button"].disabled, false);
      assert.equal(elements["delivery-fields"].disabled, false);
    }
  };
}

async function run() {
  let payload;
  const form = createForm(async (url, options) => {
    assert.match(url, /^https:\/\/script\.google\.com\//);
    payload = JSON.parse(options.body);
    return { ok: true, json: async () => ({ status: "success", fileUrl: "https://drive.google.com/file/d/test/view" }) };
  });
  form.elements["vehicle-type"].value = "scooter";
  form.elements["vehicle-type"].change();
  assert.equal(form.elements["toto-availability"].disabled, true);
  assert.equal(form.elements["scooter-availability"].disabled, false);
  assert.equal(form.elements["vehicle-number-field"].hidden, true);
  assert.equal(form.elements["vehicle-number"].disabled, true);
  await form.submit();
  assert.equal(payload.registrationType, "delivery");
  assert.equal(payload.name, "Delivery Test");
  assert.equal(payload.area, "Banka");
  assert.equal(payload.vehicleType, "scooter");
  assert.equal(payload.availability, "fullTime");
  assert.equal(Object.hasOwn(payload, "vehicleNumber"), false);
  assert.equal(payload.whatsappConfirmed, true);
  assert.equal(form.form.resets, 1);
  assert.match(form.elements["form-message"].className, /success/);
  assert.equal(form.elements["scooter-availability"].disabled, true);
  assert.equal(form.elements["vehicle-number-field"].hidden, false);

  let totoPayload;
  const toto = createForm(async (url, options) => {
    totoPayload = JSON.parse(options.body);
    return { ok: true, json: async () => ({ status: "success", fileUrl: "https://drive.google.com/file/d/test/view" }) };
  });
  await toto.submit();
  assert.equal(totoPayload.vehicleType, "toto");
  assert.equal(totoPayload.availability, "both");
  assert.equal(totoPayload.vehicleNumber, "BR-01 AA 1234");

  const notOwned = createForm(async (url, options) => {
    totoPayload = JSON.parse(options.body);
    return { ok: true, json: async () => ({ status: "duplicate" }) };
  });
  notOwned.elements["vehicle-status"].value = "purchase";
  notOwned.elements["vehicle-status"].change();
  assert.equal(notOwned.elements["vehicle-number-field"].hidden, true);
  await notOwned.submit();
  assert.equal(Object.hasOwn(totoPayload, "vehicleNumber"), false);
  notOwned.elements["vehicle-status"].value = "own";
  notOwned.elements["vehicle-status"].change();
  assert.equal(notOwned.elements["vehicle-number-field"].hidden, false);
  assert.equal(notOwned.elements["vehicle-number"].value, "  BR-01 AA 1234  ");

  const duplicate = createForm(async () => ({ ok: true, json: async () => ({ status: "duplicate" }) }));
  await duplicate.submit();
  assert.equal(duplicate.form.resets, 0);
  assert.match(duplicate.elements["form-message"].className, /error/);
  assert.match(duplicate.elements["form-message"].textContent, /पहले ही/);

  const failed = createForm(async () => ({ ok: false, status: 500 }));
  await failed.submit();
  assert.equal(failed.form.resets, 0);
  assert.equal(failed.errors.length, 1);
  assert.match(failed.elements["form-message"].className, /error/);

  const invalidReceipt = createForm(async () => ({
    ok: true,
    json: async () => ({ status: "success", fileUrl: "https://example.com/receipt" })
  }));
  await invalidReceipt.submit();
  assert.equal(invalidReceipt.form.resets, 0);
  assert.equal(invalidReceipt.errors.length, 1);

  console.log("PASS: delivery registration form integration tests");
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
