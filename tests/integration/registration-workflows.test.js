const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..", "..");
const partnerSource = fs.readFileSync(
  path.join(root, "backend", "google-apps-script", "PartnerGeneration.gs"),
  "utf8"
);
const customerSource = fs.readFileSync(
  path.join(root, "backend", "google-apps-script", "CustomerSurvey.gs"),
  "utf8"
);

function createSharedBackend() {
  const markers = new Map();
  const partnerPdfs = [];
  const customerPdfs = [];
  const deliveryPdfs = [];
  const legacyDeliveryMobiles = new Set();
  const folders = new Map([
    ["partner", createFolder("partner")],
    ["customer", createFolder("customer")],
    ["delivery", createFolder("delivery")]
  ]);

  function createFileHandle(name) {
    return {
      getBlob: () => ({ getDataAsString: () => markers.get(name) }),
      setTrashed: () => markers.delete(name)
    };
  }

  function createFolder(type) {
    return {
      getFilesByName(name) {
        let used = false;
        return {
          hasNext: () => type === "partner" && !used && markers.has(name),
          next() {
            used = true;
            return createFileHandle(name);
          }
        };
      },
      searchFiles(query) {
        const mobile = query.match(/contains '(\d+)'/)[1];
        return { hasNext: () => type === "delivery" && legacyDeliveryMobiles.has(mobile) };
      },
      createFile(fileOrName, contents) {
        if (typeof fileOrName === "string") {
          markers.set(fileOrName, contents);
          return createFileHandle(fileOrName);
        }
        const pdfs = { partner: partnerPdfs, customer: customerPdfs, delivery: deliveryPdfs };
        pdfs[type].push(fileOrName);
        return {
          getUrl: () =>
            "https://drive.google.com/file/d/" + type + "-" + Date.now() + "/view"
        };
      }
    };
  }

  function createContext(source, isCustomer) {
    const documentLines = [];
    const context = {
      console: { error() {} },
      Session: { getScriptTimeZone: () => "Asia/Kolkata" },
      Utilities: {
        formatDate: () => "03 Dec 2026, 08:00 AM",
        getUuid: () => "12345678-abcd",
        newBlob(html) {
          return {
            getAs: () => ({
              setName: name => ({ name, html })
            })
          };
        }
      },
      DocumentApp: {
        ParagraphHeading: { HEADING1: "heading1" },
        create: () => ({
          getId: () => "temporary-doc",
          getBody: () => ({
            appendParagraph(text) {
              documentLines.push(text);
              return { setHeading() {} };
            },
            appendHorizontalRule() {}
          }),
          saveAndClose() {}
        })
      },
      DriveApp: {
        getFolderById(id) {
          const names = {
            "1Bvx3A3R5FEA-4SFAlf0Pt0imyvMNonY-": "partner",
            "1rxyVmXQuokxE2--28Asej9aucimWWv4v": "customer",
            "1FiXeyPHCL_AQ2-pQEUptNC7pAVnluXMx": "delivery"
          };
          assert.ok(names[id], "Unexpected folder ID: " + id);
          return folders.get(names[id]);
        },
        getFileById: () => ({
          getAs: () => ({ setName: name => ({ name, lines: [...documentLines] }) }),
          setTrashed() {}
        })
      },
      ContentService: {
        MimeType: { JSON: "json" },
        createTextOutput: text => ({ setMimeType: () => text })
      }
    };
    vm.createContext(context);
    vm.runInContext(source, context);
    return data =>
      JSON.parse(context.doPost({ postData: { contents: JSON.stringify(data) } }));
  }

  return {
    submitPartner: createContext(partnerSource, false),
    submitCustomer: createContext(customerSource, true),
    markers,
    partnerPdfs,
    customerPdfs,
    deliveryPdfs,
    legacyDeliveryMobiles
  };
}

function run() {
  const backend = createSharedBackend();
  const mobile = "9000000010";
  const customer = {
    name: "Integration Customer",
    mobile,
    area: "Banka",
    products: ["ration", "medicines"]
  };
  const partner = {
    name: "Integration Partner",
    mobile,
    businessType: "grocery",
    area: "banka",
    declaration: true
  };

  assert.equal(backend.submitCustomer(customer).status, "success");
  assert.equal(backend.customerPdfs.length, 1);
  assert.equal(backend.markers.size, 1);
  assert.equal(backend.submitPartner(partner).status, "duplicate");
  assert.equal(backend.partnerPdfs.length, 0);

  const secondMobile = "9000000011";
  assert.equal(
    backend.submitPartner({ ...partner, mobile: secondMobile }).status,
    "success"
  );
  assert.equal(backend.submitCustomer({ ...customer, mobile: secondMobile }).status, "duplicate");
  assert.equal(backend.partnerPdfs.length, 1);
  assert.equal(backend.customerPdfs.length, 1);

  const delivery = {
    registrationType: "delivery",
    name: "Delivery Partner",
    mobile: "9000000012",
    area: "Banka",
    vehicleType: "toto",
    availability: "morning",
    vehicleStatus: "own",
    scheduleDetails: "",
    whatsappConfirmed: true
  };
  assert.equal(backend.submitPartner(delivery).status, "success");
  assert.equal(backend.deliveryPdfs.length, 1);
  assert.equal(backend.partnerPdfs.length, 1);
  assert.equal(backend.customerPdfs.length, 1);
  assert.equal(backend.submitCustomer({ ...customer, mobile: delivery.mobile }).status, "duplicate");
  assert.equal(backend.submitPartner({ ...partner, mobile: delivery.mobile }).status, "duplicate");
  assert.equal(backend.submitPartner({ ...delivery, mobile }).status, "duplicate");
  assert.equal(backend.submitPartner({ ...delivery, mobile: secondMobile }).status, "duplicate");
  backend.legacyDeliveryMobiles.add("9000000013");
  assert.equal(backend.submitCustomer({ ...customer, mobile: "9000000013" }).status, "duplicate");
  assert.equal(backend.submitPartner({ ...partner, mobile: "9000000013" }).status, "duplicate");
  assert.equal(backend.deliveryPdfs.length, 1);

  const partnerScript = fs.readFileSync(
    path.join(root, "assets", "js", "partner-registration.js"),
    "utf8"
  );
  const customerScript = fs.readFileSync(
    path.join(root, "assets", "js", "customer-survey.js"),
    "utf8"
  );
  assert.match(partnerScript, /result\.status === "duplicate"/);
  assert.match(partnerScript, /duplicateMessage/);
  assert.match(customerScript, /result\.status === "duplicate"/);
  assert.match(customerScript, /duplicate:/);

  console.log("PASS: cross-form registration integration tests");
}

run();
