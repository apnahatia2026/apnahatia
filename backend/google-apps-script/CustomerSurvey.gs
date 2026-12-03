// Deploy in a separate Apps Script project, not alongside the partner doPost.
const CUSTOMER_SURVEY_FOLDER_ID = "1rxyVmXQuokxE2--28Asej9aucimWWv4v";
const REGISTRATION_INDEX_FOLDER_ID = "1Bvx3A3R5FEA-4SFAlf0Pt0imyvMNonY-";
const PARTNER_REGISTRATION_FOLDER_ID = REGISTRATION_INDEX_FOLDER_ID;
const DELIVERY_PARTNER_FOLDER_ID = "1FiXeyPHCL_AQ2-pQEUptNC7pAVnluXMx";

const CUSTOMER_PRODUCT_LABELS = {
  ration: "राशन / किराना",
  produce: "सब्जियां / फल",
  medicines: "दवाइयां"
};

function doPost(e) {
  let temporaryDocumentId = "";
  let registrationMarker = null;

  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("Missing customer survey payload.");
    }

    const data = JSON.parse(e.postData.contents);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Invalid customer survey payload.");
    }

    const name = typeof data.name === "string" ? data.name.trim() : "";
    const mobile = typeof data.mobile === "string" ? data.mobile.trim() : "";
    const area = typeof data.area === "string" ? data.area.trim() : "";

    if (!name || name.length > 120) {
      throw new Error("A customer name of up to 120 characters is required.");
    }
    if (!/^[0-9]{10}$/.test(mobile)) {
      throw new Error("A 10-digit mobile number is required.");
    }
    if (!area || area.length > 200) {
      throw new Error("A village or area of up to 200 characters is required.");
    }
    if (
      !Array.isArray(data.products) ||
      data.products.length < 1 ||
      data.products.length > 3 ||
      !data.products.every(function (product) {
        return typeof product === "string" &&
          Object.prototype.hasOwnProperty.call(CUSTOMER_PRODUCT_LABELS, product);
      }) ||
      new Set(data.products).size !== data.products.length
    ) {
      throw new Error("Select one or more valid product categories without duplicates.");
    }

    const indexFolder = DriveApp.getFolderById(REGISTRATION_INDEX_FOLDER_ID);
    const existingRegistration = getExistingRegistration(indexFolder, mobile);
    if (existingRegistration) {
      return customerSurveyJson({
        status: "duplicate",
        registrationType: existingRegistration.type
      });
    }

    registrationMarker = createRegistrationMarker(indexFolder, mobile, "survey");
    const folder = DriveApp.getFolderById(CUSTOMER_SURVEY_FOLDER_ID);
    const now = new Date();
    const timestamp = Utilities.formatDate(now, "Asia/Kolkata", "yyyy-MM-dd_HH-mm-ss");
    const displayDate = Utilities.formatDate(now, "Asia/Kolkata", "dd MMM yyyy, hh:mm a");
    const cleanName = name
      .replace(/[^a-zA-Z0-9\u0900-\u097F_-]/g, "_")
      .substring(0, 80);
    const fileName = "CustomerSurvey_" + cleanName + "_" + timestamp +
      "_" + Utilities.getUuid().substring(0, 8);

    const document = DocumentApp.create(fileName);
    temporaryDocumentId = document.getId();
    const body = document.getBody();

    body.appendParagraph("APNA HATIYA - CUSTOMER SURVEY")
      .setHeading(DocumentApp.ParagraphHeading.HEADING1);
    body.appendParagraph("ग्राहक सर्वे - गाँव का बाजार, अब आपके द्वार!");
    body.appendParagraph("Submitted On / जमा करने का समय: " + displayDate + " IST");
    body.appendHorizontalRule();
    body.appendParagraph("Customer Name / ग्राहक का नाम: " + name);
    body.appendParagraph("Mobile / WhatsApp / मोबाइल: " + mobile);
    body.appendParagraph("Village / Area / गाँव या क्षेत्र: " + area);
    body.appendParagraph("Products Needed / आवश्यक सामान:");

    data.products.forEach(function (product) {
      body.appendParagraph("• " + CUSTOMER_PRODUCT_LABELS[product]);
    });

    body.appendHorizontalRule();
    body.appendParagraph("यह ग्राहक की रुचि का सर्वे है, ऑर्डर या डिलीवरी की पुष्टि नहीं है।");
    document.saveAndClose();

    const documentFile = DriveApp.getFileById(temporaryDocumentId);
    const pdfBlob = documentFile.getAs("application/pdf").setName(fileName + ".pdf");
    const pdfFile = folder.createFile(pdfBlob);

    // Keep customer information non-public; folder permissions still apply.
    return customerSurveyJson({
      status: "success",
      pdfUrl: pdfFile.getUrl(),
      fileUrl: pdfFile.getUrl(),
      fileName: fileName + ".pdf"
    });
  } catch (error) {
    if (registrationMarker) {
      try {
        registrationMarker.setTrashed(true);
      } catch (markerCleanupError) {
        console.error("Customer survey registration marker cleanup failed:", markerCleanupError);
      }
    }
    console.error("Customer survey submission failed:", error);
    return customerSurveyJson({
      status: "error",
      message: "सर्वे सुरक्षित नहीं हो सका। कृपया विवरण जाँचकर कुछ देर बाद पुनः प्रयास करें।"
    });
  } finally {
    if (temporaryDocumentId) {
      try {
        DriveApp.getFileById(temporaryDocumentId).setTrashed(true);
      } catch (cleanupError) {
        console.error("Customer survey temporary document cleanup failed:", cleanupError);
      }
    }
  }
}

function getExistingRegistration(folder, mobile) {
  const matches = folder.getFilesByName(registrationMarkerName(mobile));
  if (!matches.hasNext()) {
    const legacyFolders = [
      DriveApp.getFolderById(PARTNER_REGISTRATION_FOLDER_ID),
      DriveApp.getFolderById(CUSTOMER_SURVEY_FOLDER_ID),
      DriveApp.getFolderById(DELIVERY_PARTNER_FOLDER_ID)
    ];
    for (let i = 0; i < legacyFolders.length; i++) {
      if (legacyFolders[i].searchFiles("fullText contains '" + mobile + "'").hasNext()) {
        return { type: "legacy" };
      }
    }
    return null;
  }

  try {
    return JSON.parse(matches.next().getBlob().getDataAsString());
  } catch (error) {
    console.error("Registration marker could not be read:", error);
    return { type: "unknown" };
  }
}

function createRegistrationMarker(folder, mobile, type) {
  return folder.createFile(
    registrationMarkerName(mobile),
    JSON.stringify({
      type: type,
      mobile: mobile,
      registeredAt: new Date().toISOString()
    }),
    "application/json"
  );
}

function registrationMarkerName(mobile) {
  return "AhRegistration_" + mobile + ".json";
}

function customerSurveyJson(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
