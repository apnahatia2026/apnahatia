const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..", "..");
const scriptSource = fs.readFileSync(
  path.join(root, "assets", "js", "partner-registration.js"),
  "utf8"
);
const backendSource = fs.readFileSync(
  path.join(root, "backend", "google-apps-script", "PartnerGeneration.gs"),
  "utf8"
);
const testData = {
  name: "TEST ONLY - Please Delete",
  mobile: "0000000000",
  businessType: "wholesale",
  area: "banka",
  declaration: true
};
const testUrl = "https://drive.google.com/file/d/test/view";

function createBackend() {
  const saved = [];
  const markerFiles = new Map();
  function markerFile(name, contents) {
    markerFiles.set(name, contents);
    return {
      getBlob() {
        return { getDataAsString: () => markerFiles.get(name) };
      },
      setTrashed() {
        markerFiles.delete(name);
      }
    };
  }
  const context = {
    console: { error() {} },
    Session: { getScriptTimeZone: () => "Asia/Kolkata" },
    Utilities: {
      formatDate: () => "01 Dec 2026, 11:31 PM",
      newBlob(html, contentType, fileName) {
        return {
          getAs(type) {
            assert.equal(type, "application/pdf");
            return {
              setName(name) {
                return { html, contentType, fileName, name };
              }
            };
          }
        };
      }
    },
    DriveApp: {
      getFolderById() {
        return {
          getFilesByName(name) {
            let consumed = false;
            return {
              hasNext: () => !consumed && markerFiles.has(name),
              next() {
                consumed = true;
                return markerFile(name, markerFiles.get(name));
              }
            };
          },
          searchFiles() {
            return { hasNext: () => false };
          },
          createFile(blob, contents, mimeType) {
            if (typeof blob === "string") {
              assert.equal(mimeType, "application/json");
              return markerFile(blob, contents);
            }
            saved.push(blob);
            return { getUrl: () => testUrl };
          }
        };
      }
    },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: text => ({ setMimeType: () => text })
    }
  };
  vm.createContext(context);
  vm.runInContext(backendSource, context, { filename: "PartnerGeneration.gs" });
  return {
    saved,
    submit(data) {
      return JSON.parse(context.doPost({ postData: { contents: JSON.stringify(data) } }));
    }
  };
}

function createForm(fetchRequest) {
  const errors = [];
  const label = { textContent: "" };
  const form = {
    resets: 0,
    addEventListener(event, handler) {
      assert.equal(event, "submit");
      this.submit = handler;
    },
    reset() { this.resets++; }
  };
  const button = {
    disabled: false,
    classList: { add() {}, remove() {} },
    setAttribute() {},
    removeAttribute() {},
    querySelector: () => label
  };
  const message = {
    className: "",
    textContent: "",
    children: [],
    appendChild(child) { this.children.push(child); }
  };
  const elements = {
    "partner-registration-form": form,
    "partner-name": { value: "  " + testData.name + "  " },
    "partner-mobile": { value: testData.mobile },
    "business-type": { value: testData.businessType },
    "operation-area": { value: testData.area },
    declaration: { checked: true },
    "submit-button": button,
    "form-message": message
  };
  const context = {
    URL,
    console: { error: (...args) => errors.push(args) },
    document: {
      getElementById(id) {
        assert.ok(elements[id], "Unexpected element: " + id);
        return elements[id];
      },
      createElement: tag => ({ tagName: tag })
    },
    fetch: fetchRequest
  };
  vm.createContext(context);
  vm.runInContext(scriptSource, context, { filename: "assets/js/partner-registration.js" });
  return {
    form, button, message, errors,
    async submit() {
      let prevented = false;
      await form.submit({
        currentTarget: form,
        preventDefault() { prevented = true; }
      });
      assert.ok(prevented, "Form must handle submission");
      assert.equal(button.disabled, false, "Submit button must be re-enabled");
    }
  };
}

function checkRequest(options) {
  assert.equal(options.method, "POST");
  assert.match(options.headers["Content-Type"], /^text\/plain/i);
  assert.deepEqual(JSON.parse(options.body), testData);
}

async function localTests() {
  const backend = createBackend();
  const form = createForm(async (url, options) => {
    checkRequest(options);
    const result = backend.submit(JSON.parse(options.body));
    return { ok: true, json: async () => result };
  });
  await form.submit();
  assert.equal(form.errors.length, 0, "Valid form submission failed");
  assert.equal(form.form.resets, 1, "Successful submission should reset the form");
  assert.match(form.message.className, /\bsuccess\b/);
  assert.ok(form.message.children.some(child => child.href === testUrl), "Receipt link missing");
  assert.equal(backend.saved.length, 1);
  assert.equal(backend.submit(testData).status, "duplicate", "Repeated mobile must be rejected");
  assert.equal(backend.saved.length, 1, "Duplicate submission must not create another PDF");
  const html = backend.saved[0].html;
  for (const value of [testData.name, testData.mobile, "थोक विक्रेता", "बांका", "01 Dec 2026, 11:31 PM"]) {
    assert.ok(html.includes(value), "Receipt missing: " + value);
  }
  assert.doesNotMatch(html, /\bundefined\b/);

  for (const invalid of [
    { ...testData, name: " " },
    { ...testData, mobile: "123" },
    { ...testData, businessType: "invalid" },
    { ...testData, area: "invalid" },
    { ...testData, declaration: false }
  ]) {
    assert.equal(backend.submit(invalid).status, "error");
  }
  assert.equal(backend.saved.length, 1, "Invalid submissions must not create PDFs");

  const escaped = createBackend();
  assert.equal(escaped.submit({ ...testData, name: '<Test & "Partner">' }).status, "success");
  assert.ok(escaped.saved[0].html.includes("&lt;Test &amp; &quot;Partner&quot;&gt;"));

  const failedForm = createForm(async () => ({ ok: false }));
  await failedForm.submit();
  assert.equal(failedForm.errors.length, 1);
  assert.equal(failedForm.form.resets, 0, "Failed submission must retain form values");
  assert.match(failedForm.message.className, /\berror\b/);
  console.log("PASS: local form, backend, receipt contents, validation and failure handling");
}

async function liveTest() {
  assert.equal(typeof fetch, "function", "Live check requires Node.js 18 or later");
  let result;
  const form = createForm(async (url, options) => {
    checkRequest(options);
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(60000) });
    result = await response.clone().json();
    const receiptUrl = result.fileUrl || result.pdfUrl;
    if (receiptUrl) console.log("Test PDF (please delete): " + receiptUrl);
    return response;
  });
  await form.submit();
  assert.equal(form.errors.length, 0, "Live submission failed or could not be confirmed");
  assert.equal(result.status, "success");
  assert.equal(typeof result.fileUrl, "string", "Deployment does not return the expected fileUrl; check its version");
  const receipt = new URL(result.fileUrl);
  assert.equal(receipt.protocol, "https:");
  assert.equal(receipt.hostname, "drive.google.com");
  assert.equal(form.form.resets, 1);
  assert.ok(form.message.children.some(child => child.href === receipt.href), "Receipt link missing");
  console.log("PASS: deployed endpoint accepts the local form and returns a receipt link");
  console.log("MANUAL CHECK: sign in, inspect the PDF for all test fields and no undefined values, then delete it.");
}

async function main() {
  const args = process.argv.slice(2);
  assert.ok(args.length === 0 || (args.length === 1 && args[0] === "--live"), "Usage: node tests\\integration\\partner-registration.test.js [--live]");
  await localTests();
  if (args[0] === "--live") {
    console.log("LIVE CHECK: creating a synthetic PDF in the configured partner Drive folder.");
    await liveTest();
  }
}

main().catch(error => {
  console.error("FAIL:", error.message);
  process.exitCode = 1;
});
