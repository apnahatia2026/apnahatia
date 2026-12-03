const TARGET_FOLDER_ID = "1Bvx3A3R5FEA-4SFAlf0Pt0imyvMNonY-";
const REGISTRATION_INDEX_FOLDER_ID = TARGET_FOLDER_ID;
const CUSTOMER_SURVEY_FOLDER_ID = "1rxyVmXQuokxE2--28Asej9aucimWWv4v";
const DELIVERY_PARTNER_FOLDER_ID = "1FiXeyPHCL_AQ2-pQEUptNC7pAVnluXMx";

const BUSINESS_TYPE_LABELS = {
  grocery: "किराना / राशन दुकान",
  produce: "सब्जी / फल दुकान",
  medical: "मेडिकल स्टोर",
  wholesale: "थोक विक्रेता",
  warehouse: "गोदाम / मिनी-वेयरहाउस",
  other: "अन्य"
};

const AREA_LABELS = {
  "shambhuganj-market": "शंभूगंज बाजार",
  asarganj: "असरगंज",
  tarapur: "तारापुर",
  amarpur: "अमरपुर",
  sultanganj: "सुल्तानगंज",
  khesar: "खेसर",
  banka: "बांका"
};

const DELIVERY_VEHICLES = {
  toto: "EV टोटो (सुबह / शाम निर्धारित डिलीवरी)",
  scooter: "EV स्कूटर (त्वरित डिलीवरी)"
};
const DELIVERY_AVAILABILITY = {
  toto: { morning: "सुबह", evening: "शाम", both: "सुबह और शाम" },
  scooter: { fullTime: "पूरा दिन", partTime: "कुछ घंटे", weekends: "शनिवार / रविवार" }
};
const DELIVERY_VEHICLE_STATUS = {
  own: "अपना EV है",
  purchase: "EV खरीदने की योजना है",
  assistance: "किराए / खरीद की जानकारी चाहिए"
};

function doPost(e) {
  let registrationMarker = null;

  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("Missing registration payload.");
    }

    const data = JSON.parse(e.postData.contents);
    const name = typeof data.name === "string" ? data.name.trim() : "";
    const mobile = typeof data.mobile === "string" ? data.mobile.trim() : "";
    const businessType = data.businessType;
    const area = data.area;
    const isDelivery = data.registrationType === "delivery";

    if (!name || name.length > 120) {
      throw new Error("Invalid partner name.");
    }
    if (!/^[0-9]{10}$/.test(mobile)) {
      throw new Error("Invalid mobile number.");
    }
    if (isDelivery) {
      if (!Object.prototype.hasOwnProperty.call(DELIVERY_VEHICLES, data.vehicleType) ||
          !Object.prototype.hasOwnProperty.call(DELIVERY_AVAILABILITY[data.vehicleType], data.availability) ||
          !Object.prototype.hasOwnProperty.call(DELIVERY_VEHICLE_STATUS, data.vehicleStatus)) {
        throw new Error("Invalid delivery preference.");
      }
      if (typeof area !== "string" || !area.trim() || area.trim().length > 200 ||
          typeof data.scheduleDetails !== "string" || data.scheduleDetails.trim().length > 200 ||
          data.whatsappConfirmed !== true) {
        throw new Error("Invalid delivery contact or availability details.");
      }
      if (data.vehicleNumber !== undefined &&
          (typeof data.vehicleNumber !== "string" ||
           data.vehicleNumber.trim().length > 40 ||
           (data.vehicleNumber.trim() && (data.vehicleType !== "toto" || data.vehicleStatus !== "own")))) {
        throw new Error("Invalid delivery vehicle number.");
      }
    } else {
      if (data.registrationType !== undefined) {
        throw new Error("Invalid registration type.");
      }
      if (!Object.prototype.hasOwnProperty.call(BUSINESS_TYPE_LABELS, businessType)) {
        throw new Error("Invalid business type.");
      }
      if (!Object.prototype.hasOwnProperty.call(AREA_LABELS, area)) {
        throw new Error("Invalid operation area.");
      }
      if (data.declaration !== true) {
        throw new Error("Partner declaration is required.");
      }
    }

    const indexFolder = DriveApp.getFolderById(REGISTRATION_INDEX_FOLDER_ID);
    const existingRegistration = getExistingRegistration(indexFolder, mobile);
    if (existingRegistration) {
      return jsonResponse({
        status: "duplicate",
        registrationType: existingRegistration.type
      });
    }

    registrationMarker = createRegistrationMarker(
      indexFolder,
      mobile,
      isDelivery ? "delivery" : "partner"
    );

    const submittedAt = Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone(),
      "dd MMM yyyy, hh:mm a"
    );
    const safeName = name
      .replace(/[\\/:*?"<>|]/g, "_")
      .replace(/\s+/g, "_")
      .substring(0, 80);
    const fileName = (isDelivery ? "DeliveryPartner_" : "Partner_") + safeName + "_" + mobile + ".pdf";
    const html = isDelivery ? buildDeliveryReceiptHtml({
      name: name,
      mobile: mobile,
      area: area.trim(),
      vehicleType: DELIVERY_VEHICLES[data.vehicleType],
      availability: DELIVERY_AVAILABILITY[data.vehicleType][data.availability],
      vehicleStatus: DELIVERY_VEHICLE_STATUS[data.vehicleStatus],
      isTotoOwner: data.vehicleType === "toto" && data.vehicleStatus === "own",
      vehicleNumber: data.vehicleNumber === undefined ? "" : data.vehicleNumber.trim(),
      scheduleDetails: data.scheduleDetails.trim(),
      submittedAt: submittedAt
    }) : buildReceiptHtml({
      name: name,
      mobile: mobile,
      businessType: BUSINESS_TYPE_LABELS[businessType],
      area: AREA_LABELS[area],
      submittedAt: submittedAt
    });
    const pdfBlob = Utilities.newBlob(html, "text/html", fileName)
      .getAs("application/pdf")
      .setName(fileName);
    const pdfFolderId = isDelivery ? DELIVERY_PARTNER_FOLDER_ID : TARGET_FOLDER_ID;
    const file = DriveApp.getFolderById(pdfFolderId).createFile(pdfBlob);

    return jsonResponse({
      status: "success",
      fileUrl: file.getUrl()
    });
  } catch (error) {
    if (registrationMarker) {
      try {
        registrationMarker.setTrashed(true);
      } catch (cleanupError) {
        console.error("Partner registration marker cleanup failed:", cleanupError);
      }
    }
    console.error("Partner registration failed:", error);
    return jsonResponse({
      status: "error",
      message: "आवेदन सुरक्षित नहीं हो सका। कृपया कुछ देर बाद पुनः प्रयास करें।"
    });
  }
}

function buildDeliveryReceiptHtml(data) {
  return [
    "<!doctype html><html lang=\"hi\"><head><meta charset=\"utf-8\">",
    "<style>body{font-family:Arial,sans-serif;color:#1e293b;padding:28px;}",
    "h1{color:#1877f2;font-size:22px;}table{width:100%;border-collapse:collapse;}",
    "th,td{text-align:left;padding:12px;border:1px solid #dbe3ee;}th{width:38%;background:#f1f3f5;}",
    "</style></head><body><h1>Apna Hatiya - डिलीवरी पार्टनर रजिस्ट्रेशन</h1><table>",
    receiptRow("नाम", data.name),
    receiptRow("व्हाट्सएप मोबाइल नंबर", data.mobile),
    receiptRow("शहर / गाँव / क्षेत्र", data.area),
    receiptRow("डिलीवरी प्रकार", data.vehicleType),
    receiptRow("उपलब्धता", data.availability),
    receiptRow("वाहन की स्थिति", data.vehicleStatus),
    data.isTotoOwner ? receiptRow("EV टोटो वाहन नंबर", data.vehicleNumber || "-") : "",
    receiptRow("पसंदीदा दिन / समय", data.scheduleDetails || "-"),
    receiptRow("आवेदन की तारीख और समय", data.submittedAt),
    "</table></body></html>"
  ].join("");
}

function getExistingRegistration(folder, mobile) {
  const matches = folder.getFilesByName(registrationMarkerName(mobile));
  if (!matches.hasNext()) {
    const legacyFolders = [
      DriveApp.getFolderById(TARGET_FOLDER_ID),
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

function buildReceiptHtml(data) {
  return [
    "<!doctype html><html lang=\"hi\"><head><meta charset=\"utf-8\">",
    "<style>",
    "body{font-family:Arial,sans-serif;color:#1e293b;padding:28px;}",
    "h1{color:#1877f2;font-size:22px;margin-bottom:6px;}",
    "p{color:#475569;margin-top:0;}",
    "table{width:100%;border-collapse:collapse;margin-top:20px;}",
    "th,td{text-align:left;padding:12px;border:1px solid #dbe3ee;}",
    "th{width:38%;background:#f1f3f5;}",
    "</style></head><body>",
    "<h1>Apna Hatiya - पार्टनर रजिस्ट्रेशन</h1>",
    "<p>आवेदन प्राप्ति रसीद</p>",
    "<table>",
    receiptRow("दुकानदार / संचालक का नाम", data.name),
    receiptRow("व्हाट्सएप मोबाइल नंबर", data.mobile),
    receiptRow("दुकान या गोदाम का प्रकार", data.businessType),
    receiptRow("संचालन का मुख्य क्षेत्र / ब्लॉक", data.area),
    receiptRow("आवेदन की तारीख और समय", data.submittedAt),
    "</table></body></html>"
  ].join("");
}

function receiptRow(label, value) {
  return "<tr><th>" + escapeHtml(label) + "</th><td>" + escapeHtml(value) + "</td></tr>";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
