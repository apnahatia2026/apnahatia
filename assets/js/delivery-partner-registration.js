const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxR73pybHiteF9ZkjcMWbXubpnotwtEs1FCRnb6ztvRdnhm1s7C64Db7aAkaC1FG5VViA/exec";
const translations = {
  hi: {
    tagline: "गाँव का बाजार, अब आपके द्वार!",
    backLabel: "पिछले पृष्ठ पर जाएँ",
    pageTitle: "डिलीवरी पार्टनर रजिस्ट्रेशन",
    pageSubtitle: "Apna Hatiya डिलीवरी नेटवर्क",
    stepBadge: "स्टेप 1/1",
    intro: "अपनी रुचि दर्ज करें। हमारी टीम जल्द ही आपको कॉल करेगी।",
    nameLabel: "पूरा नाम",
    mobileLabel: "सक्रिय WhatsApp मोबाइल नंबर",
    areaLabel: "शहर / गाँव / सेवा क्षेत्र",
    vehicleLabel: "डिलीवरी प्रकार",
    toto: "EV टोटो — निर्धारित सुबह / शाम डिलीवरी",
    scooter: "EV स्कूटर — त्वरित डिलीवरी",
    availabilityLabel: "आप कब काम कर सकते हैं?",
    morning: "सुबह",
    evening: "शाम",
    both: "सुबह और शाम",
    fullTime: "पूरा दिन",
    partTime: "कुछ घंटे",
    weekends: "शनिवार / रविवार",
    statusLabel: "EV वाहन की स्थिति",
    own: "अपना EV है",
    purchase: "EV खरीदने की योजना है",
    assistance: "किराए / खरीद की जानकारी चाहिए",
    vehicleNumberLabel: "EV टोटो वाहन नंबर (वैकल्पिक)",
    scheduleLabel: "पसंदीदा दिन / समय (वैकल्पिक)",
    whatsappLabel: "मैं पुष्टि करता / करती हूँ कि यह नंबर WhatsApp पर सक्रिय है और टीम संपर्क कर सकती है।",
    privacy: "आपकी जानकारी आवेदन की समीक्षा और संपर्क के लिए Google Drive में PDF के रूप में रखी जाएगी। OTP या दस्तावेज़ की जरूरत नहीं है।",
    submitButton: "रुचि दर्ज करें",
    loading: "सबमिट हो रहा है...",
    success: "धन्यवाद! आपकी रुचि दर्ज हो गई है। हमारी टीम आपको कॉल करेगी।",
    duplicate: "इस मोबाइल नंबर से पहले ही सर्वे या पंजीकरण हो चुका है। सहायता के लिए contact@apnahatiya.in पर संपर्क करें।",
    error: "आवेदन जमा होने की पुष्टि नहीं हुई। आपका विवरण यहाँ बना हुआ है। सहायता के लिए contact@apnahatiya.in पर संपर्क करें।",
    required: "कृपया यह विवरण भरें।",
    footerAddr: "📍 मुख्य बाजार, शंभूगंज, जिला बांका, बिहार - 813211"
  },
  en: {
    tagline: "Village Market, Now at Your Doorstep!",
    backLabel: "Go to previous page",
    pageTitle: "Delivery Partner Registration",
    pageSubtitle: "Apna Hatiya Delivery Network",
    stepBadge: "Step 1/1",
    intro: "Register your interest. Our team will call you soon.",
    nameLabel: "Full name",
    mobileLabel: "Active WhatsApp mobile number",
    areaLabel: "City / village / service area",
    vehicleLabel: "Delivery type",
    toto: "EV Toto — scheduled morning / evening deliveries",
    scooter: "EV scooter — quick deliveries",
    availabilityLabel: "Availability",
    morning: "Morning",
    evening: "Evening",
    both: "Morning and evening",
    fullTime: "Full-time",
    partTime: "Part-time",
    weekends: "Weekends",
    statusLabel: "EV vehicle status",
    own: "I own an EV",
    purchase: "I plan to purchase an EV",
    assistance: "I want rental / purchase information",
    vehicleNumberLabel: "EV Toto vehicle number (optional)",
    scheduleLabel: "Preferred days / hours (optional)",
    whatsappLabel: "I confirm this number is active on WhatsApp and the team may contact me.",
    privacy: "Your details will be stored as a PDF in Google Drive for application review and follow-up. No OTP or documents are required.",
    submitButton: "Register Interest",
    loading: "Submitting...",
    success: "Thank you! Your interest has been registered. Our team will call you.",
    duplicate: "A survey or registration already exists for this mobile number. Contact contact@apnahatiya.in for help.",
    error: "We could not confirm submission. Your details are still here. Contact contact@apnahatiya.in for assistance.",
    required: "Please enter this information.",
    footerAddr: "📍 Main Market, Shambhuganj, Dist. Banka, Bihar - 813211"
  }
};

const form = document.getElementById("delivery-form");
const fields = document.getElementById("delivery-fields");
const submitButton = document.getElementById("submit-button");
const message = document.getElementById("form-message");
const vehicleType = document.getElementById("vehicle-type");
const vehicleStatus = document.getElementById("vehicle-status");
const vehicleNumber = document.getElementById("vehicle-number");
let currentLang = "hi";
let feedback = "";

function updateAvailability() {
  ["toto", "scooter"].forEach((type) => {
    const active = vehicleType.value === type;
    document.getElementById(type + "-availability-field").hidden = !active;
    document.getElementById(type + "-availability").disabled = !active;
  });
  updateVehicleNumber();
}

function updateVehicleNumber() {
  const visible = vehicleType.value === "toto" && vehicleStatus.value === "own";
  document.getElementById("vehicle-number-field").hidden = !visible;
  vehicleNumber.disabled = !visible;
}

function validateText() {
  ["delivery-name", "delivery-area"].forEach((id) => {
    const input = document.getElementById(id);
    input.setCustomValidity(input.value.trim() ? "" : translations[currentLang].required);
  });
}

function renderState() {
  document.getElementById("submit-label").textContent =
    translations[currentLang][submitButton.disabled ? "loading" : "submitButton"];
  message.className = "form-message" + (feedback ? " visible " + (feedback === "success" ? "success" : "error") : "");
  message.textContent = feedback ? translations[currentLang][feedback] : "";
}

function setLang(lang) {
  currentLang = lang;
  document.documentElement.lang = lang;
  document.title = translations[lang].pageTitle + " | Apna Hatiya";
  ["hi", "en"].forEach((language) => {
    document.getElementById("btn-" + language).classList.toggle("active", language === lang);
  });
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = translations[lang][element.getAttribute("data-i18n")];
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    element.setAttribute("aria-label", translations[lang][element.getAttribute("data-i18n-aria-label")]);
  });
  validateText();
  renderState();
}

function goBack() {
  if (window.history.length > 1) {
    window.history.back();
  } else {
    window.location.href = "../index.html";
  }
}

vehicleType.addEventListener("change", updateAvailability);
vehicleStatus.addEventListener("change", updateVehicleNumber);
form.addEventListener("input", validateText);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;
  validateText();
  if (!form.reportValidity()) return;

  const payload = {
    registrationType: "delivery",
    name: document.getElementById("delivery-name").value.trim(),
    mobile: document.getElementById("delivery-mobile").value.trim(),
    area: document.getElementById("delivery-area").value.trim(),
    vehicleType: vehicleType.value,
    availability: document.getElementById(vehicleType.value + "-availability").value,
    vehicleStatus: vehicleStatus.value,
    scheduleDetails: document.getElementById("schedule-details").value.trim(),
    whatsappConfirmed: document.getElementById("whatsapp-confirmed").checked
  };
  if (vehicleType.value === "toto" && vehicleStatus.value === "own") {
    payload.vehicleNumber = vehicleNumber.value.trim();
  }

  feedback = "";
  fields.disabled = true;
  submitButton.disabled = true;
  submitButton.classList.add("is-loading");
  submitButton.setAttribute("aria-busy", "true");
  renderState();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    if (!response.ok) throw new Error("Delivery registration HTTP error: " + response.status);
    const result = await response.json();
    if (result && result.status === "duplicate") {
      feedback = "duplicate";
    } else {
      if (!result || result.status !== "success") {
        throw new Error("Delivery registration was not confirmed.");
      }
      const receiptUrl = new URL(result.fileUrl);
      if (receiptUrl.protocol !== "https:" || receiptUrl.hostname !== "drive.google.com") {
        throw new Error("Delivery registration returned an invalid receipt URL.");
      }
      form.reset();
      updateAvailability();
      feedback = "success";
    }
  } catch (error) {
    console.error("Delivery registration failed:", error);
    feedback = "error";
  } finally {
    clearTimeout(timeout);
    fields.disabled = false;
    submitButton.disabled = false;
    submitButton.classList.remove("is-loading");
    submitButton.removeAttribute("aria-busy");
    renderState();
  }
});
