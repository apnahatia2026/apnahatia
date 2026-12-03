const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(
  path.join(__dirname, "..", "..", "backend", "google-apps-script", "CustomerSurvey.gs"),
  "utf8"
);
const pdfUrl = "https://drive.google.com/file/d/customer-test/view";
const validData = {
  name: "Unit Test Customer",
  mobile: "9000000002",
  area: "Shambhuganj",
  products: ["ration", "produce"]
};

function createBackend() {
  const markers = new Map();
  const pdfs = [];
  const documentLines = [];
  const legacyMobiles = new Set();
  let failPdf = false;
  let tempTrashed = false;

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
      return { getUrl: () => pdfUrl };
    }
  };

  const context = {
    console: { error() {} },
    Utilities: {
      formatDate: () => "03 Dec 2026, 08:00 AM",
      getUuid: () => "12345678-abcd"
    },
    DocumentApp: {
      ParagraphHeading: { HEADING1: "heading1" },
      create: () => {
        documentLines.length = 0;
        return {
          getId: () => "temp-document",
          getBody: () => ({
            appendParagraph(text) {
              documentLines.push(text);
              return { setHeading() {} };
            },
            appendHorizontalRule() {}
          }),
          saveAndClose() {}
        };
      }
    },
    DriveApp: {
      getFolderById: () => folder,
      getFileById: () => ({
        getAs: () => ({ setName: name => ({ name, documentLines: [...documentLines] }) }),
        setTrashed: () => { tempTrashed = true; }
      })
    },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: text => ({ setMimeType: () => text })
    }
  };
  vm.createContext(context);
  vm.runInContext(source, context);

  return {
    markers,
    pdfs,
    legacyMobiles,
    setFailPdf: value => { failPdf = value; },
    wasTempTrashed: () => tempTrashed,
    submit(data) {
      return JSON.parse(context.doPost({ postData: { contents: JSON.stringify(data) } }));
    }
  };
}

async function run() {
  const backend = createBackend();
  const result = backend.submit(validData);
  assert.equal(result.status, "success");
  assert.equal(result.pdfUrl, pdfUrl);
  assert.equal(result.fileUrl, pdfUrl);
  assert.equal(backend.pdfs.length, 1);
  assert.equal(backend.markers.size, 1);
  assert.equal(backend.wasTempTrashed(), true);
  assert.ok(backend.pdfs[0].documentLines.some(line => line.includes("Unit Test Customer")));
  assert.ok(backend.pdfs[0].documentLines.some(line => line.includes("राशन / किराना")));

  assert.equal(backend.submit(validData).status, "duplicate");
  assert.equal(backend.pdfs.length, 1);

  const invalidValues = [
    null,
    { ...validData, name: " " },
    { ...validData, mobile: "123" },
    { ...validData, area: " " },
    { ...validData, products: [] },
    { ...validData, products: ["invalid"] },
    { ...validData, products: ["ration", "ration"] }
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
  assert.equal(failed.wasTempTrashed(), true);

  console.log("PASS: customer survey backend unit tests");
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
