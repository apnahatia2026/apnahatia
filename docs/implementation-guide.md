# Apna Hatiya: Implementation and Deployment Guide

# Git Hub Repo

- https://github.com/apnahatia2026/apnahatia

## Account and Google Apps Script URLs

- **Account and Google Drive:** `apnahatiya2026@gmail.com`
- **Partner Google Script:** <https://script.google.com/macros/s/AKfycbxR73pybHiteF9ZkjcMWbXubpnotwtEs1FCRnb6ztvRdnhm1s7C64Db7aAkaC1FG5VViA/exec>
- **Customer Survey Google Script:** <https://script.google.com/macros/s/AKfycbzrBYZ4uyPGltKT4YOgrqTEk1o1IJH7sGJ0V1IfER0sMBSV4MS5M51L8Es2cSvxv-Xf/exec>

This document is reverse-engineered from the current workspace implementation.
It replaces the original partner-only task specification. Local source behavior
and previously observed live behavior are distinguished below; a local file
change does not update GitHub Pages or an Apps Script deployment automatically.

## 1. Purpose and architecture

- Collect wholesale and supply partner applications, delivery-partner interest,
  and customer interest in home delivery.
- Launch location: Shambhuganj, initially covering a 10 km service area.
- Expansion: accept interest from other areas; delivery availability expands
  according to demand and the partner network. Registration is not a delivery
  confirmation.
- Frontend: static HTML with page-specific CSS and JavaScript in `assets`,
  hosted on GitHub Pages.
- Backend: two separate Google Apps Script Web Apps, each with its own `doPost`.
- Storage: PDFs in separate Google Drive folders, plus JSON mobile-number
  markers in the partner folder. Both backends consult the shared markers and
  search the folders for older records. See the limitations in section 6.
- Customer submission should not require Google sign-in. Private PDF viewing by
  an owner or authorized administrator can require sign-in.
- Delivery applicants self-confirm that their number is active on WhatsApp.
  OTP verification is not implemented; this does not verify ownership or
  whether the number has an active WhatsApp account.

## 2. File inventory

| File | Responsibility | Upload to GitHub Pages |
| --- | --- | --- |
| [index.html](../index.html) | Homepage entry point | Yes |
| [PartnerRegistration.html](../PartnerRegistration.html), [CustomerSurvey.html](../CustomerSurvey.html) | Legacy root URLs redirect to the corresponding pages | Yes |
| [pages/PartnerRegistration.html](../pages/PartnerRegistration.html) | Partner form markup | Yes |
| [pages/CustomerSurvey.html](../pages/CustomerSurvey.html) | Customer form markup | Yes |
| [pages/DeliveryPartnerRegistration.html](../pages/DeliveryPartnerRegistration.html) | Delivery-partner interest form | Yes |
| [assets/css](../assets/css) | Page-specific stylesheets | Yes |
| [assets/js](../assets/js) | Page-specific browser scripts and form endpoints | Yes |
| [assets/images/app-logo.png](../assets/images/app-logo.png) | Form-page logo | Yes |
| [backend/google-apps-script](../backend/google-apps-script) | Backend source deployed through Apps Script | No |
| [tests/unit](../tests/unit), [tests/integration](../tests/integration) | Local unit, integration and optional live tests | No |
| [scripts/run-tests.js](../scripts/run-tests.js), [package.json](../package.json) | Node.js test runner and commands | No |
| [.github/workflows](../.github/workflows) | CI tests and manually triggered website deployment | No |
| [implementation-guide.md](implementation-guide.md) | This documentation | No |

The [CNAME](../CNAME) file preserves the `apnahatiya.in` custom domain and must
remain at the GitHub Pages publishing root.

There is a package manifest for test commands, but no build step or external
package dependencies. Each main page loads its own stylesheet and script;
some inline event handlers remain in the HTML. Google Fonts are loaded remotely.
The homepage additionally loads an Elfsight widget. The tests use Node.js
built-in modules and need no package installation.

## 3. Homepage behavior and visual hierarchy

The homepage contains, in order:

1. Blue brand header with Hindi/English toggle and a search-styled link.
2. Location strip stating that the launch starts in Shambhuganj while other
   areas are welcome.
3. Ration, vegetables, medicine and COD category tiles.
4. Launch-hub diagram and expansion information.
5. Wholesale partner card, linking to `pages/PartnerRegistration.html`.
6. EV delivery-partner card, linking to `pages/DeliveryPartnerRegistration.html`.
7. Customer offer/survey card, linking to `pages/CustomerSurvey.html`.
8. WhatsApp channel/support card.
9. Footer with About, Privacy Policy and Terms controls.

The search-styled link and category tiles navigate to the customer offer section;
they do not perform a product search or open a shopping catalogue.

Cards have consistent widths, spacing and 14 px corner radii. Homepage buttons
have 10 px corner radii and 14 px text. Partner registration is the solid-blue
primary action (`#1D4ED8`); survey and WhatsApp actions use blue outlines.
The partner card retains a pale-blue gradient to emphasize its priority.

Expansion copy mentions Asarganj, Tarapur, Amarpur, Sultanganj, Khesar, Banka and
other areas. These are invitations to register or express interest, not claims
that delivery is already operational in every location.

The offer copy specifies a Rs. 100 coupon on a first order of at least Rs. 499.
There is no automatic coupon issuance or order-processing implementation.

## 4. Partner registration

### Form and validation

The page uses the site's brand header/footer styling, light-gray input backgrounds
(`#F1F3F5`), Hindi/English labels, a back button and a Step 1/1 badge.
The submit button uses `#1877F2`. The back button uses browser history, with
`index.html` as the fallback when there is no previous history entry.

| JSON key | Input | Validation |
| --- | --- | --- |
| `name` | Shopkeeper/operator name | Required; maximum 120 characters; backend trims and rejects blank names |
| `mobile` | WhatsApp/mobile number, sent as a string | Required; exactly 10 ASCII digits |
| `businessType` | Required select | Must match the backend business-type allowlist |
| `area` | Required select | Must match the backend area allowlist |
| `declaration` | Required checkbox | Backend requires boolean `true` |

Business types:

| Value | Hindi label |
| --- | --- |
| `grocery` | किराना / राशन दुकान |
| `produce` | सब्जी / फल दुकान |
| `medical` | मेडिकल स्टोर |
| `wholesale` | थोक विक्रेता |
| `warehouse` | गोदाम / मिनी-वेयरहाउस |
| `other` | अन्य |

Areas, in dropdown order:

| Value | English label | Hindi label |
| --- | --- | --- |
| `shambhuganj-market` | Shambhuganj Bazar | शंभूगंज बाजार |
| `asarganj` | Asarganj | असरगंज |
| `tarapur` | Tarapur | तारापुर |
| `amarpur` | Amarpur | अमरपुर |
| `sultanganj` | Sultanganj | सुल्तानगंज |
| `khesar` | Khesar | खेसर |
| `banka` | Banka | बांका |

Defaults are `grocery` and `shambhuganj-market`. The partner dropdown currently
has no free-text or "other area" option, despite the broader homepage invitation.

Declaration:

> मैं प्रमाणित करता हूँ कि मेरे पास वैध व्यावसायिक स्थान / गोदाम उपलब्ध है और विवरण सही है।

### Request and response contract

Configured endpoint:

```text
https://script.google.com/macros/s/AKfycbxR73pybHiteF9ZkjcMWbXubpnotwtEs1FCRnb6ztvRdnhm1s7C64Db7aAkaC1FG5VViA/exec
```

Example request:

```json
{
  "name": "E2E TEST ONLY - Partner",
  "mobile": "0000000000",
  "businessType": "wholesale",
  "area": "banka",
  "declaration": true
}
```

The mobile number above is synthetic test data, not a contact number.

The browser intercepts submission and sends `fetch` with:

- Method: `POST`
- Header: `Content-Type: text/plain;charset=utf-8`
- Body: `JSON.stringify(payload)`

This content type avoids the JSON content-type preflight, but deployment access,
redirects and browser CORS rules must still permit the response to be read.
Do not use `mode: "no-cors"`: an opaque response cannot confirm PDF creation.

The submit button is disabled and a spinner is shown during the request.
The form resets after an HTTP-success response whose JSON `status` is `success`.
The receipt link is shown only when `fileUrl` is an HTTPS `drive.google.com` URL.
On failure, the page logs the error, shows localized feedback and retains values.
The partner form currently has no explicit request timeout.

The partner and customer scripts attempt a cross-form duplicate check. If a
match is found, the backend returns `status: "duplicate"` and the browser
displays localized feedback without resetting the form. See section 6 for
important reliability limitations.

Expected backend success:

```json
{
  "status": "success",
  "fileUrl": "https://drive.google.com/file/d/FILE_ID/view"
}
```

### PDF generation

[PartnerGeneration.gs](../backend/google-apps-script/PartnerGeneration.gs):

1. Parses and validates the incoming payload.
2. Maps business and area identifiers to Hindi labels.
3. Formats a server timestamp using the Apps Script project's time zone.
4. Generates an HTML receipt with name, mobile, business type, area and timestamp.
5. Escapes HTML values, converts the blob to PDF and stores it in folder
   `1Bvx3A3R5FEA-4SFAlf0Pt0imyvMNonY-`.
6. Returns `status` and `fileUrl` as JSON.

Filename: `Partner_<SanitizedName>_<Mobile>.pdf`.
The sanitized name is limited to 80 characters. Filenames are not unique per
submission; Google Drive can contain multiple files with the same name.
The declaration is validated but is not printed in the current receipt.
This script does not create a temporary Google Doc or enable public sharing.

### Delivery-partner interest

The delivery form posts to the same partner Apps Script endpoint, using
`registrationType: "delivery"`. It collects the applicant's name, 10-digit
mobile, city/village/service area, vehicle type, availability, vehicle ownership
status and optional preferred days/hours. Applicants must confirm that their
number is active on WhatsApp and that the team may contact them; no OTP or
document upload is requested. The team follows up manually.

- `toto`: scheduled delivery; availability `morning`, `evening` or `both`.
  Applicants who own an EV Toto can optionally enter its vehicle number
  (up to 40 characters); it is included in the PDF.
- `scooter`: quick delivery; availability `fullTime`, `partTime` or `weekends`.
- Vehicle status: `own`, `purchase` or `assistance`.

The backend validates these values, creates a `delivery` mobile marker in the
shared partner folder and saves a `DeliveryPartner_<SanitizedName>_<Mobile>.pdf`
in the [delivery-partner folder](https://drive.google.com/drive/u/0/folders/1FiXeyPHCL_AQ2-pQEUptNC7pAVnluXMx)
(`1FiXeyPHCL_AQ2-pQEUptNC7pAVnluXMx`). The form requires a successful JSON response with a valid Drive receipt
URL; it shows confirmation without displaying the receipt link. Duplicate and
error responses retain the applicant's details. The 45-second client timeout
does not cancel backend execution. This is an expression of interest, not
confirmation of work or earnings.

## 5. Customer survey

The customer page uses matching brand styling, Hindi/English form text, a back
button and a Step 1/1 badge. It explains PDF storage before submission.
The form is an expression of interest, not an order or delivery confirmation.

| JSON key | Input | Validation |
| --- | --- | --- |
| `name` | Customer name | Required; trimmed; maximum 120 characters |
| `mobile` | WhatsApp/mobile number, sent as a string | Required; exactly 10 ASCII digits |
| `area` | Free-text village/area | Required; trimmed; maximum 200 characters |
| `products` | Checkbox selections | At least one of the three allowed values; backend rejects duplicates |

Product values are `ration` (राशन / किराना), `produce` (सब्जियां / फल) and
`medicines` (दवाइयां). Multiple selections are supported.
Unlike the partner form, the customer area is not restricted to a dropdown.

Configured endpoint:

```text
https://script.google.com/macros/s/AKfycbzrBYZ4uyPGltKT4YOgrqTEk1o1IJH7sGJ0V1IfER0sMBSV4MS5M51L8Es2cSvxv-Xf/exec
```

Example request:

```json
{
  "name": "E2E TEST ONLY - Customer",
  "mobile": "0000000000",
  "area": "E2E TEST ONLY - Shambhuganj Bazar",
  "products": ["ration", "produce", "medicines"]
}
```

Submission uses the same POST/content-type convention as the partner form.
During submission, the inputs and submit button are disabled and a spinner is
shown. An `AbortController` stops waiting after 45 seconds. This does not cancel
Apps Script execution: a PDF may still be saved after a timeout.

Success requires HTTP success, JSON `status: "success"` and an HTTPS Drive URL
in `pdfUrl` or `fileUrl`. The form then resets and displays confirmation.
No PDF link is displayed to the customer. Failures retain the entered data and
show that submission could not be confirmed, with a support contact.

### PDF generation

[CustomerSurvey.gs](../backend/google-apps-script/CustomerSurvey.gs):

1. Parses the JSON and validates all four fields.
2. Formats timestamp and display date in `Asia/Kolkata`.
3. Creates a temporary Google Doc containing all customer details, product labels
   and a note that the survey is not an order confirmation.
4. Converts it to PDF and stores it in folder
   `1rxyVmXQuokxE2--28Asej9aucimWWv4v`.
5. Returns `status`, `pdfUrl`, `fileUrl` and `fileName`.
6. Attempts to trash the temporary Doc in `finally`, including after PDF-storage
   failures. Cleanup failures are logged separately.

Filename:
`CustomerSurvey_<SanitizedName>_<yyyy-MM-dd_HH-mm-ss>_<8-character-UUID-prefix>.pdf`.

The source does not enable public sharing. Existing folder permissions still
apply; not calling `setSharing` alone does not override a broadly shared folder.

## 6. Apps Script deployment and access

The two scripts must be deployed in separate Apps Script projects. Do not paste
both into one project: each defines its own `doPost(e)`.

For each project:

1. Replace the old backend code with the complete matching local `.gs` file.
   The editor filename can remain `Code.gs`; its contents are what matter.
2. Ensure the deployment owners can read the partner, customer and delivery
   Drive folders and write to the partner folder for markers. The partner
   script also needs write access to the delivery folder, and the customer
   script needs write access to its PDF folder and permission to create and
   trash temporary Google Docs. Missing folder access can prevent submissions.
3. For the partner project, set the project time zone to `Asia/Kolkata` if IST
   receipt timestamps are required.
4. Save, then open **Deploy > Manage deployments > Edit**.
5. Choose **New version** of the existing deployment.
6. Configure **Execute as: Me** and **Who has access: Anyone** where permitted.
7. Deploy and authorize the requested services as the owner.

Updating an existing deployment preserves its `/exec` URL. If a new deployment
is created instead, update `SCRIPT_URL` in the matching file under
`assets/js/` and publish that frontend change too.

Customers should not authorize Apps Script or sign in just to submit. Owners
authorize the backend. Viewing PDFs is a separate permission decision; keep
personal-data PDFs restricted to the owner/authorized administrators rather than
enabling `ANYONE_WITH_LINK` for convenience.

Both backends return JSON `status: "error"` on caught failures; callers must
inspect the JSON status, not just HTTP status.
None of the forms sends WhatsApp messages, emails or coupons automatically.
There is no OTP verification or bot protection.

### Duplicate-check behavior and limitations

After validation, each backend looks for `AhRegistration_<Mobile>.json` in the
partner folder. The marker contains `type`, `mobile`, and `registeredAt`. If
there is no marker, it searches the full text of files in all three folders for the
mobile number. A match produces `status: "duplicate"` with a
`registrationType`; all three forms retain the entered data and show feedback.

If no match is found, the backend creates the marker before generating the PDF.
On a caught error it attempts to trash the marker; marker-cleanup failures are
logged. The customer script separately attempts to trash its temporary Doc.
Both backends need access to the shared marker folder and to all three folders for
the historical search. Markers contain personal data and inherit the folder's
permissions.

**This is best-effort duplicate detection, not a uniqueness guarantee:**

- Checking and creating a Drive file are separate operations without a shared
  lock. Concurrent requests, including across the two Apps Script projects,
  can both pass the check and create duplicate markers and PDFs.
- Historical search relies on Drive full-text indexing, not an exact structured
  mobile index. Indexing delays, missing indexed text or matches in unrelated
  files can cause missed or incorrect results.
- If a marker cannot be parsed, the code logs the error and returns a duplicate
  with type `unknown`. A failed cleanup can leave a marker that blocks a retry.
- The mobile number is not verified; an applicant can enter another person's
  number. A network timeout does not prove that the backend failed to save.

Do not treat the current implementation as atomic idempotency or as proof that
all existing duplicates will be found. Deploy both updated `.gs` files and
publish all three forms and their JavaScript together; updating only one backend
leaves the cross-form check incomplete. Check Drive before retrying uncertain
submissions.

## 7. GitHub Pages publishing

Repository supplied by the owner:
<https://github.com/apnahatia2026/apnahatia>

Custom domain: <https://apnahatiya.in/>

Recommended branch workflow:

1. Authenticate with GitHub using `gh auth login` and confirm that the account
   has permission to push and open pull requests.
2. Fetch the latest `main` and make changes on a feature branch, not directly on
   `main`. Review the changes with `git status` and `git diff`.
3. Run `npm test`. Commit the intended changes, including `index.html`, the
   `pages` and `assets` directories, and the two legacy redirect files as
   applicable. Keep the directory paths intact and preserve `CNAME` and filename
   capitalization. `package.json` is used for development tests.
4. Push the feature branch and open a pull request targeting `main`. The **Test**
   workflow runs `npm test` for pull requests. Review the full diff and required
   checks; merge only when ready.
5. Deploy and authorize compatible Apps Script versions separately as described
   in section 6. Confirm both project owners can access the required folders.
6. Manually run **Actions > Deploy website > Run workflow**, select `main`, and
   check the confirmation box only when the Apps Script versions are compatible
   and the website is approved for production. The workflow tests again, builds
   a website-only artifact and deploys it to the `github-pages` environment.
7. Wait for the deployment to finish successfully, then hard-refresh and test the
   public URLs below.

This local workspace is linked to `origin` and has a
`feature/delivery-partner-registration` branch based on `origin/main`.
Fetching a branch does not update a deployed Apps Script web app.

Before using this workflow, an authorized repository owner must set **Settings >
Pages > Build and deployment > Source** to **GitHub Actions**. The workflow must
first exist on the default branch. Configure required reviewers on the
`github-pages` environment if a separate approval is desired and the repository
plan supports it. The confirmation checkbox is an operator attestation, not an
automatic check of Apps Script versions or Drive access.

If Pages is still configured to deploy from a branch, merging to that branch
may publish the site independently of this manual workflow. Check and change
the Pages source before relying on manual release control; do not change DNS.

A feature branch does not automatically receive a GitHub Pages preview URL.
Also, deploying Apps Script changes the live backend immediately, independently
of the GitHub branch or pull request. Coordinate backend and frontend contracts.
GitHub Actions cannot prompt for Google sign-in mid-run, and these workflows do
not deploy Apps Script or store Google credentials. Google login and Apps Script
authorization are required in the browser when the owner performs section 6.
GitHub login and repository permissions are needed to push, configure Pages,
open or merge the pull request, and run the website release. Never put tokens or
Google credentials in the repository or chat.

Public pages:

- <https://apnahatiya.in/>
- <https://apnahatiya.in/pages/PartnerRegistration.html>
- <https://apnahatiya.in/pages/CustomerSurvey.html>
- <https://apnahatiya.in/pages/DeliveryPartnerRegistration.html>

The old `/PartnerRegistration.html` and `/CustomerSurvey.html` URLs redirect to
the matching pages. The JavaScript redirects preserve query strings and
fragments; the HTML refresh fallback navigates to the page when JavaScript is
disabled.

## 8. Verification and known findings

### Automated local tests

From the project directory, with Node.js 18 or later:

```powershell
node .\scripts\run-tests.js
```

Or run the same suite using:

```powershell
npm test
```

The unit tests cover both backends' successful submissions, validation,
sequential duplicates, mocked legacy matches and failure cleanup. Integration
tests exercise sequential cross-form duplicate checks with shared mocks, a
mocked partner form/backend flow, and delivery form submission and feedback.
They do not exercise the customer UI in a browser,
concurrent submissions, real Drive indexing or the deployed services. The
in-memory mocks do not create Drive files.

After deploying the partner script, optionally run:

```powershell
npm run test:live
```

This first runs the local partner checks, then sends a synthetic partner
submission with mobile `0000000000` to the endpoint configured in the local
partner JavaScript. On success it creates a real PDF and, on the updated backend,
an `AhRegistration_0000000000.json` marker. It checks the response contract,
but cannot inspect the private PDF or prove the published website is current.
As an authorized owner, inspect and remove the test PDF and marker when finished.
Existing markers or indexed test PDFs can cause a duplicate response on a
subsequent run; review them before testing again. If the request times out,
files may still be created; check Drive before retrying.

### Previously observed live test: 1 December 2026

Live submissions were made through the local HTML forms using clearly labeled
synthetic names and mobile `0000000000`. This verified those local pages against
the configured endpoints, not the subsequently published custom-domain site.

- Customer: endpoint returned success, both PDF URL fields and the expected
  timestamped filename. The form reset. PDF contents could not be inspected
  because Drive required sign-in.
- Partner: endpoint returned success and `pdfUrl`, but its generated PDF visibly
  contained `undefined` values. It used the older contract (`firm`, `owner`,
  `phone`, `category`, `location`, optional `gst`) instead of the current form's
  payload. The older PDF was publicly viewable.
- A later test returned the current `fileUrl` response after redeployment, but
  the private PDF contents could not be inspected without signing in.
- The partner frontend reads `fileUrl`, not the legacy `pdfUrl`. An older backend
  can therefore show a success message without a receipt link. Do not treat that
  message alone as proof that the PDF contains the right details.
- The homepage Elfsight widget previously reported `APP_VIEWS_LIMIT_REACHED`.
  This external widget issue is separate from the form/PDF flows.

### Release acceptance checklist

- [ ] Homepage partner card appears before customer survey, with correct links.
- [ ] Logo and all four pages load from the custom domain with exact filenames.
- [ ] Hindi/English form labels and homepage expansion copy switch correctly.
- [ ] Mobile and desktop layouts have no horizontal overflow.
- [ ] Partner has all seven area values and all six business types.
- [ ] Missing required values and invalid mobile numbers cannot submit.
- [ ] Customer requires at least one product and permits multiple selections.
- [ ] Delivery form switches availability for EV Toto and EV scooter, accepts
      vehicle status and self-confirmed WhatsApp details, and requires no OTP.
- [ ] Test live submission without Google sign-in, preferably in a private window.
- [ ] Check success feedback, form reset and failure-state value preservation.
- [ ] Check duplicate feedback in all three forms using an authorized test record.
- [ ] Inspect each test PDF as an authorized owner: correct name, mobile, area,
      selected category/products and timestamp; no `undefined` fields.
- [ ] Verify PDFs are in their intended folders with appropriate access.
- [ ] Verify customer temporary Docs are trashed after successful submissions.

Real endpoint tests create actual Drive files. Label synthetic submissions
clearly, do not use real people's details, and have the owner remove test PDFs
and markers when no longer needed. Mocks do not replace browser, live
PDF-content, indexing or permissions checks.
