const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(
  path.join(__dirname, "..", "..", "backend", "google-apps-script", "PartnerGeneration.gs"),
  "utf8"
);
const receiptUrl = "https://drive.google.com/file/d/partner-test/view";
const validData = {
  name: "Unit Test Partner",
  mobile: "9000000001",
  businessType: "wholesale",
  area: "banka",
  declaration: true
};

function createBackend() {
  const pdfs = [];
  const markers = new Map();
  const legacyMobiles = new Set();
  let failPdf = false;

  const folder = {
    getFilesByName(name) {
      let used = false;
      return {
        hasNext: () => !used && markers.has(name),
        next() {
          used = true;
          return {
            getBlob: () => ({ getDataAsString: () => markers.get(name) }),
            setTrashed: () => markers.delete(name)
          };
        }
      };
    },
    searchFiles(query) {
      const mobile = query.match(/contains '(\d+)'/)[1];
      return { hasNext: () => legacyMobiles.has(mobile) };
    },
    createFile(nameOrBlob, contents) {
      if (typeof nameOrBlob === "string") {
        markers.set(nameOrBlob, contents);
        return { setTrashed: () => markers.delete(nameOrBlob) };
      }
      if (failPdf) throw new Error("Forced PDF failure");
      pdfs.push(nameOrBlob);
      return { getUrl: () => receiptUrl };
    }
  };

  const context = {
    console: { error() {} },
    Session: { getScriptTimeZone: () => "Asia/Kolkata" },
    Utilities: {
      formatDate: () => "03 Dec 2026, 08:00 AM",
      newBlob(html) {
        return {
          getAs: () => ({
            setName(name) {
              return { html, name };
            }
          })
        };
      }
    },
    DriveApp: { getFolderById: () => folder },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: text => ({ setMimeType: () => text })
    }
  };
  vm.createContext(context);
  vm.runInContext(source, context);

  return {
    pdfs,
    markers,
    legacyMobiles,
    setFailPdf: value => { failPdf = value; },
    submit(data) {
      return JSON.parse(context.doPost({ postData: { contents: JSON.stringify(data) } }));
    }
  };
}

async function run() {
  const backend = createBackend();
  const result = backend.submit(validData);
  assert.equal(result.status, "success");
  assert.equal(result.fileUrl, receiptUrl);
  assert.equal(backend.pdfs.length, 1);
  assert.equal(backend.markers.size, 1);
  assert.match(backend.pdfs[0].html, /Unit Test Partner/);
  assert.match(backend.pdfs[0].html, /थोक विक्रेता/);
  assert.doesNotMatch(backend.pdfs[0].html, /undefined/);

  assert.equal(backend.submit(validData).status, "duplicate");
  assert.equal(backend.pdfs.length, 1);

  const invalidValues = [
    { ...validData, name: " " },
    { ...validData, mobile: "123" },
    { ...validData, businessType: "invalid" },
    { ...validData, area: "invalid" },
    { ...validData, declaration: false }
  ];
  invalidValues.forEach(value => assert.equal(backend.submit(value).status, "error"));

  const legacy = createBackend();
  legacy.legacyMobiles.add(validData.mobile);
  assert.equal(legacy.submit(validData).status, "duplicate");
  assert.equal(legacy.pdfs.length, 0);

  const failed = createBackend();
  failed.setFailPdf(true);
  assert.equal(failed.submit(validData).status, "error");
  assert.equal(failed.markers.size, 0, "Marker must be removed after PDF failure");

  const delivery = {
    registrationType: "delivery",
    name: "Delivery <Test>",
    mobile: "9000000003",
    area: "Banka",
    vehicleType: "toto",
    availability: "both",
    vehicleStatus: "assistance",
    scheduleDetails: "Monday & Friday",
    whatsappConfirmed: true
  };
  const deliveryBackend = createBackend();
  assert.equal(deliveryBackend.submit(delivery).status, "success");
  assert.match(deliveryBackend.pdfs[0].html, /Delivery &lt;Test&gt;/);
  assert.match(deliveryBackend.pdfs[0].html, /EV टोटो/);
  assert.match(deliveryBackend.pdfs[0].html, /Monday &amp; Friday/);
  assert.equal(JSON.parse(deliveryBackend.markers.values().next().value).type, "delivery");
  assert.equal(deliveryBackend.submit(delivery).status, "duplicate");
  assert.equal(deliveryBackend.submit({ ...delivery, mobile: "9000000004", vehicleType: "scooter", availability: "fullTime" }).status, "success");
  const totoOwner = {
    ...delivery, mobile: "9000000005", vehicleStatus: "own",
    vehicleNumber: ' BR-01 <1234> '
  };
  assert.equal(deliveryBackend.submit(totoOwner).status, "success");
  assert.match(deliveryBackend.pdfs[2].html, /BR-01 &lt;1234&gt;/);
  assert.equal(deliveryBackend.submit({
    ...totoOwner, mobile: "9000000006", vehicleNumber: ""
  }).status, "success");
  const invalidDelivery = [
    { ...delivery, vehicleType: "invalid" },
    { ...delivery, vehicleType: "scooter", availability: "morning" },
    { ...delivery, vehicleStatus: "invalid" },
    { ...delivery, area: "  " },
    { ...delivery, scheduleDetails: "x".repeat(201) },
    { ...delivery, whatsappConfirmed: false },
    { ...totoOwner, vehicleNumber: "x".repeat(41) },
    { ...totoOwner, vehicleNumber: 123 },
    { ...totoOwner, vehicleStatus: "purchase" },
    { ...totoOwner, vehicleType: "scooter", availability: "fullTime" }
  ];
  invalidDelivery.forEach(value => assert.equal(deliveryBackend.submit(value).status, "error"));
  const failedDelivery = createBackend();
  failedDelivery.setFailPdf(true);
  assert.equal(failedDelivery.submit(delivery).status, "error");
  assert.equal(failedDelivery.markers.size, 0);

  console.log("PASS: partner backend unit tests");
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
